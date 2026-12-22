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
test('Lists stay atomic across actors and components',async()=>{
 for(const equipment of ['boots, jackets and gloves','maps, ropes, and harnesses']){
  const a='Guides must carry '+equipment+'.'
  const [g]=await shared([a,a])
  assert.equal(g.unit,'choice');assert.deepEqual(g.range,[1,1])
  assert.equal((await shared([a,'Guides must not carry boots.'])).length,0)
 }
 for(const object of ['masks, visors or glasses','gloves, unless exempt','boots, and must bring ID']){
  const r=await analyze(['Workers must wear '+object+'.'])
  assert.equal(r.groups.length,0)
 }
})
test('Qualified notices retain their subject, service and unit',async()=>{
 const a='For Equipment Rentals, customers must send at least 3 weeks’ prior written notice.'
 const [g]=await shared([a,'For Equipment Rentals, customers shall give at most 2 weeks of prior written notice.'])
 assert.deepEqual(g.range,[3,2]);assert.equal(g.unit,'weeks')
 for(const b of [a.replace('Equipment','Vehicle'),a.replace('customers','suppliers'),a.replace('weeks','days'),a.replace('notice','notice before expiry')]){
  assert.equal((await shared([a,b])).length,0)
 }
})
test('Double-written durations verify agreement before collapsing',async()=>{
 for(const [word,n] of [['six',6],['nine',9],['twelve',12]]){
  const clause='Renters shall give at least '+word+' ('+n+') hours of notice before departure.'
  const [g]=await shared([clause,'Renters must provide at most 4 hours notice before departure.'])
  assert.deepEqual(g.range,[n,4]);assert.equal(g.rows[0].quote,clause)
  assert.equal((await analyze([clause.replace('('+n+')','(2)')])).groups.length,0)
 }
})
test('Qualifiers must survive extraction',async()=>{
 for(const end of ['whenever instructed','as needed','if directed','unless exempt']){
  assert.equal((await analyze(['Staff must wear masks '+end+'.'])).groups.length,0)
 }
 for(const [a,b] of [
  ['Applicants must be at least 21 years old by the first day of training.','Applicants must be at most 18 years old by the first day of employment.'],
  ['Each bag must weigh at most 12 kg.','Each parcel must weigh at least 16 kg.'],
  ['Cabin bags must weigh at most 8 kg.','Checked bags must weigh at least 12 kg.'],
  ['Tenants must give written notice of renewal at least 3 days before expiry.','Tenants must give written notice of cancellation at most 2 days before expiry.']
 ])assert.equal((await shared([a,b])).length,0)
})
test('preserve additional obligations for manual review',async()=>{
 for(const q of ['Applicants must be at least 21 years old and must carry ID.', 'Drivers shall wear boots and shall bring gloves.', 'Files must be under 5 MB and must include a signature.']){
  const result=await analyze([q])
  assert.equal(result.groups.length,0)
  assert.equal(result.reviews.length,1)
 }
})
