import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyze} from '../worker/index.js'
import fs from 'node:fs'
const shared=async docs=>(await analyze(docs)).groups.filter(g=>g.sources.length===docs.length)
for(const [name,want,...docs] of JSON.parse(fs.readFileSync(new URL('variants.json',import.meta.url)))){
 test(name,async()=>{
  const list=await shared(docs)
  if(want==='separate')return assert.equal(list.length,0)
  assert.equal(list.length,1)
  assert.equal(list[0].status,'No shared value')
  for(const r of list[0].rows)assert.equal(docs[r.source].slice(r.offset,r.offset+r.quote.length),r.quote)
 })
}
test('Changing amounts and reversing document order changes notice outcome',async()=>{
 for(const unit of ['weeks','days','hours','months']){
  for(const event of ['renewal','departure','relocation']){
   for(const [a,b] of [[3,8],[8,8],[12,3]]){
    const docs=['Tenants must give at most '+b+' '+unit+' of notice before '+event+'.','Tenants shall send at least '+a+' '+unit+' written notice prior to '+event+'.']
    const [g]=await shared(docs)
    assert.deepEqual(g.range,[a,b]);assert.equal(g.unit,unit)
   }
  }
 }
})
test('Action pairs with different wording and same polarity',async()=>{
 for(const action of ['wear helmets','submit receipts','bring calculators','use licensed software']){
  const [g]=await shared(['Applicants shall '+action+'.','Applicants are required to '+action+'.'])
  assert.deepEqual(g.range,[1,1])
  const [h]=await shared(['Applicants must '+action+'.','Applicants may not '+action+'.'])
  assert.deepEqual(h.range,[1,0])
 }
})
test('Distinct roles, actions, exceptions, clocks and triggers do not conflict',async()=>{
 const a='Tenants shall provide at least 9 days notice before renewal.'
 for(const b of ['Owners must give at most 4 days notice before renewal.','Tenants must give at most 4 days notice after renewal.','Tenants must give at most 4 days notice before cancellation.','Tenants must give at most 4 business days notice before renewal.','Tenants must give at most 4 days notice before renewal unless waived.'])assert.equal((await shared([a,b])).length,0)
 for(const b of ['Judges must not use libraries.','Teams must not use paid libraries.','Teams must not use libraries unless approved.','Teams must not distribute libraries.'])assert.equal((await shared(['Teams must use libraries.',b])).length,0)
})
test('Alternate group measures preserve numeric ranges',async()=>{
 for(const s of ['Roster size per crew','Number of players in each squad','Group headcount']){
  const [g]=await shared([s+' must be at least 6.','Teams may have up to 8 participants.'])
  assert.deepEqual(g.range,[6,8])
 }
})
