"""Import every public company CSV, retaining exact source fields and provenance.

The runtime catalog uses a shared string dictionary to keep all factual rows
small. It contains no executable instructions, question statements or solutions.
"""
from __future__ import annotations

import argparse
import collections
import csv
import datetime as dt
import hashlib
import io
import json
import pathlib
import re
import unicodedata
import urllib.parse
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
REPOSITORY = "liquidslr/leetcode-company-wise-problems"
REPO_URL = f"https://github.com/{REPOSITORY}"
USER_AGENT = "DSAVisualLab-CompanyImport/0.3 (complete public CSV inventory)"
WINDOWS = [
    {"id": "30-days", "label": "Thirty Days", "sourceFile": "1. Thirty Days.csv"},
    {"id": "3-months", "label": "Three Months", "sourceFile": "2. Three Months.csv"},
    {"id": "6-months", "label": "Six Months", "sourceFile": "3. Six Months.csv"},
    {"id": "more-than-6-months", "label": "More Than Six Months", "sourceFile": "4. More Than Six Months.csv"},
    {"id": "all", "label": "All", "sourceFile": "5. All.csv"},
]


def fetch(url: str, timeout: int = 90) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read()


def slugify(value: str) -> str:
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-") or "company"


def problem_slug(url: str) -> str:
    parsed = urllib.parse.urlsplit(url)
    match = re.match(r"^/problems/([^/]+)/?", parsed.path)
    if parsed.scheme not in ("http", "https") or parsed.hostname not in ("leetcode.com", "www.leetcode.com") or not match:
        raise ValueError(f"Unexpected problem URL: {url!r}")
    return urllib.parse.unquote(match.group(1)).strip()


def build_catalog(archive: bytes, commit: str, commit_date: str | None, fetched_at: str) -> tuple[dict, dict]:
    package = zipfile.ZipFile(io.BytesIO(archive))
    names = package.namelist()
    csv_names = sorted(name for name in names if name.lower().endswith(".csv"))
    if not csv_names:
        raise ValueError("The source archive contains no CSV files.")
    prefixes = {name.split("/", 1)[0] for name in csv_names}
    if len(prefixes) != 1:
        raise ValueError("The archive does not have one repository root.")
    prefix = next(iter(prefixes)) + "/"
    relative_names = {name[len(prefix):]: name for name in names if name.startswith(prefix)}
    license_names = sorted(name for name in relative_names if re.search(r"(^|/)(licen[sc]e|copying)(\.|$)", name, re.I))

    known_ids = {}
    existing_path = ROOT / "data/catalog.json"
    if existing_path.exists():
        for row in json.loads(existing_path.read_text(encoding="utf-8")):
            match = re.match(r"^(\d+)-", row.get("code", ""))
            if match:
                known_ids[row["id"]] = int(match.group(1))

    columns: list[list[str]] = []
    column_indices: dict[tuple[str, ...], int] = {}
    strings: list[str] = []
    string_indices: dict[str, int] = {}
    companies: list[dict] = []
    company_indices: dict[str, int] = {}
    company_ids: set[str] = set()
    problems: list[dict] = []
    problem_indices: dict[str, int] = {}
    files: list[dict] = []
    company_problem_indices: dict[int, set[int]] = collections.defaultdict(set)
    window_indices = {window["sourceFile"]: i for i, window in enumerate(WINDOWS)}
    window_counts = collections.Counter()
    header_counts = collections.Counter()
    extra_fields = []
    field_variants = []
    acceptance_suspicious = 0
    frequency_outliers = 0
    row_total = 0
    empty_files = 0
    row_roundtrip_hash = hashlib.sha256()

    def intern(value: str) -> int:
        if value not in string_indices:
            string_indices[value] = len(strings)
            strings.append(value)
        return string_indices[value]

    for archive_name in csv_names:
        relative = archive_name[len(prefix):]
        parts = relative.split("/")
        if len(parts) != 2:
            raise ValueError(f"Unexpected company CSV path: {relative}")
        company_name, filename = parts
        if filename not in window_indices:
            raise ValueError(f"Unknown time-window filename: {relative}")
        if company_name not in company_indices:
            company_id = slugify(company_name)
            if company_id in company_ids:
                company_id += "-" + hashlib.sha256(company_name.encode()).hexdigest()[:6]
            company_ids.add(company_id)
            company_indices[company_name] = len(companies)
            companies.append({"id": company_id, "name": company_name, "files": [], "problemCount": 0, "listingCount": 0})
        company_index = company_indices[company_name]
        window_index = window_indices[filename]
        contents = package.read(archive_name)
        reader = csv.reader(io.StringIO(contents.decode("utf-8-sig"), newline=""))
        header = next(reader, None)
        if not header:
            raise ValueError(f"CSV has no header: {relative}")
        schema = tuple(header)
        if schema not in column_indices:
            column_indices[schema] = len(columns)
            columns.append(header)
        header_counts[" | ".join(header)] += 1
        expected = {"Difficulty", "Title", "Frequency", "Acceptance Rate", "Link"}
        if not expected.issubset(set(header)):
            raise ValueError(f"CSV has missing required factual fields: {relative}")
        rows = []
        for original_row in reader:
            if not original_row or not any(value.strip() for value in original_row):
                continue
            data = dict(zip(header, original_row))
            if len(original_row) != len(header):
                extra_fields.append({"file": relative, "row": len(rows) + 2, "headerFields": len(header), "rowFields": len(original_row)})
            slug = problem_slug(data["Link"])
            topics = [topic.strip() for topic in data.get("Topics", "").split(",") if topic.strip()]
            difficulty = data["Difficulty"].title()
            if difficulty not in ("Easy", "Medium", "Hard"):
                raise ValueError(f"Unexpected difficulty {difficulty!r}: {relative}")
            if slug not in problem_indices:
                problem_indices[slug] = len(problems)
                problems.append({"id": slug, "title": data["Title"], "difficulty": difficulty, "url": "https://leetcode.com/problems/" + slug + "/", "topics": topics, "leetcodeId": known_ids.get(slug)})
            problem_index = problem_indices[slug]
            problem = problems[problem_index]
            for topic in topics:
                if topic not in problem["topics"]:
                    problem["topics"].append(topic)
            if problem["title"] != data["Title"] or problem["difficulty"] != difficulty:
                field_variants.append({"id": slug, "file": relative, "title": data["Title"], "difficulty": difficulty})
            for key in ("Frequency", "Acceptance Rate"):
                try:
                    numeric = float(data[key])
                except ValueError as error:
                    raise ValueError(f"Non-numeric {key}: {relative}:{len(rows) + 2}") from error
                if key == "Acceptance Rate" and numeric < 0.01:
                    acceptance_suspicious += 1
                if key == "Frequency" and not (0 <= numeric <= 100):
                    frequency_outliers += 1
            encoded = [problem_index, *(intern(value) for value in original_row)]
            # Encode/decode verification preserves every field, including future
            # unlabeled extra fields: no zip(header,row) loss in runtime data.
            if [strings[index] for index in encoded[1:]] != original_row:
                raise AssertionError("Original CSV field string was not preserved.")
            rows.append(encoded)
            row_roundtrip_hash.update(json.dumps([relative, original_row], ensure_ascii=False, separators=(",", ":")).encode())
            row_roundtrip_hash.update(b"\n")
            company_problem_indices[company_index].add(problem_index)
            companies[company_index]["listingCount"] += 1
            window_counts[WINDOWS[window_index]["id"]] += 1
            row_total += 1
        empty_files += not rows
        file_index = len(files)
        companies[company_index]["files"].append(file_index)
        files.append({"company": company_index, "window": window_index, "path": relative, "columns": column_indices[schema], "sha256": hashlib.sha256(contents).hexdigest(), "rows": rows})

    for index, company in enumerate(companies):
        company["problemCount"] = len(company_problem_indices[index])
    source = {
        "repository": REPO_URL,
        "commit": commit,
        "commitDate": commit_date,
        "fetchedAt": fetched_at,
        "archiveSha256": hashlib.sha256(archive).hexdigest(),
        "readmeClaimedUpdated": "2025-06-01",
        "repositoryDescriptionClaimedUpdated": "2025-10-20",
        "licenseFiles": license_names,
        "historical": True,
        "notice": "Historical third-party company tags and source-labelled windows; not current interview probabilities. Frequency and acceptance fields are preserved verbatim and their scale has not been independently validated.",
    }
    counts = {"companies": len(companies), "problems": len(problems), "files": len(files), "rows": row_total, "emptyFiles": empty_files, "windows": len(WINDOWS)}
    catalog = {"schemaVersion": 1, "source": source, "counts": counts, "windows": WINDOWS, "columns": columns, "strings": strings, "companies": companies, "problems": problems, "files": files}
    report = {
        "schemaVersion": 1,
        "source": source,
        "counts": counts,
        "allCsvFilesImported": len(files) == len(csv_names),
        "allOriginalFieldsRoundtrip": True,
        "rowRoundtripSha256": row_roundtrip_hash.hexdigest(),
        "archiveBytes": len(archive),
        "internedStrings": len(strings),
        "headerSchemas": dict(header_counts),
        "rowsByWindow": dict(window_counts),
        "unlabeledOrMissingFields": extra_fields,
        "normalizedFieldVariants": field_variants,
        "sourceQuality": {"acceptanceValuesBelowOnePercent": acceptance_suspicious, "frequencyOutsideZeroToOneHundred": frequency_outliers, "note": "These are source-value observations, not corrections. All raw values remain available through the string dictionary."},
    }
    return catalog, report


def verify_catalog(catalog: dict, report: dict) -> dict:
    """Independently decode the stored representation and check its source hash."""
    if catalog.get("schemaVersion") != 1 or report.get("schemaVersion") != 1:
        raise ValueError("Unsupported catalog schema.")
    if len({company["id"] for company in catalog["companies"]}) != len(catalog["companies"]):
        raise AssertionError("Company IDs are not unique.")
    if len({problem["id"] for problem in catalog["problems"]}) != len(catalog["problems"]):
        raise AssertionError("Problem IDs are not unique.")
    digest = hashlib.sha256()
    rows = empty_files = 0
    by_company = collections.Counter()
    company_problems = collections.defaultdict(set)
    for index, file in enumerate(catalog["files"]):
        company = catalog["companies"][file["company"]]
        assert index in company["files"], "A file was not assigned to its company."
        assert file["path"].split("/", 1)[0] == company["name"], "Source company path changed."
        assert file["path"].split("/", 1)[1] == catalog["windows"][file["window"]]["sourceFile"], "Source time window changed."
        headers = catalog["columns"][file["columns"]]
        empty_files += not file["rows"]
        for row in file["rows"]:
            problem = catalog["problems"][row[0]]
            decoded = [catalog["strings"][value] for value in row[1:]]
            original = dict(zip(headers, decoded))
            assert problem_slug(original["Link"]) == problem["id"], "Normalized problem is not the original CSV task."
            assert original["Title"] == problem["title"], "Problem title was changed."
            digest.update(json.dumps([file["path"], decoded], ensure_ascii=False, separators=(",", ":")).encode())
            digest.update(b"\n")
            by_company[file["company"]] += 1
            company_problems[file["company"]].add(row[0])
            rows += 1
    assert digest.hexdigest() == report["rowRoundtripSha256"], "Original row fields were lost or reordered."
    for index, company in enumerate(catalog["companies"]):
        assert company["listingCount"] == by_company[index]
        assert company["problemCount"] == len(company_problems[index])
    counts = {"companies": len(catalog["companies"]), "problems": len(catalog["problems"]), "files": len(catalog["files"]), "rows": rows, "emptyFiles": empty_files, "windows": len(catalog["windows"])}
    assert counts == catalog["counts"] == report["counts"]
    return counts


def self_test() -> None:
    """Small offline tests for source fields, company-ID collisions and errors."""
    header = ["Difficulty", "Title", "Frequency", "Acceptance Rate", "Link", "Topics", "Source Note"]
    original = ["EASY", 'Quoted, "task"', "99.0", "0.006", "https://leetcode.com/problems/two-sum/", "Array, Hash Table", "Unicode café and commas, retained"]
    text = io.StringIO(newline="")
    writer = csv.writer(text)
    writer.writerow(header)
    writer.writerow(original)
    writer.writerow([*original[:2], "10.00", *original[3:]])
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, "w") as package:
        package.writestr("repo/A+B/5. All.csv", text.getvalue())
        package.writestr("repo/A B/5. All.csv", ",".join(header) + "\n")
    catalog, report = build_catalog(archive.getvalue(), "fixture", None, "fixture")
    assert catalog["counts"]["problems"] == 1 and catalog["counts"]["rows"] == 2
    assert catalog["companies"][0]["id"] != catalog["companies"][1]["id"]
    assert catalog["counts"]["emptyFiles"] == 1
    row = next(file["rows"][0] for file in catalog["files"] if file["rows"])
    assert [catalog["strings"][value] for value in row[1:]] == original
    assert catalog["columns"][0] == header
    verify_catalog(catalog, report)
    assert problem_slug("https://leetcode.com/problems/two-sum/description/?x=1") == "two-sum"
    try:
        problem_slug("https://leetcode.com.attacker.example/problems/two-sum/")
    except ValueError:
        pass
    else:
        raise AssertionError("Unrelated URL hosts must be rejected.")
    damaged = json.loads(json.dumps(catalog))
    damaged["strings"][row[1]] = "changed"
    try:
        verify_catalog(damaged, report)
    except AssertionError:
        pass
    else:
        raise AssertionError("Changed original CSV data must fail verification.")
    print("Passed offline importer tests: quoted fields, Unicode, extra columns, duplicate problem rows, company-ID collisions, empty windows, safe URL hosts and damaged-data detection.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="main", help="Commit/ref to resolve through GitHub (default main).")
    parser.add_argument("--archive", type=pathlib.Path, help="Use an existing source ZIP instead of downloading it.")
    parser.add_argument("--commit", help="Exact source commit for --archive.")
    parser.add_argument("--output", type=pathlib.Path, default=ROOT / "data/company-catalog.json")
    parser.add_argument("--report", type=pathlib.Path, default=ROOT / "data/company-import-report.json")
    parser.add_argument("--verify", action="store_true", help="Verify existing output/report offline without fetching the source.")
    parser.add_argument("--self-test", action="store_true", help="Run offline synthetic importer regression checks.")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    if args.verify:
        payload = args.output.read_bytes()
        catalog = json.loads(payload)
        report = json.loads(args.report.read_text(encoding="utf-8"))
        assert hashlib.sha256(payload).hexdigest() == report["catalogSha256"], "Catalog file hash changed."
        print(json.dumps(verify_catalog(catalog, report), indent=2))
        return
    commit_date = None
    if args.archive:
        if not args.commit:
            parser.error("--archive requires --commit so provenance is explicit.")
        commit = args.commit
        archive = args.archive.read_bytes()
    else:
        metadata = json.loads(fetch(f"https://api.github.com/repos/{REPOSITORY}/commits/{urllib.parse.quote(args.ref, safe='')}"))
        commit = metadata["sha"]
        commit_date = metadata["commit"]["committer"]["date"]
        archive = fetch(f"https://codeload.github.com/{REPOSITORY}/zip/{commit}")
    fetched_at = dt.datetime.now(dt.timezone.utc).isoformat()
    catalog, report = build_catalog(archive, commit, commit_date, fetched_at)
    verify_catalog(catalog, report)
    payload = json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + "\n"
    report["catalogBytes"] = len(payload.encode())
    report["catalogSha256"] = hashlib.sha256(payload.encode()).hexdigest()
    for path in (args.output, args.report):
        path.parent.mkdir(parents=True, exist_ok=True)
    # Write exact bytes so Windows newline conversion cannot invalidate hashes.
    args.output.write_bytes(payload.encode("utf-8"))
    args.report.write_bytes((json.dumps(report, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    print(json.dumps({**catalog["counts"], "catalogBytes": report["catalogBytes"], "commit": commit, "allCsvFilesImported": report["allCsvFilesImported"]}, indent=2))


if __name__ == "__main__":
    main()
