# Complete company-wise problem catalog

Imported the factual CSV fields from [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems) on16 December2026. This is a complete CSV snapshot rather than a sample.

## Exact source and coverage

- Source commit: `2b71796266751b4736a7ef180efb6847879166ee`.
- Commit timestamp: `2026-10-21T01:30:33Z`.
- Archive SHA-256: `29ad4273ebf48def4bd0c0fbd172f88d8ecfac151af46272a962d6760b9ed6ca`.
-470 companies,3,396 unique problem slugs,2,350 CSV files and36,347 source data rows.
- All five source-labelled windows are retained: Thirty Days, Three Months, Six Months, More Than Six Months, and All.
-1,227 files are header-only. Their company/window records are retained, rather than invented or omitted.
- All218,082 original field values round-trip exactly, including difficulty, title, frequency, acceptance, link and topics.
- The compact offline catalog is3,050,797 bytes before HTTP/ZIP compression.

The checked-in [import report](../data/company-import-report.json) records row counts, schemas, hashes, source quality observations and the source archive identity. Each CSV has its own SHA-256 in the runtime catalog.

## Historical data, not a live hiring forecast

The repository description claims20 October2025; its README claims1 June2025. The pinned commit is newer, but this importer does not treat that as evidence of fresh or complete company interview reports. Window names are the source's historical labels; they are not rolling periods calculated from today's date.

Frequency values are preserved raw source scores, not probabilities of receiving a problem in an interview. Every source acceptance value is below0.01 in this snapshot. The importer deliberately does not guess a scaling correction or present those values as independently verified current acceptance percentages.

Problem titles, difficulties, topic tags, URLs and associations are factual metadata. The archive contains no LICENSE/COPYING file in this snapshot. Its data is attributed separately; this project's MIT license does not claim to relicense third-party source material. No full LeetCode statements, editorials, paid content or executable solution code were obtained from this repository.

## Runtime schema

`data/company-catalog.json` is lazy-loadable passive JSON:

```js
{
  schemaVersion: 1,
  source: { repository, commit, commitDate, fetchedAt, archiveSha256, historical, ... },
  counts: { companies, problems, files, rows, emptyFiles, windows },
  windows: [{ id, label, sourceFile }],
  columns: [["Difficulty", "Title", "Frequency", "Acceptance Rate", "Link", "Topics"]],
  strings: ["each unique original field string", ...],
  companies: [{ id, name, files: [fileIndex], problemCount, listingCount }],
  problems: [{ id, title, difficulty, url, topics, leetcodeId }],
  files: [{ company, window, path, columns, sha256, rows: [[problemIndex, ...stringIndices]] }]
}
```

`file.company` and `file.window` index the corresponding arrays. `file.columns` indexes an exact header array; empty files have the five-column header schema. A row's first integer is its normalized problem index, and every following integer references the shared string dictionary in original CSV column order. No source row is discarded or deduplicated; only reusable problem entities and identical field strings are shared.

```js
const company = catalog.companies.find(c => c.id === "amazon");
const files = company.files.map(i => catalog.files[i]);
const file = files.find(f => catalog.windows[f.window].id === "all");
const items = file.rows.map(row => ({
  problem: catalog.problems[row[0]],
  originalFields: Object.fromEntries(
    catalog.columns[file.columns].map((name, i) => [name, catalog.strings[row[i + 1]]])
  )
}));
```

Company-specific row filtering requires inspecting at most that company's five files. UI search can use normalized problem metadata; raw fields remain available for provenance inspection. Numeric LeetCode IDs are populated only where the pre-existing curated catalog supplies a verified ID; the source CSVs do not contain numeric IDs, so other values remain `null`.

## Rebuild and verify

Network access is required only for an explicit data refresh:

```sh
python scripts/import_companies.py
python scripts/import_companies.py --ref 2b71796266751b4736a7ef180efb6847879166ee
```

The importer resolves a ref to an exact commit, downloads its archive, parses every CSV and verifies string round-tripping before writing the catalog/report. No third-party Python package is required.

Offline validation and regression checks:

```sh
python scripts/import_companies.py --verify
python scripts/import_companies.py --self-test
```

An existing archive can be imported with `--archive /path/to/source.zip --commit <exact-sha>`. The verifier reconstructs all original rows from the stored dictionary representation and checks their collective hash. Synthetic checks cover quoted commas, Unicode, extra columns, repeated company associations, slug collisions, empty windows, safe link parsing and damaged-data detection.

Catalog inclusion is separate from runnable animation coverage. The imported rows contain neither solution code nor animation logic; the app must report whether each problem has an independently implemented and tested local runner.
