import sys
from offline import isolate
assert isolate()
from import_local import extract
from semantic import compare
from main import verify,app
from fastapi.testclient import TestClient
import hashlib,json
from pathlib import Path
cases=json.load(open('audit/unseen.json'))['cases']
for name,n in [('posters',12),('zoo',16),('tsec',14)]:
    row=cases[n-1]
    raw=(Path(sys.argv[1])/(name+'.pdf')).read_bytes()
    print(row['id'],row['url'],hashlib.sha256(raw).hexdigest())
    try:
        client=TestClient(app)
        response=client.post('/api/extract',content=raw)
        response.raise_for_status()
        data=response.json()
        print(data['pages'],'pages',len(data['text']),'characters OCR',data['ocrPages'])
        response=client.post('/api/analyze',json={'docs':[data['text'],row['quote']]})
        response.raise_for_status()
        result=response.json()
        expected=row['expected']
        hit=False
        for g in result['groups']:
            verify(g,[data['text'],row['quote']])
            exact=len(g['sources'])==2 and any(src['id']==0 and src['range']==expected[2:] for src in g['sources']) and [g['key'],g['unit'],*g['range']]==expected
            hit|=exact
            print(g['key'],g['unit'],g['range'],g['sources'])
        print('target',expected,'PASS' if hit else 'FAIL','candidates',result['count'],'review',len(result['reviews']))
    except Exception as e:print('FAIL',type(e),str(e))
