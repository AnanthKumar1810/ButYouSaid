import fs from 'node:fs'
import assert from 'node:assert/strict'
import {analyze,handle} from '../worker/index.js'
const cases=JSON.parse(fs.readFileSync(new URL('./cases.json',import.meta.url)))
const expected={
 C01:[['Repository creation',721,1439],['Submission',0,990],['Live demo link',1,1]],
 C02:[['Termination notice',60,30],['Data retention',90,30]],
 C03:[['Team size',5,3]],
 C04:[['Pre-written boilerplate code',1,0]],
 C05:[['File size',0,1000],['Team size',3,2]]
}
const live=process.argv.includes('--live')
if(live&&!process.env.GEMINI_API_KEY)throw Error('Missing credential')
for(const [id,ranges] of Object.entries(expected)){
 const docs=cases[id]
 const data=live?await (await handle(new Request('https://worker.invalid/api/analyze',{method:'POST',headers:{'content-type':'application/json','x-bys-cloud':'yes'},body:JSON.stringify({docs})}),process.env)).json():await analyze(docs)
 if(live)assert.equal(data.mode,'Gemini + local checks')
 const shared=data.groups.filter(g=>g.sources.length>1)
 assert.equal(shared.length,ranges.length,id)
 for(const [key,a,b] of ranges){
  const g=shared.find(g=>g.key===key)
  assert.deepEqual(g?.range,[a,b],key)
  assert.equal(g.sources.length,docs.length)
  for(const r of g.rows)assert.equal(docs[r.source].slice(r.offset,r.offset+r.quote.length),r.quote)
  if(key==='Termination notice'){
   assert.equal(g.compromise.mid,45)
   assert.deepEqual(g.repairs.map(p=>p.v),[30,60])
  }
  if(id==='C03')assert.deepEqual(g.repairs.map(p=>p.source),[0])
  if(key==='File size')assert.deepEqual(g.sources.map(s=>s.range[1]),[1500,1000])
  if(key==='Repository creation')assert.equal(g.endpoints.lowInclusive,false)
 }
 if(id==='C04')assert.deepEqual(data.groups.filter(g=>g.sources.length===1).map(g=>g.key),['First response','Resolution'])
 console.log(id,'PASS',shared.length,'shared decisions',shared.flatMap(g=>g.rows).filter(r=>r.corroborated||r.suggested).length,'model-backed rows')
}
