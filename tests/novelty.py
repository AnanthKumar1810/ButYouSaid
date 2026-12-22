import json
from urllib.parse import urlparse
from pathlib import Path
def domain(url):return urlparse(url).hostname.removeprefix('www.')
sources=json.load(open('tests/sources.json'))
old=[(r[1],r[2]) for r in sources]
for name in ['dev','holdout','finalcheck']:
    old.extend((r['url'],r['quote']) for r in json.load(open('audit/'+name+'.json'))['cases'])
for name in ['unseen','confirm','finalblind','locked']:
    path=Path('audit/'+name+'.json')
    if not path.exists():continue
    cases=json.load(open(path))['cases']
    for r in cases:
        assert domain(r['url']) not in {domain(u) for u,q in old}
        assert r['quote'].casefold() not in {q.casefold() for u,q in old}
    assert len({r['url'] for r in cases})==len(cases)
    print(name,len(cases),'distinct sources checked against',len(old),'prior excerpts. No matching host or verbatim excerpt.')
    old.extend((r['url'],r['quote']) for r in cases)
