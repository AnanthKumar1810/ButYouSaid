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
test('prohibited alternatives preserve complete object, actor and activity',async()=>{
 for(const [actor,verb,obj,activity] of [
  ['Pilots','carry','liquids, matches or fuel','boarding or leaving aircraft'],
  ['Editors','share','private or restricted records','checking drafts'],
  ['Visitors','bring','food, drinks, or pets','touring exhibits']]){
  const q=actor+' must not '+verb+' '+obj+' while '+activity+'.'
  const [g]=await shared([q,q.replace('must not','shall not')])
  assert.deepEqual(g.range,[0,0])
  assert.equal(g.rows[0].scope,'actor '+actor.toLowerCase()+' while '+activity)
  assert.equal(g.rows[0].quote,q)
  for(const b of [q.replace(actor,'Staff'),q.replace(activity,'travelling'),q.replace(obj,'fuel'),q.replace(' while '+activity,'')])assert.equal((await shared([q,b])).length,0)
 }
})
test('reject ambiguous bans, positive alternatives and exceptions',async()=>{
 for(const clause of ['must not bring food and drinks','must bring water or tea','cannot use pens, pencils or ink unless approved','may not carry bags or boxes while travelling if authorised','must not use cameras or phones while on duty']){
  assert.equal((await analyze(['Visitors '+clause+'.'])).groups.length,0)
 }
})
test('preserve duty locations and coordinated bans',async()=>{
 const a='Workers must carry radios at all times while inside the plant.'
 assert.deepEqual((await shared([a,a]))[0].range,[1,1])
 assert.equal((await shared([a,a.replace('plant','tunnel')])).length,0)
 for(const s of ['Editors shall not copy, print or circulate drafts while reviewing manuscripts.', 'Guests cannot bring food, drinks, bags.', 'Staff may not transfer records to a vendor licensed under the regulations.']){
  const [g]=await shared([s,s])
  assert.deepEqual(g.range,[0,0])
  assert.equal((await analyze([s.slice(0,-1)+' unless approved.'])).groups.length,0)
 }
})
test('restrict calendar, payment and quota comparisons',async()=>{
 for(const [a,b] of [
 ['We will reply within 2 hours, Tuesday through Friday.','We will reply within 4 hours.'],
 ['Invoices must be paid within 20 days of the invoice date.','Invoices must be paid within 10 days after receipt.'],
 ['Each user can make up to 80 requests per minute.','Each account can make up to 200 requests per minute.']
 ])assert.equal((await shared([a,b])).length,0)
})
test('qualifying phrases stay attached to the entire list',async()=>{
 const q='Technicians shall not use oils, sprays, or solvents which might damage painted surfaces.'
 const [g]=await shared([q,q])
 assert.deepEqual(g.range,[0,0])
 assert.equal((await shared([q,q.replace('painted','sealed')])).length,0)
 assert.equal((await shared([q,q.replace('which might damage painted surfaces','unless approved')])).length,0)
})
test('common age threshold preserves its complete purpose',async()=>{
 const q='Applicants must be at least 22 years old to obtain a day or night permit.'
 const [g]=await shared([q,q.replace('22','26')])
 assert.deepEqual(g.range,[26,Infinity])
 assert.equal((await shared([q,q.replace('night','weekend')])).length,0)
})
test('notice purposes, combined actors and times stay distinct',async()=>{
 for(const [q,from,to] of [
 ['To reschedule an appointment without paying a fee, clients shall send at least 8 hours notice.','reschedule','cancel'],
 ['Vendors and brokers must give at least 8 hours notice before the scheduled auction closing time to qualify for a rebate.','auction','sale']
 ]){
  const [g]=await shared([q,q.replace('8','36')])
  assert.equal(g.range[0],36)
  assert.equal((await shared([q,q.replace(from,to)])).length,0)
 }
})
test('do not discard prerequisites or additional actions',async()=>{
 for(const q of ['Once we receive payment, we will reply within 6 hours.','Drivers must be at least 20 years old without a supervisor.','You can borrow up to 6 books and reserve up to 4 books.','Videos must not exceed 10 minutes and must include captions.']){
  const r=await analyze([q])
  assert.equal(r.groups.length,0)
  assert.equal(r.reviews.length,1)
 }
})
test('scoped prohibitions and mandatory duties remain atomic',async()=>{
 for(const text of ['Distributing games, media or photos is forbidden.', 'Records must not be altered, deleted, or copied under any circumstances.', 'Disclosure (including unpublished work) is prohibited.']){
  const [g]=await shared([text,text])
  assert.deepEqual(g.range,[0,0])
  assert.equal((await shared([text,text.slice(0,-1)+' unless authorised.'])).length,0)
 }
 for(const q of ['Workers must wear boots during repairs and inspections.','Staff must display badges at all times within the building.','Training is mandatory for all employees.']){
  const [g]=await shared([q,q])
  assert.deepEqual(g.range,[1,1])
  assert.equal((await shared([q,q.replace(/repairs|building|employees/,'visitors')])).length,0)
 }
})
test('preserve API method, notice purpose and quantity scope',async()=>{
 for(const [a,b] of [
 ['POST requests: up to 45 requests per minute','GET requests: up to 45 requests per minute'],
 ['The service provider shall send at least 9 days written notice to change the tariff.','The service provider shall send at least 9 days written notice to change the schedule.'],
 ['Maximum file size permitted is 78 MB.','File size must not exceed a total of 78 MB.']
 ]){
  for(const q of [a,b])assert.equal((await shared([q,q])).length,1)
  assert.equal((await shared([a,b])).length,0)
 }
 for(const n of [3,17,54]){
  const [g]=await shared(['Packages shall not weigh more than '+n+' kilograms.', 'A package must not exceed '+(n+1)+' kg.'])
  assert.deepEqual(g.range,[0,n])
 }
})
test('attendance, licenses and separate deadlines stay unresolved',async()=>{
 for(const q of ['Teams must have at least two players present for roll call.','Applicants must be at least 25 years old with a valid work permit.','You may borrow up to six books and you have to return them within ten days.','Attendance is mandatory for all except guests.']){
  assert.equal((await analyze([q])).groups.length,0)
 }
})
test('vary activity, place, notice purpose and quantitative limits',async()=>{
 for(const q of ['Workers must wear boots while welding.','Running or skating is forbidden inside the arena.','Families leaving a rental property shall give at least 9 weeks notice.','The minimum attendance for certification is 62% per module.','Groups of up to nine individuals are allowed.','Maximum weight per parcel is 55 kg.']){
  assert.equal((await shared([q,q])).length,1,q)
 }
 for(const [q,x,y] of [['Workers must carry ID while entering.','entering','leaving'],['Running is prohibited in the hall.','hall','park'],['Clients must give at least 18 hours notice for returns or exchanges.','returns','updates']])assert.equal((await shared([q,q.replace(x,y)])).length,0)
})
test('avoid treating additional qualifications as unconditional limits',async()=>{
 for(const q of ['Applicants must be at least 22 years old and a local resident.','Teams need at least 3 male players on the court.','Riders must wear helmets while riding unless exempt.'])assert.equal((await analyze([q])).groups.length,0)
})
test('qualified scopes keep distinct limits apart',async()=>{
 for(const [a,from,to] of [
  ['The short film must not exceed 13 minutes (including credits).','credits','titles'],
  ['Maximum file size for uploads via the mobile app is 77 MB.','mobile','desktop'],
  ['Rate limiting is enforced at 81 requests per hour per account.','account','device'],
  ['To postpone a booking, members shall give at least 5 days notice before the event.','postpone','cancel'],
  ['Visitors must wear eye protection during welding.','welding','painting'],
  ['Attendance is required for both instructors and trainees.','instructors','staff'],
  ['Members of Arts and Sciences must be at least 24 years old.','Arts','Music']
 ]){
  assert.equal((await shared([a,a])).length,1,a)
  assert.equal((await shared([a,a.replace(from,to)])).length,0,a)
 }
})
test('postposed writing requirement preserves actor and event',async()=>{
 const [g]=await shared(['Sellers shall give at least 16 days notice in writing before renewal.','Sellers must give at least 9 days written notice before renewal.'])
 assert.equal(g.range[0],16)
 assert.match(g.rows[0].contextLabel,/written/)
})
test('unrelated numbers and individual qualifications require review',async()=>{
 for(const text of ['Visitors must be at least 21 years old for climbs above 1500 metres.','Applicants must be at least 15 years old by May of the intake year.','You can borrow up to 6 books and 7 magazines.','Teams must consist of locals and every player must have played at least 3 matches.']){
  assert.equal((await analyze([text])).groups.length,0,text)
 }
})
test('Physical measurements cannot become age endpoints', async()=>{
 for(const u of ['pounds','lbs','kg','cm','inches']){
  const r=await analyze(['Visitors must be at least 12 years old and under 160 '+u+'.'])
  assert.equal(r.groups.length,0)
  assert.equal(r.reviews.length,1)
 }
})
test('Separate duration and format, roster and scoring, actor and equipment',async()=>{
 for(const [text,expected] of [
  ['Groups must consist of at least 6 members (top 2 scores count).',[6,Infinity]],
  ['Training films must not exceed 35 seconds, including closing credits.',[0,35]],
  ['Each crate must not exceed 45 kg.',[0,45]],
  ['Officials must carry, as a minimum, a radio.',[1,1]]]){
   const r=await analyze([text])
   assert.deepEqual(r.groups[0]?.range,expected)
 }
 for(const docs of [
  ['Each carton must not exceed 9 kg.','Each crate must not exceed 7 kg.'],
  ['Drivers must wear, as a minimum, a vest.','Marshals must wear, as a minimum, a vest.']
 ])assert.equal((await shared(docs)).length,0)
})
test('Keep allowances and resource scopes distinct across policies',async()=>{
 for(const pair of [
  ['Maximum file size: 8 MB per document.','Maximum file size: 4 MB per image.'],
  ['Borrow up to 9 books a week.','Borrow up to 7 books a month.'],
  ['This endpoint is limited to 20 requests per minute from an IP address.','Rate limiting is enforced at 15 requests per minute per user.']
 ])assert.equal((await shared(pair)).length,0)
 const r=await analyze(['Maximum file size: 12 MB;'])
 assert.equal(r.groups[0].rows[0].quote,'Maximum file size: 12 MB;')
})
