"""Recover only public questions in a scored panel. Run from the repo root.

Use a private output directory. Updated posts can fail the checksum in compare.cjs.
"""
import gzip
import html
import json
from pathlib import Path
import re
import sys
from urllib.request import urlopen

here = Path(__file__).parent
if sys.argv[2:] == ['independent']:
    here /= 'independent'
elif sys.argv[2:] in (['round8','fresh'], ['round8','titles'], ['round8','target'], ['round8'], ['round8', 'comparison']):
    here = here.parent.joinpath(*sys.argv[2:])
elif sys.argv[2:]:
    raise ValueError('Use a private output filename and optionally independent, round8 [fresh|titles|target|comparison]')
labels = json.loads((here / 'labels.json').read_text())
tasks = {}
for site in ('academia', 'cooking', 'fitness'):
    ids = ';'.join(key.split('/')[1] for key in labels if key.startswith(site + '/'))
    if not ids:
        continue
    if not re.fullmatch(r'[0-9;]+', ids):
        raise ValueError('Expected numeric Stack Exchange IDs')
    url = f'https://api.stackexchange.com/2.3/questions/{ids}?site={site}&filter=withbody&pagesize=50'
    with urlopen(url, timeout=15) as response:
        data = response.read()
    if data[:2] == b'\x1f\x8b':
        data = gzip.decompress(data)
    for item in json.loads(data)['items']:
        text = html.unescape(item['title'] + ' ' + re.sub('<[^>]+>', ' ', item['body']))
        tasks[site + '/' + str(item['question_id'])] = ' '.join(text.split())
rows = [dict(id=key, category=label['category'], task=tasks[key]) for key, label in labels.items()]
with Path(sys.argv[1]).open('x', encoding='utf8') as out:
    out.write(json.dumps(rows, indent=2, ensure_ascii=False) + '\n')
