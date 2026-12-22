"""Score already-blinded card reviews. Public artifacts contain no prompt text."""
import csv
import json
import math
import sys
from pathlib import Path

import tiktoken

here = Path(__file__).parent
if sys.argv[2:] in (['round8','fresh'], ['round8','titles'], ['round8','target'], ['round8'], ['round8','comparison'], ['round7','independent'], ['round7'], ['round6','focused'], ['round6'], ['round4'], ['round4','focused'], ['round3'], ['round3','focused']):
    here = here.joinpath(*sys.argv[2:])
elif sys.argv[2:]:
    raise ValueError('Unknown panel')
completion_panel = bool({'round6', 'round7', 'round8'}.intersection(sys.argv[2:]))
folder = Path(sys.argv[1])
read = lambda p: json.loads(p.read_text(encoding='utf8'))
labels = read(here / 'labels.json')
review = read(here / 'review.json')
pair = read(folder / 'paired.json')
board = read(folder / 'board.json')
enc = tiktoken.get_encoding('o200k_base')

def tokens(s):
    return len(enc.encode_ordinary(s))

def count(rows, field):
    return sum(bool(r[field]) for r in rows)

def classify(row):
    label = labels[row['id']]
    grade = review[row['review']]
    accepts = set(label['accept'])
    def hit(ids):
        return bool({i.split('/')[-1] for i in ids} & accepts)
    eligible = bool(accepts)
    top = row['top']
    ready = row.get('status') == 'ready'
    conflict = grade['conflict']
    output = row.get('result', '')
    return dict(id=row['id'], category=row['category'], review=row['review'], eligible=eligible,
                top1=hit(top[:1]) and not conflict, recall5=hit(top) and not conflict,
                falseNoMatch=eligible and row.get('status') == 'no_match' and not hit(top),
                confidentWrong=(ready and not hit(row['primary'])) or conflict,
                useful=grade['useful'] and not conflict, conflict=conflict, ready=ready,
                error='error' in row, resultBytes=len(output.encode()), arguments=tokens(row['args']),
                response=tokens(output), ms=row['ms'])

def summarize(rows):
    times = sorted(r['ms'] for r in rows)
    def pct(q):
        return round(times[math.ceil(len(times)*q)-1], 2)
    return dict(n=len(rows), **{k:count(rows,k) for k in
                ('eligible','top1','recall5','falseNoMatch','confidentWrong','ready','useful','conflict','error')},
                **{k:sum(r[k] for r in rows) for k in ('arguments','response','resultBytes')},
                p50=pct(.50), p95=pct(.95))

out = {}
for arm,name in enumerate(['before','after']):
    rows = [classify(row) for row in pair['rows'] if row['arm'] == arm]
    assert len(rows) == len({r['id'] for r in rows}) == sum(not l.get('exclude') for l in labels.values())
    groups = {cat:summarize([r for r in rows if r['category']==cat]) for cat in dict.fromkeys(r['category'] for r in rows)}
    replay = {k:dict(error=bool(json.loads(raw).get('isError')), response=tokens(raw), resultBytes=len(raw.encode()),
                     ms=round(board[arm]['timing'][k],2)) for k, raw in board[arm]['results'].items()}
    if completion_panel:
        for r in rows:
            if review[r['review']]['complete']:
                assert r['useful'] and not r['error'], r['id']
        for category, group in groups.items():
            group['complete'] = sum(review[r['review']]['complete'] and not r['conflict']
                                    for r in rows if r['category'] == category)
        print(name, 'direct completion', {k: g['complete'] for k, g in groups.items()})
    out[name] = dict(overall=summarize(rows), categories=groups, board=replay, rows=rows,
                     cold_ms=round(pair['warmup'][arm],2))
    if completion_panel:
        out[name]['overall']['complete'] = sum(g['complete'] for g in groups.values())
    print(name, out[name]['overall'])
    print('board', replay)
for cat in out['before']['categories']:
    print(cat, *[[v[k] for k in ('n','eligible','top1','recall5','falseNoMatch','confidentWrong','useful','response')]
                 for v in (out[arm]['categories'][cat] for arm in out)])
(folder / 'scores.json').write_text(json.dumps(out, indent=2)+'\n', encoding='utf8')

# Keep exact catalog IDs and results available for audit, without task text.
with (folder / 'decisions.csv').open('w', encoding='utf8', newline='') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow(['message_id','category','build','eligible','status','top1','recall5','false_no_match',
                'confident_wrong','useful_action','review_key','top_five_ids','result_tokens','elapsed_ms'] +
               (['direct_completion','source'] if completion_panel else []))
    for arm, name in enumerate(['before','after']):
        raw = {row['id']:row for row in pair['rows'] if row['arm']==arm}
        for r in out[name]['rows']:
            row = raw[r['id']]
            extra = []
            if completion_panel:
                site, number = r['id'].split('/')
                extra = [int(review[r['review']]['complete']), f'https://{site}.stackexchange.com/questions/{number}']
            w.writerow([r['id'],r['category'],name,int(r['eligible']),row.get('status','error'),
                        *[int(r[k]) for k in ('top1','recall5','falseNoMatch','confidentWrong','useful')],
                        r['review'],' '.join(row['top']),r['response'],round(r['ms'],3)] + extra)
