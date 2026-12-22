from offline import isolate
if __name__=="__main__":
    if not isolate():raise RuntimeError("Use Linux with libseccomp for the isolated benchmark.")
import csv,json,sys
from main import compare,verify,ROOT
from pathlib import Path

def measure(docs,model):
    result=compare(docs,model)
    for g in result['groups']:
        verify(g,docs)
        for r in g['rows']:
            raw=docs[r['source']].encode('utf-16-le')
            evidence=r['quote'].encode('utf-16-le')
            assert raw[2*r['offset']:][:len(evidence)]==evidence
    groups=[g for g in result['groups'] if len(g['sources'])==len(docs)]
    if len(docs)==2:
        actual='Separate' if not groups else [groups[0]['status'],*groups[0]['range']]
    elif groups:
        g=groups[0]
        actual=[g['key'],g['unit'],*g['range']]
        if len(groups)>1 or result['reviews']:actual=['Partial',actual]
    else:actual='Review' if result['reviews'] else 'Miss'
    return actual,result['routed'],[r['reason'] for r in result['reviews']]

def cases(name):
    d=json.loads((ROOT/'audit'/(name+'.json')).read_text())
    for row in d['cases']:
        yield row['id'],[row],row['expected'] or 'Review'
    for i,(l,r,status,*limits) in enumerate(d['pairs'],1):
        yield name+'-pair-'+str(i),[d['cases'][j-1] for j in (l,r)],status if status=='Separate' else [status,*limits]

if __name__=='__main__':
    with open(sys.argv[1],'w',newline='',encoding='utf-8-sig') as f:
        w=csv.writer(f)
        w.writerow(['Case','Sources','Excerpts','Expected','Rules only','With MiniLM','Model routed','Result','Review notes'])
        for name in sys.argv[2:]:
            good=base=total=0
            for label,records,wanted in cases(name):
                inputs=[r['quote'] for r in records]
                a,_,_=measure(inputs,False)
                b,used,notes=measure(inputs,True)
                total+=1
                good+=b==wanted
                base+=a==wanted
                w.writerow([label,' | '.join(r['url'] for r in records),' | '.join(inputs),wanted,a,b,used,'PASS' if b==wanted else 'FAIL',' | '.join(notes)])
                if b!=wanted:print(label,inputs,wanted,b,notes,flush=True)
            print(name,base,good,total,flush=True)
