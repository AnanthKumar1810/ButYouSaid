import test from 'node:test'
import assert from 'node:assert/strict'
import {handle,analyze} from '../worker/index.js'
const group=async (...docs)=>(await analyze(docs)).groups[0]
test('Strict and inclusive clocks with identical minute samples',async()=>{
 const g=await group('Submit after 12 PM IST.','Submit at or after 12:01 PM IST.')
 assert.equal(g.status,'One stricter')
 assert.equal(g.sources[0].endpoints.lowInclusive,false);assert.equal(g.endpoints.lowInclusive,true)
 assert.equal(g.range[0],721)
})
test('Compromise verified against a third restriction',async()=>{
 const docs=['Team size at most 3.','Team size at least 5.']
 assert.equal((await group(...docs)).compromise.mid,4)
 assert.equal((await group(...docs,'Team size at most 3.')).compromise,undefined)
})
test('Modal comparison',async()=>{
 const a='A demo is required.'
 assert.equal((await group(a,'A demo is prohibited.')).status,'No shared value')
 assert.equal((await group(a,'A demo is optional.')).status,'One stricter')
 assert.equal((await group(a,'A video is mandatory.')).sources.length,1)
})
test('T02 family and a non-team counterexample',async()=>{
 const g=await group('Deben estar compuestos por un mínimo de 3 y un máximo de 7 personas.','Team size at most 9.')
 assert.deepEqual(g.range,[3,7]);assert.ok(g.rows[0].assumption)
 assert.equal((await analyze(['Salas con un mínimo de 2 y un máximo de 6 personas.','Team size at most 9.'])).groups.some(g=>g.sources.length>1),false)
})
test('Termination',async()=>assert.equal((await group('Termination notice at least 60 days','Termination notice at most 30 days')).compromise.mid,45))
test('Gemini mock validates topic, exact operator and exceptions, handles provider failure',async t=>{
 const docs=['Storage duration at least 6 months.','Storage duration at most 4 months.']
 const data=docs.map((quote,source)=>({source,quote,decision_key:'Storage duration',actor:'Vendor',action:'retain',object:'files',condition:'',exception:'',unit:'months',op:source?'lte':'gte',value:source?4:6,modality:''}))
 let fail=false
 t.mock.method(globalThis,'fetch',async()=>fail?new Response('',{status:429}):Response.json({candidates:[{content:{parts:[{text:JSON.stringify(data)}]}}]}))
 const check=()=>handle(new Request('https://test/api/analyze',{method:'POST',headers:{'content-type':'application/json','x-bys-cloud':'yes'},body:JSON.stringify({docs})}),{GEMINI_API_KEY:'mock'})
 const result=async()=>await (await check()).json()
 assert.equal((await result()).groups[0].status,'No shared value')
 for(const patch of [{op:'lte'},{value:7},{quote:'Fabricated'},{exception:'Unless approved'},{actor:'Buyer'}]){
  const before=data[0];data[0]={...before,...patch}
  assert.ok(!(await result()).groups.some(g=>g.sources.length>1));data[0]=before
 }
 fail=true;assert.equal((await check()).status,502)
})
test('Cloud requests cannot silently degrade to local parsing',async()=>{
 const req=new Request('https://test/api/analyze',{method:'POST',headers:{'content-type':'application/json','x-bys-cloud':'yes'},body:JSON.stringify({docs:['Team size at least 5.','Team size at most 4.']})})
 assert.equal((await handle(req)).status,503)
})
