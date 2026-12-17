"""Audit public reference headings; never store full editorials or solution code."""
import concurrent.futures
import datetime
import html
import json
import pathlib
import re
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]

def audit(row):
    url = row['sourceSolution']
    result = {'id': row['id'], 'url': url, 'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'approaches': []}
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'DSAVisualLab-ReferenceAudit/0.1 (public heading inventory)'})
            with urllib.request.urlopen(request, timeout=35) as response:
                text = response.read(3_000_000).decode('utf-8', errors='replace')
                result['status'] = response.status
            headings = re.findall(r'<h2\b[^>]*>(.*?)</h2>', text, re.S | re.I)
            for heading in headings:
                title = html.unescape(re.sub('<[^>]+>', '', heading)).strip()
                if re.match(r'^\d+[.)]\s+', title):
                    result['approaches'].append(re.sub(r'^\d+[.)]\s+', '', title))
            match = re.search(r'https://neetcode\.io/problems/([^/"\s?]+)/?', text)
            if match:
                result['problemSlug'] = match.group(1)
            if not result['approaches']:
                result['note'] = 'Page fetched, but numbered approach headings were not detected.'
            return result
        except (urllib.error.URLError, TimeoutError, OSError) as error:
            result['status'] = getattr(error, 'code', 'network-error')
            result['error'] = str(error)[:250]
            time.sleep(attempt + 1)
    return result

def main():
    rows = json.loads((ROOT / 'data/catalog.json').read_text(encoding='utf-8'))
    results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for result in pool.map(audit, rows):
            results.append(result)
            if len(results) % 15 == 0:
                print(f'Audited {len(results)}/{len(rows)}', flush=True)
    payload = {'source': 'Public NeetCode solution pages; headings only, original content linked rather than redistributed.', 'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'pages': results}
    (ROOT / 'data/source-audit.json').write_text(json.dumps(payload, indent=2), encoding='utf-8')
    by_id = {p['id']: p for p in results}
    for row in rows:
        slug = by_id[row['id']].get('problemSlug')
        if slug:
            row['neetcodeSlug'] = slug
            row['sourceQuestion'] = f'https://neetcode.io/problems/{slug}/question?list=neetcode150'
    (ROOT / 'data/catalog.json').write_text(json.dumps(rows, indent=2), encoding='utf-8')
    print(json.dumps({'pages': len(results), 'fetched': sum(r['status'] == 200 for r in results), 'approachHeadings': sum(len(r['approaches']) for r in results)}), flush=True)

if __name__ == '__main__':
    main()
