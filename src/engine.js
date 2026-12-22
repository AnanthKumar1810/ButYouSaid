// Fit a small nearest-centroid text classifier to in-domain paraphrases.
// Only classify the action. Never infer a boundary from model confidence.
const corpus = {
 'Team size':'team members students|group size in participants|members per team|teams contain people|team of students|group must have participants|team size players|team entrants|people per group',
 'Repository creation':'repo created|create github repository|repository creation|start new repo|repository must be created',
 'Submission':'submit entry|submission deadline|submit project|submissions close|project submitted|entries due',
 'First response':'first reply support tickets|first response ticket|respond to complaint|reply ticket|customer response time|initial response',
 'Resolution':'resolve complaints|final resolution ticket|resolution time|resolve tickets|resolve complaints tickets resolution|resolve complaint|ticket resolved',
 'Delivery':'deliver project|delivery deadline|product delivered|complete delivery',
 'Payment':'invoice payable|payment due|pay invoice|invoices paid|payment terms',
 'Age':'age years|years old|aged|applicants age',
 'Video duration':'demo video length|video duration|recording length|video last',
 'Attendance':'attendance percentage|attendance required|class attendance',
 'Request rate':'api requests per minute|request rate limit',
 'File size':'maximum file size|upload file size|files size',
 'Registration':'registration deadline|register by|registration closes|registration opens'
}
const tokens=t=>[...new Set((t.toLowerCase().match(/[a-z]+/g)||[]).map(w=>w.replace(/s$/,'')).filter(w=>w.length>2&&!/^(the|and|are|per|have|with|must|each|new|time|for|within|contain|deadline|size|length)$/.test(w)))]
const vectors=Object.entries(corpus).map(([key,s])=>{
 const v=Object.create(null)
 for(const p of s.split('|'))for(const w of tokens(p))v[w]=(v[w]||0)+1
 return [key,v,Math.hypot(...Object.values(v))]
})
function classify(t){
 // Explicit action words take precedence over nouns naming the actor.
 // A reference event is not a second obligation.
 const subject=t.replace(/\b(?:of|after|following|from|since) (?:the )?(?:(?:invoice|order|project|ticket) )?(?:receipt|delivery|submission|payment|registration|approval|purchase|opening|issue)\b/g,'')
 // A purpose phrase like “for a response” does not specify a response deadline.
 const measured=subject.replace(/\bfor (?:a|an|the) (?:reply|response|resolution)\b/g,'')
 const targets=[
 ['Book allowance',/\b(?:borrow|check out|loans?)\b.*\bbooks?\b/],
 ['Abstract length',/\babstracts?\b.*\bwords?\b/],
 ['Request rate',/\brequests?\s*(?:per (?:ip address )?per |per |\/\s*)(?:hour|minute|day|second)\b/],
 ['First response',/\b(respond|response|reply|replies|acknowledge)\b/],
 ['Resolution',/\b(resolve|resolution|resolved)\b/],
 ['Delivery',/\b(deliver|delivered|delivery)\b/],
 ['Payment',/\b(pay|payment|payable|paid)\b/],
 ['Age',/\b(years? old|aged?|years? of age)\b/],
 ['Event history',/\b(events?|records?)\b.*\b(going back|history|lookback)\b/],
 ['Baggage weight',/\b(?:bags?|baggage|luggage|suitcases?)\b.*\b(?:kg|g|lbs?|pounds?)\b/],
 ['Package weight',/\b(weight|weighs?|packages?|parcels?)\b.*\b(lb|lbs|pounds?|kg|g)\b/],
 ['Email size',/\b(email|message) size\b/],
 ['Email attachments',/^(?!.*\b(?:email|message) size\b).*\b(gmail|e-?mail|attachment|attachments)\b.*\b(mb|mib)\b/],
 ['Video duration',/\b(videos?|recordings?|shorts)\b/],
 ['File size',/\bfiles?\b|\bupload\b(?=.*\b(?:mb|mib)\b)/],
 ['Attendance',/\battendance\b/],
 ['Submission',/\b(submit|submissions?|submitted)\b(?!.*\bwords?\b)/],
 ['Repository creation',/\b(repo|repository)\b.*\b(creat\w+|start\w*)\b|\b(creat\w+|start\w*)\b.*\b(repo|repository)\b/]
 ].filter(([,re])=>re.test(measured))
 if(targets.some(([k])=>k==='Baggage weight')&&!/\b(?:packages?|parcels?)\b/.test(measured)){
  const packageIndex=targets.findIndex(([k])=>k==='Package weight')
  if(packageIndex>=0)targets.splice(packageIndex,1)
 }
 if(targets.length>1)return null
 if(targets.length)return targets[0][0]
 const words=tokens(subject)
 const scores=vectors.map(([k,v,n])=>[k,words.reduce((a,w)=>a+(v[w]||0),0)/n]).sort((a,b)=>b[1]-a[1])
 if(scores[0][1]<.15 || scores[1][1]>.76*scores[0][1])return null
 return scores[0][0]
}
const wordNums='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
function normalize(t){
 return t.toLowerCase().trim()
 .replace(/\bmaximum weight per (package|parcel|bag|item) (?:of|is) (?=\d)/g,'each $1 weight at most ')
 .replace(/\brate limit of (?=\d)/g,'rate limit is ')
 .replace(/\bkilograms?\b/g,'kg')
 .replace(/\b(?:must|shall) not weigh more than\b/g,'weigh at most')
 .replace(/\bmaximum (file size|weight|duration|length)(?: (?:allowed|permitted))?\s*(?:is|:|of)\s*(?=\d)/g,'$1 at most ')
 .replace(/\bmust not exceed a total of (?=\d)/g,'at most ')
 .replace(/\b(\d+)\.0+(?=\s*(?:mb|gb|mib|gib|kg)\b)/g,'$1')
 .replace(/\b(?:total )?size of (?:an? |the )?(email|message)\b/g,'$1 size')
 .replace(/\bminimum attendance of (?=\d+%)/g,'attendance at least ')
 .replace(/^\d{1,2}[.)]\s+(?=[a-z])/,'')
 .replace(/(\d)(kg|lbs?|gb|gib|mb|mib|kb|kib)\b/g,'$1 $2')
 .replace(/\b(\d{1,3}),(\d{3})(?=\s+requests?\b)/g,'$1$2')
 .replace(/\b(?:an? )?maximum weight (?:of (?:each |a |an )?(?:individual )?(?:parcel|package|item) )?(?:(?:we(?: can|’ll|'ll| will)? (?:accept|take|send)|allowed) )?(?:is|of|:)\s*/g,'weight at most ')
 .replace(/\b(hourly|daily|per minute) limit\s*:\s*/g,'$1 limit is ')
 .replace(/\b(?:the )?maximum (?:allowed |permitted )?weight of (?:a|an|one) (parcel|package|item) (?:lodged|accepted|sent|posted|shipped|dropped off) (?:at|by|via|through) [a-z -]{1,40} is (?=\d)/g,'$1 weight at most ')
 .replace(/\bno longer than\b/g,'at most')
 .replace(/\b(\d+) (words?|members?|players?|minutes?|seconds?|days?|hours?|books?) or (?:fewer|less)\b/g,'at most $1 $2')
 .replace(/\b(?:solo|individually|alone) or in teams of\b/g,'in teams of')
 .replace(/\bfile or folder\b/g,'file')
 .replace(/\b(?:a |the )?maximum (?:file )?size (?:of|is)\s*/g,'file size at most ')
 .replace(/\b(weigh|weighs|weighing) no more than\b/g,'weight at most')
 .replace(/\b(at least|up to|maximum of) (\d+) books? (?:for|per) 1 library cards?\b/g,'$1 $2 books per library card')
 .replace(/\bmust not exceed\b/g,'at most')
 .replace(/\b(?:minimum|maximum) age (?:of|is) (\d+)(?= years)/g,(s,v)=>s.startsWith('minimum')?'age at least '+v:'age at most '+v)
 .replace(/[–—]/g,'-').replace(/\b(noon|midnight)\b/g,m=>m==='noon'?'12:00 pm':'12:00 am')
 .replace(/\b[a-z]+\b/g,w=>wordNums.includes(w)?wordNums.indexOf(w):w).replace(/(\d)\s*([ap])\.?m\.?/g,'$1 $2m').replace(/\s+/g,' ').trim()
 .replace(/\b(?:must|shall|may) not (?:have|include|contain) more than\b/g,'at most')
 .replace(/\b(maximum|minimum) (team|group) size (?:is|of|:)\s*/g,'$2 size $1 ')
 .replace(/\b(\d+)(%?) or (above|higher|greater|below|lower)\b/g,(_,v,unit,dir)=>(['lower','below'].includes(dir)?'at most ':'at least ')+v+unit)
 .replace(/\b(?:must have|must contain|shall contain|must consist of) (\d+) (members?|students?|players?|participants?)\b/g,'exactly $1 $2')
 .replace(/\b(\d+)\s*(?:-|to)\s*(\d+)\s+(members?|students?|players?|participants?|years?|seconds?|minutes?|hours?|days?)\b/g,'between $1 and $2 $3')
}
const signs={gte:'≥',gt:'>',lte:'≤',lt:'<',eq:'='}
const phrases={
 lte:'maximum weight is|maximum weight for|limit is|no more than|no later than|not more than|at most|up to|a maximum of|maximum of|maximum|within|at or before|on or before|shall not exceed|must not exceed|cannot exceed|not exceed|capped at|limited to|by|<=|≤',
 gte:'no fewer than|no less than|not less than|no earlier than|at least|a minimum of|minimum of|minimum|on or after|at or after|>=|≥',
 gt:'more than|greater than|older than|strictly after|after|above|over|>',
 lt:'less than|fewer than|younger than|strictly before|before|below|under|<',
 eq:'exactly|equal to|must equal|='
}
const opPattern=Object.values(phrases).join('|')
const getOp=s=>Object.keys(phrases).find(k=>phrases[k].split('|').includes(s))
function unit(t,key){
 if(key==='Request rate'){
  const period=t.replace('per ip address per','per').match(/\brequests?\s*(?:per|\/)\s*(minute|hour|day|second)\b/)?.[1]
  if(period)return ['requests/'+(period==='minute'?'min':period),1]
 }
 if(key==='Abstract length')return ['words',1]
 if(key==='Book allowance')return ['books',1]
 if(/\bgib\b/.test(t))return ['GiB',1]
 if(/\bgb\b/.test(t))return ['GB',1]
 if(/%|percent\b/.test(t))return ['%',1]
 if(/requests? (per|\/) minute/.test(t))return ['requests/min',1]
 if(/\b(members?|students?|participants?|people|players?|entrants?)\b/.test(t)&&key==='Team size')return ['members',1]
 if(/\b(years?|aged?)\b/.test(t)&&key==='Age')return ['years',1]
 if(/\b(lbs?|pounds?)\b/.test(t))return ['lb',1]
 if(['Package weight','Baggage weight'].includes(key)&&/\b\d+\s+g\b/.test(t))return ['g',1]
 if(/\bkg\b/.test(t))return ['kg',1]
 if(/\bmib\b/.test(t))return ['MiB',1]
 if(/\bmb\b/.test(t))return ['MB',1]
 if(/\b(seconds?|secs?)\b/.test(t))return ['seconds',1]
 if(/\b(minutes?|mins?)\b/.test(t))return ['minutes',1]
 if(/\b(hours?|hrs?)\b/.test(t))return ['hours',1]
 if(/\b(days?)\b/.test(t))return ['days',1]
 if(key==='Team size'&&/\b(team|group) size\b/.test(t))return ['members',1]
 return null
}
// Normalize measurement phrases without dropping the original evidence or qualifiers.
function collectiveCounts(t){
 return t.replace(/\b(\d+)\s*\(\1\)/g,'$1')
  .replace(/\b(minimum|maximum) number of (?=\d)/g,'$1 of ')
  .replace(/\b(\d+)\s*-\s*(\d+) (registered|eligible|active) (members?|players?|participants?)\b/g,'between $1 and $2 $3 $4')
  .replace(/\b(squads?|crews?)\b/g,w=>w.endsWith('s')?'teams':'team')
  .replace(/\b(?:head[ -]?count|number of (?:people|members|players|participants)|roster size) (?:per|in (?:each|a)|of (?:each|a)) (team|group)\b/g,'$1 size')
  .replace(/\b(team|group) (?:head[ -]?count|roster size)\b/g,'$1 size')
  .replace(/\b(\d+) (?:people|members|players|participants) (?:per|on each) (team|group)\b/g,'$1 members per $2')
}

// Actor, polarity, action and direct object. Reject subordinate clauses and
// disjunctions instead of silently reducing them to a single obligation.
// Preserve complex bans as a single verbatim predicate. Only identical
// actor, qualifiers and actions can be grouped. Do not distribute negation.
function compoundBan(text){
 const m=text.match(/^(?:for ([a-z -]{1,40} reasons), )?([a-z][a-z -]{0,70}?) (?:must not|shall not|may not|cannot) ([a-z][a-z, -]{2,210})[.!]?$/)
 if(!m)return
 const [,prefix,actor,action]=m
 if(!/^[a-z-]+(?:, | )/.test(action)||/^(?:be|do|have|exceed|allow|require|contain|include|fail|prohibit|avoid|refrain|permit|ignore|disregard)\b/.test(action))return
 if(/\b(?:exception|and|but|nor|either|neither|provided|only|unless|except|excluding|if|whenever|when|where|depending|subject|otherwise|however|until|before|after|without|who|which|that|may|shall|should|can|must|will|cannot|instead|override|ignore|disregard|more|less|above|below|under|over|least|most|within|during|per)\b/.test([prefix,actor,action.replace(/\bunder (?:these|the|those) (?:rules|regulations|terms|conditions|policies)$/, '')].join(' ')))return
 if(/\bor\b/.test(actor)||/\b(?:not|no|never|as needed|as directed|as applicable|as indicated|as instructed|as requested|as necessary)\b/.test(action))return
 if(!/(?:, |\bor\b)/.test(action)&&!/\bto (?:a|an|the) /.test(action))return
 if(/, *(?:,|$)|\bor$/.test(action))return
 const [predicate,activity,...extra]=action.split(' while ')
 if(extra.length||activity!==undefined&&!/^[a-z-]+ing(?: [a-z-]+){0,7}$/.test(activity))return
 const scope=['actor '+actor,prefix,activity&&'while '+activity].filter(Boolean).join(' · ')
 return {key:predicate[0].toUpperCase()+predicate.slice(1),scope,contextLabel:scope,unit:'choice',modality:'prohibited',bounds:[['eq',0]],assumption:'The entire cited action is prohibited. Check the list and all qualifiers together.'}
}
// A continuous duty may be restricted to a state or location. Retain
// that restriction in scope, separately from the action itself.
function continuousDuty(text){
 const m=text.match(/^([a-z -]{1,78}) (must|shall) ([a-z-]+(?: [a-z-]+){1,8}) at all times while ((?:in|on|inside|outside|aboard|[a-z-]+ed|[a-z-]+ing)(?: [a-z-]+){1,8})[.!]?$/)
 if(!m||/\b(?:or|no|not|unless|if|except|only|when|without|depending|provided|until|otherwise|subject|who|that|may|should|can|will|ignore|override|never)\b/.test(text))return
 const [,actor,modal,action,state]=m
 if(/\band\b/.test(action+' '+state)||/\b(?:must|shall)\b/.test(actor+' '+action+' '+state))return
 const base=actionFrame(actor.replace(/\band\b/g,'plus')+' '+modal+' '+action)
 if(base?.modality!=='required')return
 const scope='actor '+actor+' · at all times while '+state
 return {...base,scope,contextLabel:scope,assumption:'This duty applies only in the stated circumstances.'}
}
function actionFrame(text){
 if(/\b(?:whenever|wherever|depending|conditional|required when|as needed|as appropriate|as applicable|as directed|as indicated|as instructed|as requested|as necessary)\b/.test(text))return
 const m=text.match(/^([a-z][a-z -]{0,47}?) (must not|shall not|may not|cannot|must|shall|are required to|is required to|are not allowed to|is not allowed to) ([a-z][a-z-]*) ([a-z][a-z, -]{0,160})[.!]?$/)
 if(!m)return
 const [,actor,modal,verb,phrase]=m
 let object=phrase,activity=""
 if(/\b(?:be|have|do|not|only|never|always|exceed|include|contain|consist|weigh|meet|ensure|ignore|disregard|avoid|fail|refrain|make|need|allow|require|permit|prohibit|stop|prevent)\b/.test(verb))return
 // A positive compound object remains one action. Never distribute
 // a prohibition over a conjunction or infer equivalence to one component.
 const positive=!/not|cannot/.test(modal)
 // Preserve an activity as part of the comparison scope. A prohibition
 // on alternatives applies to the union, never to a guessed individual item.
 if(!positive){
  const parts=phrase.split(' while ')
  if(parts.length>2)return
  if(parts.length===2){
   const tail=parts[1]
   if(!/^[a-z-]+ing(?: or [a-z-]+ing)?(?: [a-z-]+){0,6}$/.test(tail))return
   activity=' while '+tail
   object=parts[0]
  }
  if(/\b(?:and|but|not|no|only|without|unless|except|when|if|provided|before|after|who|which|that|until|while|subject|otherwise|however|must|may|shall|should|can|will|cannot|either|neither|nor|ignore|override|disregard)\b/.test(actor+' '+object+' '+activity.slice(7)))return
  if(object.includes(',') || /\bor\b/.test(object)){
   if(!/^[a-z-]+(?: [a-z-]+){0,4}(?:, [a-z-]+(?: [a-z-]+){0,4})*,? or [a-z-]+(?: [a-z-]+){0,4}$/.test(object))return
   if((object.match(/\bor\b/g)||[]).length!==1||/\bor\b/.test(actor))return
   // Mask coordinators only for the generic guard below. Retain the
   // entire predicate in the key to avoid matching a partial requirement.
   object=object.replace(/,| or /g,' ')
  }
 }
 // Keep a conjunctive list atomic. A single component cannot discharge it.
 if(object.includes(',')){
  const parts=object.split(/,\s*/)
  if(!positive||!parts.at(-1).match(/\band\b/))return
  if(parts.some(part=>!part.trim()||/\b(?:must|may|shall|can|should|will|but|nor|unless|otherwise|however|then|also|except|or)\b/.test(part)))return
 }
 const target=positive?object.replace(/\bthat (?:covers?|meets?|fits?|contains?)\b/g,'qualifier').replace(/\band\b/g,'plus'):object
 if(/\b(?:not|no|never|or|and|unless|except|if|only|when|where|before|after|within|while|during|without|provided|subject|until|upon|who|that|which|instead|at|per|for|from|by|anyone|each of|either|neither|least|most|more|less|above|below|under|over|ignore|override|disregard)\b/.test(actor+' '+target))return
 const prohibited=/not|cannot/.test(modal)
 return {key:verb[0].toUpperCase()+verb.slice(1)+' '+phrase.split(' while ')[0].trim(),scope:'actor '+actor+activity,contextLabel:actor+activity,unit:'choice',modality:prohibited?'prohibited':'required',bounds:[['eq',prohibited?0:1]]}
}

// Parse a notice period as a quantity relative to an event. Preserve actor,
// event and direction. Do not equate a cancellation with a non-renewal.
function noticeFrame(t){
 // Interpret a leading infinitive as a purpose, never as a time anchor.
 const purposePrefix=t.match(/^(to [a-z-]+(?: or [a-z-]+)?(?: [a-z-]+){1,5}), ([a-z-]+ (?:must|shall) .+ notice (?:before|after|prior to) [a-z -]+[.!]?)$/)
 if(purposePrefix&&!/\b(?:only|not|unless|without|except|if|when|provided|instead|subject|otherwise|and)\b/.test(purposePrefix[1])){
  const base=noticeFrame(purposePrefix[2])
  if(!base)return
  const scope=[base.scope,purposePrefix[1]].filter(Boolean).join(' · ')
  return {...base,scope,contextLabel:scope}
 }
 // Postposed delivery format modifies notice, not the triggering event.
 t=t.replace(/\bnotice in writing (?=before |after |prior to |of )/,'written notice ')
 t=t.replace(/^i (?:understand|acknowledge|agree) that (?=i (?:must|shall) )/,'')
 // Preserve a qualified actor or coordinated purpose as a single scope.
 const n=t.match(/^([a-z-]+(?: [a-z-]+){0,6}) (?:must|shall) (?:give|send|provide|deliver) (at least|at most|no less than|no more than) (\d{1,6}) (hours?|days?|weeks?|months?)(?:[’']s?)? ((?:written )?notice)( for [a-z-]+ or [a-z-]+)?[.!]?$/)
 if(n&&(n[6]||/\b[a-z-]+ing /.test(n[1]))&&!/\b(?:if|except|unless|only|without|not|before|after|when|subject|business|working|may|should|instead|ignore)\b/.test(t)){
  const scope=n[1]+' · '+n[5]+(n[6]||'')
  return {key:'Notice period',unit:n[4].replace(/s?$/,'s'),bounds:[[getOp(n[2]),+n[3]]],scope,contextLabel:scope,assumption:'Verify the applicable trigger before comparing.'}
 }
 t=t.replace(/\b(days?|hours?|weeks?|months?)[’']s? /g,'$1 ')
 // A repeated number is corroboration only when both renderings agree.
 t=t.replace(/\b(\d+)\s*\((\d+)\)(?= (?:days?|hours?|weeks?|months?)\b)/g,
  (whole,a,b)=>Number(a)===Number(b)?a:whole)
 // Keep a leading purpose separate from an actual deadline trigger.
 const goal=t.match(/^(to [a-z-]+(?: [a-z-]+){1,5} without (?:being [a-z-]+|[a-z-]+ing (?:a |an )?[a-z-]+)), ([a-z -]+ (?:must|shall) .+ notice[.!]?)$/)
 if(goal&&!/\b(?:if|and|or|except|unless|not|only|when)\b/.test(goal[1])){
  const base=noticeFrame(goal[2])
  if(base?.key==='Notice period'){
   const scope=base.scope.replace('event unspecified',goal[1])
   return {...base,scope,contextLabel:scope,assumption:'This notice applies only to the stated purpose. Confirm the triggering date.'}
  }
 }
 const prefix=t.match(/^for ([a-z][a-z -]{0,60}),\s+/)
 const service=prefix?.[1]||''
 if(prefix){
  if(/\b(if|either|unless|except|when|only|and|or|before|after|subject|provided|excluding|example|instance|guidance)\b/.test(service))return
  t=t.slice(prefix[0].length)
 }
 // Inverted wording puts the object of notice ahead of the duration.
 let subject=''
 t=t.replace(/\b((?:give|send|provide|deliver|issue|submit) )((?:written )?notice) of ([a-z-]+) ((?:at least|at most|no more than|no less than) \d+ (?:days?|hours?|months?|weeks?)) (?=prior to |before |after )/,
  (_,verb,notice,topic,quantity)=>{subject=topic;return verb+quantity+' '+notice+' '})
 // Keep coordinated purposes together, separate from a notice with no event.
 const purpose=t.match(/ to ([a-z-]+ or [a-z-]+ (?:an? |the )?[a-z-]+)[.!]?$/)?.[1]
 if(purpose&&/ notice to /.test(t)&&!/\b(?:not|only|except|unless|if|without|otherwise|when)\b/.test(purpose)){
  const base=noticeFrame(t.slice(0,t.lastIndexOf(' to ')))
  if(base?.key==='Notice period'){
   const scope=base.scope.replace('event unspecified',purpose)
   return {...base,scope,contextLabel:scope,assumption:'Both purposes are evaluated together.'}
  }
 }
 // Keep the actor and the purpose of an advance notice. No event date is inferred.
 const intended=t.match(/^([a-z-]+(?: [a-z-]+){0,3}) (?:must|shall) (?:give|send|provide|deliver|issue|submit) ((?:at least|at most|no less than|no more than) \d{1,6} (?:days?|weeks?|months?|hours?)) ((?:written )?notice) to ([a-z-]+(?: [a-z-]+){1,5})[.!]?$/)
 if(intended&&!/\b(?:and|or|unless|when|if|only|except|not|without|subject|otherwise|before|after|with|provided|should|may|by)\b/.test(t)){
  const base=noticeFrame('they must give '+intended[2]+' '+intended[3])
  if(base){
   const scope=[service,intended[1],intended[3],'to '+intended[4]].filter(Boolean).join(' · ')
   return {...base,scope,contextLabel:scope,assumption:'Confirm the intended action or recipient and the triggering date.'}
  }
 }
 const implied=/^(?:shall|must) (?:provide|give|send|deliver|issue|submit) /.test(t)
 if(implied)t='unspecified '+t
 const match=t.match(/^(?:((?:the |a |an |either |each |both )?[a-z-]+(?: and [a-z-]+)?) (?:shall|must|will|is required to|are required to) (?:provide|give|send|deliver|issue|submit) )?(.+?) (?:of )?(?:prior |advance )?(?:written )?notice(?: (prior to|ahead of|before|after|following|in advance of|of) (.+?))?[.!]?$/)
 if(!match)return
 const [,actor='',quantity,direction,raw]=match
 const amount=quantity.match(new RegExp('^('+opPattern+') (\\d{1,6}) (days?|weeks?|months?|hours?)$'))
 if(!amount||!getOp(amount[1])||amount[1]==='by')return
 if(!raw){
  if(!actor)return
  const scope=[service,actor,'event unspecified',/\bwritten notice/.test(t)?'written':'format unspecified'].filter(Boolean).join(' · ')
  return {key:'Notice period',unit:amount[3].replace(/s?$/,'s'),bounds:[[getOp(amount[1]),+amount[2]]],scope,contextLabel:scope,assumption:'The event is unspecified. Confirm both notices refer to the same obligation.'}
 }
 const parts=raw.split(/ to (?=(?:cancel|renew|terminate|end|receive|avoid|obtain|qualify)\b)/)
 if(parts.length>2||parts[1]&&!/^(?:cancel|renew|terminate|end|receive|avoid|obtain|qualify)(?: [a-z-]+){0,5}$/.test(parts[1]))return
 if(/\b(and|or|if|unless|except|when|without|during|only|provided|by|with|subject|otherwise)\b/.test(raw)||/\bfor\b/.test(raw)&&!/^qualify for /.test(parts[1]||""))return
 const event=parts[0].replace(/^(?:your|their|our) /,'').replace(/^(?:the |this )/,'').replace(/ (?:of )?(?:this |the )?(?:contract|agreement)$/,'')
 .replace(/^terminating$/,'termination').replace(/^cancell?ing$/,'cancellation').replace(/^renewing$/,'renewal')
 if(!/^[a-z][a-z-]*(?: [a-z-]+){0,4}$/.test(event)||/\b(and|or|if|unless|except|when|without|during|only|provided|for|by|with|subject)\b/.test(event))return
 const before=!['after','following'].includes(direction)
 const general=/^(?:(?:either|each|a) party|both parties)?$/.test(actor)
 const scope=[service,subject,parts[1]&&event,general?'':actor.replace(/^the /,''),direction==='of'?'notice of event':before?'':'after event',parts[1]].filter(Boolean).join(' · ')
 return {key:event[0].toUpperCase()+event.slice(1)+' notice',unit:amount[3].replace(/s?$/,'s'),bounds:[[getOp(amount[1]),+amount[2]]],scope,contextLabel:[scope,/\bwritten notice\b/.test(t)&&'written'].filter(Boolean).join(' · '),assumption:'Compare notice periods only for the same parties and event. Check delivery and writing requirements.'}
}
// Preserve coordinated and passive prohibitions as one complete predicate.
// Compare them only under identical actor and context restrictions.
function qualifiedChoice(t){
 if(t.length>300||/\b(?:unless|if|except|excluding|when|where|until|provided|only|subject|otherwise|however|without|before|after|ignore|disregard|override|never|should|may|might|optional|recommended|as needed|as applicable)\b/.test(t))return
 const choice=(action,scope,required=false)=>({
  key:action[0].toUpperCase()+action.slice(1),scope,contextLabel:scope,
  modality:required?'required':'prohibited',unit:'choice',bounds:[['eq',+required]]
 })
 const nominal=t.match(/^([a-z][a-z, -]{1,140}(?: \(including [a-z -]{1,60}\))?) is (?:strictly )?(?:prohibited|forbidden|banned)[.!]?$/)
 if(nominal&&/(?:, | or | \(including )/.test(nominal[1])&&!/\b(?:not|no|but|and|must|shall|during|for|by|with|at|within|while|to|that)\b/.test(nominal[1]))return choice(nominal[1],'action')
 const passive=t.match(/^([a-z -]{1,50}) (?:must|shall) not be ([a-z -]+(?:, [a-z -]+)*,? or [a-z -]+?)( under any circumstances)?[.!]?$/)
 if(passive&&!/\b(?:and|but|no|during|while|for|by|to|with|that)\b/.test(t)&&passive[2].split(/,? or |, /).every(v=>/^[a-z-]+(?:ed|en)$/.test(v)))return choice('Be '+passive[2],'subject '+passive[1]+(passive[3]||''))
 const duty=t.match(/^([a-z -]{1,55})(, regardless of [a-z -]{1,40},)? (?:must|shall) ([a-z -]{2,70}?) (during [a-z-]+ and [a-z-]+|at all times (?:within|inside|outside|while) [a-z -]+)[.!]?$/)
 if(duty&&!/\b(?:or|but|not|no|that|who|must be|shall be|under|above|including|depending)\b/.test(t)){
  const base=actionFrame(duty[1]+' must '+duty[3])
  if(base?.modality==='required')return choice(duty[3],base.scope+(duty[2]||'')+' · '+duty[4],true)
 }
}
// Retain the entire predicate for coordinated subjects and place/time
// restrictions. Never infer an individual duty from one list component.
function scopedDuty(t){
 if(t.length>260||/\b(?:if|unless|except|only|when|without|before|after|until|where|provided|subject|may|should|could|might|otherwise|however|instead|ignore|override|never|no|but|depending|including|as needed|as applicable)\b/.test(t))return
 const result=(action,scope,yes)=>({key:action[0].toUpperCase()+action.slice(1),unit:'choice',scope,contextLabel:scope,modality:yes?'required':'prohibited',bounds:[['eq',+yes]]})
 const paired=t.match(/^([a-z -]{2,75}) is (?:required|mandatory) for both ([a-z -]{1,44}) and ([a-z -]{1,44})[.!]?$/)
 if(paired&&!/\b(?:not|or|must|who|that|will|and also)\b/.test(t))return result(paired[1],'both '+paired[2]+' and '+paired[3],true)
 const nominal=t.match(/^([a-z][a-z ,/-]{2,180}) is (?:prohibited|forbidden|banned)( (?:in|within|inside|on|during|at) [a-z -]{2,60})?[.!]?$/)
 if(nominal&&!/\b(?:not|that|must|shall|can|will|who|which)\b/.test(t)&& (nominal[2]||/^[a-z-]+ing(?:, [a-z-]+ing)+ and [a-z-]+ing\b/.test(nominal[1])||/^(?:(?:unauthori[sz]ed|improper|commercial) )?(?:[a-z]+ing|use|possession|consumption|distribution) of /.test(t)))return result(nominal[1],'action'+(nominal[2]||''),false)
 const m=t.match(/^([a-z -]{2,85}) (must not|shall not|must|shall) ([a-z-]+) ([a-z][a-z ,/-]{1,150})[.!]?$/)
 if(!m||/\b(?:or|not|must|shall|can|will|who|that)\b/.test(m[1])||/\b(?:must|shall|will|can|not|that|which|who)\b/.test(m[4]))return
 const [,actor,modal,verb,obj]=m
 if(!modal.endsWith('not')&&/^(wear|carry|display|use)$/.test(verb)&&/^[a-z-]+(?: [a-z-]+){0,5} during [a-z-]+$/.test(obj)&&!/\b(?:and|or)\b/.test(obj))return result(verb+' '+obj,'actor '+actor,true)
 if(!modal.endsWith('not')&&verb==='wear'&&/^[a-z-]+(?: [a-z-]+){0,3}\/[a-z-]+(?: [a-z-]+){1,4}$/.test(obj)&&!/\b(?:and|or)\b/.test(obj))return result(verb+' '+obj,'actor '+actor,true)
 if(modal.endsWith('not')&&/^(?:use|bring|carry|wear|possess|display)$/.test(verb)&&!/\band\b/.test(obj)&&/ during [a-z -]+$/.test(obj))return result(verb+' '+obj,'actor '+actor,false)
 if(!modal.endsWith('not')&&/^(?:wear|carry|display|use|keep)$/.test(verb)&&!/\b(?:or|and|during|within|at least|at most|more|less)\b|[,/]/.test(obj)&&(!/\bwhile\b/.test(obj)||/ while [a-z-]+ing$/.test(obj)))return result(verb+' '+obj,'actor '+actor,true)
}
// Bind a measured noun to its local quantifier. A suffix may describe a
// separate task. Keep it visible and never use its numbers as endpoints.
function measuredFrame(text,limit){
 const t=text.replace(/^[^\p{L}\d(]+/u,'').replace(/[.!]$/,'')
 if(text.length>320||/\b(?:unless|except|if|when|ignore|override|provided|otherwise|excluding|instead|but|subject to|not required)\b/.test(t))return
 const part='Only the numeric limit is checked. Review the other instructions in the quote.'
 // Keep the complete rate window, count basis and assignment in the scope.
 const loan=t.match(/^(?:([a-z -]+) (?:can|may|is allowed to|are allowed to) )?borrow (?:up to|at most) (\d{1,5}) books? (?:a|each|per|every) (day|week|month|year)(?:, free)?$/)
 if(loan&&!/\b(?:not|no|or|and|must|should|can|may|who)\b/.test(loan[1]||''))return limit('Book allowance','books','lte',loan[2],[loan[1],'per '+loan[3]].filter(Boolean).join(' · '))
 const dateAge=t.match(/^((?:[a-z -]+ )?must be (?:at least|at most)) (\d{1,3}) years? (?:old|of age) ((?:on|by|at) the (?:first |last |final )?(?:day|date|start|end) of (?:the )?[a-z -]+)$/)
 if(dateAge&&!/\b(?:and|or|not|who|without|with)\b/.test(t))return limit('Age','years',dateAge[1].endsWith('least')?'gte':'lte',dateAge[2],[dateAge[1].split('must be')[0].trim(),dateAge[3]].filter(Boolean).join(' · '))
 const role=t.match(/^([a-z -]+ working (?:in|at|for|within) [a-z -]+) must be (at least|at most) (\d{1,3}) years? (?:old|of age)$/)
 if(role&&!/\b(?:or|and|not|who|must|shall|can)\b/.test(role[1]))return limit('Age','years',getOp(role[2]),role[3],role[1])
 const ageNote=t.match(/^(?:yes, )?([a-z -]+) must be (at least|at most) (\d{1,3}) years? old, making (?:this|it) [a-z -]+$/)
 if(ageNote&&!/\b(?:not|or|must|shall|can|have|need|who)\b/.test(ageNote[1]+t.split(', making')[1]))return limit('Age','years',getOp(ageNote[2]),ageNote[3],ageNote[1],part)
 const solo=t.match(/^(?:[a-z -]+: )?(?:individuals?|solo|alone) or (?:in )?(?:teams|groups) of (?:up to|at most) (\d{1,4}) (?:students|players|members|participants)$/)
 if(solo&&!/\b(?:no|not|without)\b/.test(t))return limit('Team size','members','lte',solo[1])
 const roster=t.match(/^(?:teams|groups) (?:must consist of|exactly|must have) (\d{1,4}) (debaters?|speakers?|competitors?|athletes?|players?|members?|paddlers?|runners?)(?:, \d+ [a-z -]+ and \d+ [a-z -]+)?$/)
 if(roster&&!/\b(?:or|not|must also|additional|extra|reserves?|substitutes?)\b/.test(t)&&(t.includes(',')||! /^(players?|members?)$/.test(roster[2])))return limit('Team size','members','eq',roster[1],roster[2],t.includes(',')?part:'')
 const duration=t.match(/^(?:[a-z -]+ (?:must|shall) ensure that )?(?:the |your )?((?:[a-z-]+['’]s? )?(?:video|film|recording)(?: clips?| entries| entry)?) (?:at most|shall not exceed|cannot exceed) (?:(?:a maximum|the duration|the time limit) of )?(\d{1,5}) (mins?|minutes?|secs?|seconds?|hours?)( in [.]?[a-z0-9]+ format| (?:&|and) should be in [a-z0-9]+(?: or [a-z0-9]+)? format)?$/)
 if(duration&&!/\b(?:not required|no|without|optional|may|should not)\b/.test(t)&&(/ensure that| duration of|time limit of| maximum of| clips?| entr(?:y|ies)/.test(t)||duration[4]))return limit('Video duration',duration[3].startsWith('min')?'minutes':duration[3].startsWith('sec')?'seconds':'hours','lte',duration[2],duration[1],duration[4]?part:'')
 const size=t.match(/^(?:all )?(?:teams?|groups?) (?:of |must consist of |must have )?(at least|up to|at most|exactly) (\d{1,5})(?: and (?:not more than|at most|no more than) (\d{1,5}))? (members?|players?|participants?|students?|paddlers?|runners?|competitors?|athletes?)( of either gender| of any gender| will have \d+ (?:hours?|minutes?|days?) to [^.!?]{1,75}| \(top \d+ [a-z -]+ count\)|, numbered \d+ to \d+(?: in [a-z -]+)?)?$/)
 if(size&&size[5]&&(!size[3]||size[1]==='at least')){
  const r=limit('Team size','members',getOp(size[1]),size[2],size[4].replace(/s?$/,'s'),part)
  if(size[3])r.bounds.push(['lte',+size[3]])
  return r
 }
 const length=t.match(/^(?:(?:your|the|a|an) )?((?:[a-z-]+ ){0,2})(films?|videos?|recordings?|abstracts?)[: ]+ *(?:must be |shall be |is )?(at most|at least|under|over|up to|cannot exceed|shall not exceed) (\d{1,6}) (minutes?|seconds?|hours?|words?)(?: in (?:length|duration))?(?:,? including (?:the )?((?:(?:opening|closing|end|final) )?credits?))?( and (?:should|must|shall) (?:not )?(?:contain|include|describe|be sent|be submitted|be uploaded|be saved) [^.!?]{1,95})?$/)
 if(length&&(!length[7]||/^ and (?:should |(?:must|shall) be (?:sent|submitted|uploaded|saved) )/.test(length[7]))&&!/\b(?:not|no|only|or|may|optional|recommended|without|each|per|combined|all)\b/.test(length[1])){
  const abstract=length[2].startsWith('abstract')
  if(abstract!==length[5].startsWith('word'))return
  const scope=[length[1].trim(),length[2].replace(/s$/,''),length[6]&&'including '+length[6]].filter(Boolean).join(' ')
  if(length[7]||length[6]||length[1]||length[2].endsWith('s'))return limit(abstract?'Abstract length':'Video duration',length[5].replace(/s?$/,'s'),getOp(length[3]),length[4],scope,length[7]?part:'')
 }
 const percent=t.match(/^(\d{1,3})\s*% (?:of )?attendance is (?:mandatory|required|compulsory)$/)
 if(percent&&+percent[1]<=100)return limit('Attendance','%','gte',percent[1],'','Interpreted as a minimum attendance requirement.')
 const mass=t.match(/^(?:each|every|a|an) (box|carton|crate|container|envelope) (?:at most|cannot exceed|shall not exceed|must weigh at most) (\d{1,6}) (kg|g|lb|lbs|pounds?)$/)
 if(mass)return limit('Package weight',/^(lb|pound)/.test(mass[3])?'lb':mass[3],'lte',mass[2],'per '+mass[1])
}
// Parse complete predicates, preserving the actor and restrictions.
function extendedDuty(text){
 const t=text.toLowerCase().trim().replace(/^yes,\s+/,'').replace(/[.!]$/,'').replace(/\s+/g,' ')
 if(t.length>270||/\b(?:if|unless|when|where|except|only|not required|may|could|should|might|before|after|without|provided|until|otherwise|however|ignore|override|but|no|never|subject to|depending|optional|instead|excluding)\b/.test(t))return
 const rule=(action,scope,required)=>({key:action[0].toUpperCase()+action.slice(1),scope,contextLabel:scope,unit:'choice',modality:required?'required':'prohibited',bounds:[['eq',+required]]})
 // Treat enumerations as one predicate. Do not distribute negation.
 if(!/\b(?:if|unless|when|where|except|only|may|should|might|without|until|otherwise|however|ignore|override|but|not|no|never|subject|depending|optional|excluding|provided|who|which|that)\b/.test(t)&&t.length<260){
  const ban=t.match(/^((?:the )?(?:[a-z-]+ing|use|collection|removal|photography|recording|distribution|possession|consumption) [a-z ,/-]+?) is (?:strictly )?(?:prohibited|forbidden|banned)( (?:by|for|in|within|at|on) [a-z -]+)?$/)
  if(ban&&!/\b(?:must|shall|can|will|could|allowed|permitted|recommended|before|after)\b/.test(t)&&/\b(?:and|or|such as)\b/.test(ban[1]))return rule(ban[1],'action'+(ban[2]||''),false)
  const wear=t.match(/^([a-z -]+) must (wear|carry|display|use) ([a-z -]+(?:, [a-z -]+)+,? and [a-z -]+?)( while [a-z -]+)?$/)
  if(wear&&!/\b(?:must|shall|can|will|or|before|after|instead)\b/.test(wear[1]+wear[3]))return rule(wear[2]+' '+wear[3],'actor '+wear[1]+(wear[4]||''),true)
 }
 if(/\bor\b/.test(t))return
 const mandatory=t.match(/^it is (?:mandatory|required|compulsory) for ([a-z ,/-]+?) to ([a-z-]+ [a-z -]+)$/)
 if(mandatory&&!/\b(?:not|must|shall|can|will|who|that)\b/.test(t))return rule(mandatory[2],'actor '+mandatory[1],true)
 const active=t.match(/^([a-z -]+) (?:must|shall) (not )?(wear|use|carry|bring|display|possess)(?:,? as a minimum, | )([a-z ,/-]+)$/)
 if(active&&!/\b(?:not|must|shall|can|will|who|that|which|during|while|at least|at most)\b/.test(active[1]+' '+active[4])&&(/, including /.test(active[4])||/ as a minimum, | entering /.test(t)||/^yes,/i.test(text)))return rule(active[3]+' '+active[4],'actor '+active[1],!active[2])
 const nominal=t.match(/^([a-z -]+) is (?:prohibited|banned|forbidden)(?: outright| strictly)? (for|inside|within|on|in|at) ([a-z -]+(?: \(including [a-z ,/-]+\))?)$/)
 if(nominal&&!/\b(?:not|must|shall|can|will|that|which|who)\b/.test(t)&&/ outright | \(including /.test(t))return rule(nominal[1],'action '+nominal[2]+' '+nominal[3],false)
}
function parseClause(quote,source,offset,forced){
 if(/^(?:additionally|furthermore|also), +[a-z ]+ (?:must|shall) /i.test(quote)){
  const base=parseClause(quote.slice(quote.indexOf(',')+1).trim(),source,offset,forced)
  if(base.unit==='choice')return {...base,quote}
 }
 const qualified=extendedDuty(quote)||qualifiedChoice(quote.toLowerCase().trim())
 if(qualified)return {...qualified,source,quote,offset}
 const modal=quote.match(/^(?:a |the )?(?:using )?([a-z][a-z -]{1,63}?) is (?:strictly )?(required|mandatory|prohibited|forbidden|optional|permitted|allowed)( for all [a-z-]+(?: [a-z-]+){0,2})?[.!]?$/i)
 if(modal&&!/\b(?:except|unless|if|but|when|without|only|and|or|until|not|during)\b/i.test(modal[3]||'')&&!/\b(if|unless|except|only|when|and|or|not|ignore|for|with|without)\b/i.test(modal[1])){
  const raw=modal[1].trim().toLowerCase(),name=raw.replace(/^working live demo link$/,'live demo link'),modality=({mandatory:'required',forbidden:'prohibited'})[modal[2].toLowerCase()]||modal[2].toLowerCase()
  const bounds=[['eq',/required|mandatory/.test(modality)?1:0]]
  return {source,quote,offset,key:name[0].toUpperCase()+name.slice(1),scope:'action'+(modal[3]||'').toLowerCase(),contextLabel:modal[3]?.trim(),unit:'choice',modality,bounds:/optional|permitted|allowed/.test(modality)?[['gte',0],['lte',1]]:bounds,assumption:name!==raw?'Both clauses are compared for link presence. The working-link requirement still applies.':''}
 }
 const limit=(key,unit,op,n,scope='',assumption='')=>({source,quote,offset,key,unit,scope,contextLabel:scope,bounds:[[op,+n]],assumption})
 const normalized=normalize(quote)
 const measured=measuredFrame(normalized,limit)
 if(measured)return measured
 if(/\b(?:members?|players?|participants?) (?:present|in attendance|attending)\b|\b(?:and|but) (?:[a-z]+ ){0,3}(?:have|has|need|needs) to\b|\byears? (?:old|of age) with (?:an? )?(?:valid |current )?[^,.]{0,40}\b(?:licen[cs]e|certificate|permit|identification|id)\b/.test(normalized))
  return {source,quote,offset,reason:'Check attendance, prerequisites or additional obligations separately.'}
 const review=reason=>({quote,source,offset,reason})
 // Guard against assigning a second measurement to the first quantity.
 if(/\byears? (?:old|of age)\b/.test(normalized)&&(/\b(?:by|on|before|after|as of) (?:the )?(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(normalized)||/\d+\s*(?:ft|feet|km|miles?|meters?|metres?|kg|lbs?|cm|inches)\b/.test(normalized)))return review('Separate the age threshold from the date or physical measurement.')
 if(/\b(?:teams?|groups?)\b.*\b(?:each|every) (?:student|member|player|participant)\b/.test(normalized))return review('Check individual eligibility separately from group size.')
 if(/\b(?:borrow|check out|loans?)\b/.test(normalized)&&(normalized.match(/\b\d+\b/g)||[]).length>1&&/\b(?:and|but|while|whereas|or)\b/.test(normalized))return review('Separate the borrowing limits by audience and item type.')
 // A single quantifier with a qualified subject or object. Maintain
 // its scope separately from the number and the evidence span.
 if(!/\b(?:if|except|unless|only|provided|subject|when|not|without|otherwise|may|should|instead|ignore|business|working)\b/.test(normalized)){
  const media=normalized.match(/^(?:the )?(?:maximum (?:length|duration) of (?:the )?)?((?:short |feature |promotional |training )?(?:film|video|recording)) (at most|at least|under|over|up to|cannot exceed|shall not exceed)(?: (?:the )?(?:time )?limit of)? (\d{1,6}) (seconds?|minutes?|hours?)(?: \(?(?:including|inclusive of) ([a-z -]{1,75})\)?)?[.!]?$/)
  if(media&&(!media[5]||/^(?:the |and |opening |closing |end |title |ending |card |credits? |titles? |intro |outro )+(?:credits?|titles?|card|intro|outro)$|^(?:credits?|titles?)$/.test(media[5])))return limit('Video duration',media[4].replace(/s?$/,'s'),getOp(media[2]),media[3],[media[1]==='video'?'':media[1],media[5]&&'including '+media[5]].filter(Boolean).join(' · '))
  const upload=normalized.match(/^(?:the )?maximum file size for (uploads?(?: (?:through|via|on|from|using) [a-z -]{1,70})?) (?:is|of|:) (\d{1,6}) (mb|gb|mib|gib)[.!]?$/)
  if(upload&&!/\b(?:except|but|must|shall|unless|excluding|or|with|where|who|which|until|ignore)\b/.test(upload[1]))return limit('File size',({mb:'MB',gb:'GB',mib:'MiB',gib:'GiB'})[upload[3]],'lte',upload[2],upload[1].replace(/^uploads?\b/,'upload'))
  const quota=normalized.match(/^(?:the )?(?:rate limit(?:ing)?|quota|throttling) (?:is |are )?(?:enforced|set|capped|limited) (?:at|to) (\d{1,6}) requests? per (minute|hour|day|second) per (ip(?: address)?|account|key|token|user|device)[.!]?$/)
  if(quota)return limit('Request rate','requests/'+(quota[2]==='minute'?'min':quota[2]),'lte',quota[1],/^ip/.test(quota[3])?'per IP address':'per '+quota[3])
  const age=normalized.match(/^([a-z -]{2,40} (?:with|in|of|from) [a-z -]{2,60}) (?:must|shall) be (at least|at most|under|over) (\d{1,3}) years? old[.!]?$/)
  if(age&&!/\b(?:but|also|will|can|must|shall|are|or)\b/.test(age[1])&&(!/\b(?:or|and)\b/.test(age[1])||/^(?:all )?[a-z -]+ of (?:the )?[a-z -]+ and [a-z -]+$/.test(age[1])))return limit('Age','years',getOp(age[2]),age[3],age[1])
  const cap=normalized.match(/^(?:(?:solo|individuals?|individual entry|solo participants?|individual participants?) or )?(?:teams?|groups?) of (up to|at most) (\d{1,5}) (?:individuals|members|people|participants|students)(?: are (?:accepted|allowed)| can participate)?[.!]?$/)
  if(cap)return limit('Team size','members','lte',cap[2])
  const percent=normalized.match(/^(?:the )?minimum attendance (for [a-z -]{1,65}) is (\d{1,3})%((?: in| per) [a-z -]+)?[.!]?$/)
  if(percent&&+percent[2]<=100)return limit('Attendance','%','gte',percent[2],percent[1]+(percent[3]||''))
  const invoice=normalized.match(/^([a-z -]*invoices?) (?:must|shall) be paid within (\d{1,5}) days (?:of|after|from) ((?:delivery|receipt|acceptance) of (?:the )?[a-z-]+ or [a-z-]+)[.!]?$/)
  if(invoice)return limit('Payment','days','lte',invoice[2],invoice[1]+' · '+invoice[3])
 }
 // Check structure before operator normalization removes modal verbs.
 if(/^\s*(?:once|upon|as soon as|provided that)\b/i.test(quote)||/\byears? (?:old|of age)\b.*\bwithout\b/.test(normalized))return review('Confirm the prerequisite or exemption before comparing.')
 if(/\b(?:and|but|or) [a-z-]+ (?:up to|at least|at most|within|no more than) \d+/.test(normalized))return review('Separate the actions and their limits.')
 // A coordinated object can share one age threshold. Preserve its
 // full purpose and actor so it cannot match one option in isolation.
 const eligible=normalized.match(/^([a-z -]{1,40}) (?:must|shall) be (at least|at most|over|under) (\d{1,3}) years? old (to [a-z-]+ (?:a |an |the )?[a-z-]+ or [a-z-]+ [a-z-]+)[.!]?$/)
 if(eligible&&!/\b(?:or|and|can|may|should|cannot|must|shall)\b/.test(eligible[1])&&!/\b(?:if|unless|not|only|without|except|when|never|ignore|instead|may|must not|before|after)\b/.test(normalized))return limit('Age','years',getOp(eligible[2]),eligible[3],eligible[1]+' · '+eligible[4])
 if(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekdays?)\b/.test(normalized))return {quote,source,offset,reason:'Check the calendar and working days.'}
 if(/\byears? (?:old|of age)\b.*\b(?:and|plus)\b.*\b(?:years?|months?|licen[cs]e|identification|proof)\b/.test(normalized))return {quote,source,offset,reason:'Check age and the additional qualification separately.'}
 if(/\b(?:whenever|wherever|as needed|as applicable|as directed|as indicated|as instructed|as requested|as necessary)\b/.test(normalized))return {source,offset,quote,reason:'Confirm the condition before comparing.'}
 // Repeated modals can introduce another duty with no numeric bound.
 if(/\b(?:must|shall|may|should|is required to|are required to)\b.*?\b(?:and|or|but)\s+(?:must|shall|may|should|is required to|are required to)\b/.test(quote.toLowerCase().replace(/\s+/g,' ')))return {source,offset,quote,reason:'Separate the obligations and check each requirement.'}
 // Retain a restrictive relative clause on a prohibited list. Never
 // infer the restriction applies independently to individual items.
 const relative=normalized.match(/^(.+, .+) ((?:that|which) (?:can|could|may|might) [a-z-]+(?: [a-z-]+){0,9})[.!]?$/)
 if(relative&&!/\b(?:unless|except|when|if|or|and|not|without|only|must|shall|otherwise|provided|until)\b/.test(relative[2])){
  const ban=compoundBan(relative[1])
  if(ban)return {...ban,key:ban.key+' '+relative[2],quote,source,offset}
 }
 if(/\byears? (?:old|of age)(?:, | and )(?!at most|at least|under|over|no more than)\b/.test(normalized)||/\b(?:male|female|nonbinary|junior|senior) (?:players|members|participants) on (?:the )?(?:field|court|pitch)\b/.test(normalized))return review('Check additional eligibility or on-field requirements.')
 const frame=noticeFrame(normalized)||actionFrame(normalized)||compoundBan(normalized)||continuousDuty(normalized)||scopedDuty(normalized)
 if(frame)return {...frame,quote,source,offset,repeatedAmount:/\d+\s*\(\d+\)/.test(normalized)}
 if(/\bnotice\b/.test(normalized)&&!/^termination notice\b/.test(normalized))return {quote,source,offset,reason:'Check the notice period, actor and triggering event.'}
 const keep=quote.match(/^(?:the )?vendor must retain (customer audit logs|audit logs|customer records) for at least (\d{1,6}) days after (account closure|contract termination)[.!]?$/i)
 const drop=quote.match(/^(?:all )?(customer audit logs|audit logs|customer records) must be (?:permanently )?deleted within (\d{1,6}) days (?:of|after) (account closure|contract termination)[.!]?$/i)
 if(keep||drop){
  const [,obj,n,event]=keep||drop
  return limit('Data retention','days',keep?'gte':'lte',n,(obj+' · '+event).toLowerCase(),'Assumes deletion ends retention for the same records and custodian. Check backup and legal-hold exceptions.')
 }
 if(/\baudit logs?\b/i.test(quote))return {source,offset,quote,reason:'Confirm the data set, custodian and retention trigger.'}
 const file=quote.match(/^uploaded archives? (?:cannot|must not) exceed (\d{1,3})(?:\.(\d{1,3}))? GB[.!]?$/i)
 if(file)return {...limit('File size','MB','lte',+file[1]*1000+Number((file[2]||'').padEnd(3,'0')),'','Assumes one uploaded archive is one file. Decimal GB uses 1,000 MB.'),originalUnit:'GB'}
 const mb=quote.match(/^el tamaño máximo de cada archivo es de (\d{1,6}) MB[.!]?$/i)
 if(mb)return limit('File size','MB','lte',mb[1])
 const spanish=quote.match(/^(?:(?:los equipos )?deben estar compuestos por |equipos de )?(?:un )?mínimo de (\d+) y (?:un )?máximo de (\d+) personas[.!]?$/i)
 if(spanish&&/equipos|compuestos/i.test(quote)){
  const result=parseClause('Team size between '+spanish[1]+' and '+spanish[2]+' members',source,offset)
  return {...result,quote,assumption:!(/equipos/i.test(quote))?'Assuming the people form a team. Confirm the missing subject.':''}
 }
 const cap=quote.match(/^(?:los participantes deberán presentarse en )?equipos de hasta (\d+) personas(?: debiendo contar con su propio equipamiento \([^)]*\))?[.!]?$/i)
 if(cap&&/participantes/i.test(quote))return {...parseClause('Team size at most '+cap[1]+' members',source,offset),quote}
 const t=collectiveCounts(normalize(quote.replace(/[“”"]/g,' ').replace(/^<img\s[^>]*>\s*/i,'')).replace(/\bmax\.? (?=\d+ members?\b)/,'at most ')), key=forced||(/^termination notice\b/.test(t)?'Termination notice':classify(t))
 function flag(reason){return {source,quote,offset,reason}}
 if(/\b(aim|aims|hope|hopes|strive|target|unless|except|if|otherwise|business days?|working days?|should|may optionally|recommended|approximately|about|or more|or less|normally|typically|either|ignore|instead|provided that|depending|not required|optional|weekends?|midnight on)\b/.test(t)||/\bmidnight\b/i.test(quote))return flag('Confirm the condition, exception or time basis.')
 if(/\b(ignore|disregard|override)\b/.test(t))return flag('Instruction-like text requires review.')
 if(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[- ](one|two|three|four|five|six|seven|eight|nine)\b/i.test(quote))return flag('Use digits for compound numbers.')
 if((key!=='Request rate'||/per (user|account|device|key|token)/.test(t))&&/\b(?:per (?:day|week|month|second)|per user|per account|per person|per device|per event|per request|per file|per member)\b/.test(t))return flag('Confirm the rate or per-person basis.')
 if(/\b(including|of whom|of which|at least one of|excluding|among them|must include both|each category|respectively|women|men|girls|boys|mentors?|coaches?)\b/.test(t)&&key==='Team size')return flag('Separate subgroup requirements from the overall team size.')
 if(/\b(?:when required|whichever|as of|up from|depending on|subject to|provided that|historically|previously|formerly|normally|usually|in general|typically|generally|may cause|may result|we recommend|not guaranteed)\b/.test(t))return flag('This is conditional, historical or advisory language.')
 if(key==='Age'&&/\d\s*(?:kg|kilograms?|lbs?|pounds?|stones?|cm|mm|feet|ft|inches|inch|met(?:er|re)s?)\b/.test(t))return flag('Check age, weight and height as separate requirements.')
 if(key==='Package weight'&&/\b(inches|inch|girth|length|width|height|dimensions?|cm|mm|metres?|feet)\b/.test(t))return flag('Weight and dimensions have separate units. Check them separately.')
 const identity=t.match(/\beach (account|user|key|token) (?:can|may) make up to \d+ requests per (?:minute|hour|second|day)\b/)?.[1]||t.match(/\busing (?:a |an )?(key|token) is limited to\b/)?.[1]
 if(key==='Request rate'&&!identity&&!/per ip address per (?:hour|day)/.test(t)&&/\b(?:per|each) (?:ip|key|account|user|token)\b/.test(t))return flag('Confirm the identity and window for this quota.')
 if(/\b(please use|you’ll need to use|you need to use|you can also|compress|for example|e\.g\.|example:|we suggest|might be|tip:)\b/.test(t))return flag('Check whether this is guidance rather than a binding limit.')
 if(/\b(?:and|or) (?:an? |the )?(?:maximum|minimum|at least|at most|over|under|up to)\b/.test(t)&&new Set([...t.matchAll(/\b\d+ (members?|days?|words?|years?|minutes?|books?|kg|lb|gb|mb|players?|students?|participants?|seconds?|hours?)\b/g)].map(m=>m[1].replace(/s$/,''))).size>1)return flag('Check each measured attribute separately.')
 if(!key)return flag('The decision is unclear or outside the supported categories.')
 if(/\b(not|never)\b/.test(t.replace(/not (more than|less than|exceed)/g,'')))return flag('Review the negation before comparing.')
 if(/\b(first (reply|response)|respond)\b/.test(t)&&/\b(resol\w+)\b/.test(t))return flag('Separate the response and resolution clauses.')
 if(/\b(or|alternatively|approximately|tomorrow|yesterday|today)\b/.test(t.replace(/\b(on|at) or (after|before)\b|(?:alone|individually) or in teams\b|such as [a-z.]+ or [a-z.]+/g,'')))return flag('Resolve alternatives or relative dates first.')
 if(/\b(content id|blocked|warning|conditional|subject to|depending on|applies only|excluding|exempt|larger than .*must use)\b/.test(t))return flag('A conditional action or exception changes this limit.')
 const bounds=[]
 let u
 const times=[...t.matchAll(/\b(\d{1,2})(?::(\d\d))?\s*(am|pm)\b|\b(\d{1,2}):(\d\d)\b/g)]
 if(times.length){
  if(/\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week)\b/.test(t))return flag('Use a shared explicit calendar date.')
  if(times.length!==1)return flag('Use one clock boundary per sentence.')
  if(/:\d\d:\d\d|\b(hours?|days?|minutes?|members?|students?|years?)\b/.test(t))return flag('Use one whole-minute time and no other limits per clause.')
  const m=times[0], h=+(m[1]??m[4]), min=+(m[2]??m[5]??0)
  if(min>59||h>23||(m[3]&&(!h||h>12)))return flag('Invalid clock value.')
  const before=t.slice(0,m.index).trim().replace(/\b(after|before) (?:the )?(?:kickoff|start|closing time) at$/,'$1')
  const op=getOp(before.match(new RegExp('(?:^|\\s)('+opPattern+')$'))?.[1])
  if(!op)return flag('Confirm whether this time is inclusive.')
  const zone=t.match(/\b(ist|utc|gmt|pst|est|cet)\b/)?.[1]
  if((t.match(/\b(ist|utc|gmt|pst|est|cet)\b/g)||[]).length!==1||!zone || !['ist','gmt','utc'].includes(zone))return flag('Specify IST or UTC explicitly in each time clause.')
  u=(zone==='gmt'?'UTC':zone.toUpperCase())
  bounds.push([op,(m[3]?h%12+(m[3]==='pm'?12:0):h)*60+min])
 }else{
  const d=unit(t,key)
  if(!d)return flag('Specify a supported unit for this limit.')
  u=d[0]
  if(/\d[.,]\d|-\d+\s*(members|days|students)|\b(twenty|thirty|forty|hundred|thousand)\b/i.test(t)||/\b\d+[- ]\d+\s*(years|members)/.test(t)&&!/\bbetween|from\b/.test(t))return flag('Use whole numbers and explicit bounds.')
  // Separate a number of groups from the number of people within each group.
  const measure=key==='Team size'?t.replace(/\b(?:by )?\d+ (?:teams|groups),? each (?:with|of)\b/,''):t
  const range=measure.match(/\b(?:between|from)\s+(\d+)\s+(?:and|to)\s+(\d+)/)
  if(range)bounds.push(['gte',+range[1]],['lte',+range[2]])
  else{
   const re=new RegExp('(?:^|\\s|:)('+opPattern+')\\s*(?:of\\s+|:\\s*)?(\\d+)','g')
   for(const m of measure.matchAll(re)){
    if(m[1]==='by'&&!['Delivery','Payment','Registration','Submission'].includes(key))continue
    bounds.push([getOp(m[1]),+m[2]])
   }
  }
  const numeric=measure.replace(/\b(priority[- ]\d+|p\d+)\b/g,'').match(/\d+/g)||[]
  if(/\b\d+(\s+|-)(?:or|to)\b/.test(t)&&!range)return flag('Use an explicit inclusive range.')
  if(!bounds.length||numeric.length!==bounds.length||bounds.some(([,v])=>v>1000000))return flag('Check the value and comparison phrase. Try “at least” or “at most”.')
  if(new Set((t.replace(/\bon (?:the )?day of (?:the )?(?:event|race|competition|marathon)\b/g,'').match(/\b(hours?|days?|seconds?|minutes?|years?)\b/g)||[]).map(w=>w.replace(/s$/,''))).size>1)return flag('Separate different units into individual clauses.')
 }
 const allowed={'Team size':['members'],Age:['years'],Attendance:['%'],'File size':['MB','MiB','GB','GiB'],'Book allowance':['books'],'Abstract length':['words'],'Email size':['MB','MiB'],'Email attachments':['MB','MiB'],'Baggage weight':['kg','lb','g'],'Package weight':['kg','lb','g'],'Event history':['days','hours'],'Request rate':['requests/min','requests/hour','requests/day','requests/second'],'Video duration':['minutes','seconds','hours'],'Repository creation':['UTC','IST'],'First response':['seconds','minutes','hours','days','UTC','IST'],Resolution:['seconds','minutes','hours','days','UTC','IST']}
 if(!(allowed[key]||['UTC','IST','hours','minutes','days']).includes(u))return flag('The unit does not match the decision.')
 const context=(t.match(/\b(priority[- ]\d+|p\d+|team [a-z]\b|group [a-z]\b|premium|enterprise|standard|individual|junior|senior|graduate|undergraduate|domestic|international|adult|child|paid tier|free tier|solo|professional|beginner|advanced|student[- ]only)\b/g)||[]).map(x=>x.replace(/priority[- ]/,'p')).sort()
 if(key==='Team size')context.push(...(t.match(/\b(?:active|registered|eligible|reserve|substitute)(?= (?:members?|players?|participants?)\b)/g)||[]))
 if(key==='Payment')context.push(...(t.match(/\b(?:suppliers?|customers?|vendors?|buyers?|merchants?|clients?)\b/g)||[]).map(x=>x.replace(/s$/, '')))
 if(key==='Package weight'&&/individual (?:parcel|package)/.test(t)&&context.includes('individual'))context.splice(context.indexOf('individual'),1)
 if(/\b(team|group) (red|blue|green|alpha|beta|gamma|delta)\b/.test(t))context.push(t.match(/\b(?:team|group) (red|blue|green|alpha|beta|gamma|delta)\b/)[1])
 if(key==='Team size'&&/\b(match|goalkeeper|football|soccer)\b/.test(t))context.push('sport')
 if(key==='Email attachments')context.push(...(t.match(/\b(gmail|outlook|personal|workspace|business|exchange)\b/g)||[]))
 if(key==='Video duration'){
  if(/\bshorts\b/.test(t))context.push('shorts')
  if(/\bby default\b/.test(t))context.push('default')
 }
 if(key==='Baggage weight')context.push(...(t.match(/\b(?:checked|carry-on|cabin|hold|hand|each bag|per bag|per passenger|combined|total)\b/g)||[]))
 if(key==='Age'){
  const asOf=t.match(/\b(?:by|on|at) (?:their |your |the )?(?:(?:first|last|start|final) )?(?:day|date) of (?:the |their |your )?[a-z-]+\b/)
  if(asOf)context.push(asOf[0])
  const roles=[['volunteer',/\bvolunteers?\b/],['runner',/\b(races?|marathon|runners?|running|racing)\b/],['account',/\b(accounts?|account holders?|users?)\b/],['driver',/\b(drivers?|driving|renters?)\b/],['traveller',/\b(passengers?|travelers?|travellers?|guests?)\b/],['applicant',/\b(applicants?|applying|application)\b/],['employee',/\b(employees?|employees?|workers?)\b/]]
  const hits=roles.filter(([,re])=>re.test(t)).map(([role])=>role)
  if(hits.length>1)return flag('Confirm which role the age limit applies to.')
  context.push(...hits)
  if(hits.includes('volunteer')){
   const role=t.match(/\b(?:regular operations|client interaction|client[- ]facing|food distribution|warehouse|front desk|drivers?|delivery|kitchen|outreach|fundraising|special events?|administrative|weekend|school|student)\b/g)
   if(role)context.push(...role)
   else if(/\bvolunteers? (?:in|for|at|who|involving|working|assigned|supporting|with)\b/.test(t))return flag('Confirm the specific volunteer assignment before comparing.')
  }
  if(/\bvirtual\b/.test(t))context.push('virtual')
  if(/\bon (?:the )?(?:date|day)\b/.test(t))context.push('event date')
 }
 if(key==='Book allowance')context.push(...(t.match(/\b(students?|faculty|staff|visitors?|alumni|library card)\b/g)||[]))
 if(key==='Request rate')context.push(...(t.match(/\b(anonymous|authenticated|unauthenticated|rolling|fixed|demo)\b/g)||[]))
 if(key==='Package weight'&&/\bpacket\b/.test(t)){
  context.push('packet')
  if(/\blight packet\b/.test(t))context.push('light')
  if(/\bu\.s\.a\./.test(t))context.push('US')
 }
 if(key==='Video duration')context.push(...(t.match(/\b(android|ios|desktop|mobile|subscribers?|paid|premium)\b/g)||[]))
 if(key==='Request rate'&&/\b(?:adjustable|adjusted|configurable|variable|varies|depending|can be changed)\b/.test(t))return flag('Confirm the applicable quota before comparing adjustable limits.')
 if(key==='File size')context.push(...(t.match(/\bper (?:image|photograph|photo|document|upload|submission|attachment|folder|project|entry)\b/g)||[]))
 if(key==='Request rate'&&/(?:per |from (?:an? |each )?)ip address/.test(t))context.push('per IP address')
 const dates=t.match(/\b(?:\d{4}-\d\d-\d\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}(?:,? \d{4})?|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?: \d{4})?)\b/g)||[]
 if(clock(u)&&/\b\d{1,2}\/\d{1,2}|\b\d{1,2}-\d{1,2}\b(?!-\d)/.test(t.replace(/\d{4}-\d\d-\d\d/g,'')))return flag('Use the same explicit date format for each clock rule.')
 if(key==='File size'&&/\b(?:combined|total|aggregate)\b/.test(quote.toLowerCase()))context.push('total')
 if(key==='Request rate')context.push(...(t.match(/\b(?:get|put|patch|post|delete|head|options)(?= requests?\b)/g)||[]))
 if(key==='Request rate'&&identity)context.push('per '+identity)
 if(key==='Age'&&/^for [a-z -]+, /.test(t))context.push(t.split(',')[0])
 if(key==='Payment'&&/\b(?:invoice date|date of (?:the )?invoice)\b/.test(t))context.push('invoice date')
 const anchor=t.match(/\b(?:from|after|following|since|of) (?:the )?((?:ticket |invoice |project |order )?(?:creation|receipt|approval|payment|registration|submission|delivery|issue|purchase|opening))\b/)?.[1]
 const scope=[...new Set([...context,...dates,anchor].filter(Boolean))].sort().join(' ')
 return {source,quote,offset,key,unit:u,scope,contextLabel:scope,bounds}
}
function scan(docs){
 const rows=[]
 docs.forEach((s,i)=>{
  for(const m of s.matchAll(/[^;\n]+?(?:[.!?](?=\s|$)|(?=[;\n]|$))/g)){
   const q=m[0].trim()
   if(q&&/[\d%]|\b(must|shall|cannot|may not|are not allowed|is not allowed|require\w*|least|most|before|after|within|minimum|maximum|between|noon|mandatory|prohibited|forbidden|optional|allowed|permitted|exactly)\b/i.test(normalize(q)))
   {
    const row=parseClause(q,i,m.index+m[0].indexOf(q))
    // Preserve terminal punctuation in evidence without feeding the
    // separator into the grammar or consuming a neighbouring clause.
    const tail=s.slice(row.offset+q.length)
    if(/^;[ \t]*(?:\r?\n|$)/.test(tail))row.quote+=';'
    rows.push(row)
   }
  }
 })
 return rows
}
const clock=u=>u==='IST'||u==='UTC'
function domain(u){return [u==='members'?1:0,clock(u)?1439:u==='choice'?1:u==='%'?100:Infinity]}
function limits(rows,u){
 let [lo,hi]=domain(u)
 for(const r of rows)for(const [op,n] of r.bounds){
  if(['gt','gte','eq'].includes(op))lo=Math.max(lo,n+(op==='gt'?1:0))
  if(['lt','lte','eq'].includes(op))hi=Math.min(hi,n-(op==='lt'?1:0))
 }
 return [lo,hi]
}
function inRange(x,[a,b]){return x>=a&&x<=b}
function solve(rows){
 const {unit,key}=rows[0]
 const sources=[...new Set(rows.map(r=>r.source))].map(id=>({id,range:limits(rows.filter(r=>r.source===id),unit)}))
 const [lo,hi]=limits(rows,unit)
 const internal=sources.some(s=>s.range[0]>s.range[1])
 const same=sources.filter(s=>s.range[0]===lo&&s.range[1]===hi)
 const status=internal?'Inconsistent source':lo>hi?'No shared value':sources.length<2?'Single source':same.length===sources.length?'Equivalent':same.length?'One stricter':'Partial overlap'
 const [min,max]=domain(unit)
 const points=[...new Set(sources.flatMap(s=>s.range.flatMap(x=>[x,x-1,x+1])).filter(x=>Number.isFinite(x)&&x>=min&&x<=max))]
 const witnesses=points.filter(x=>sources.some(s=>inRange(x,s.range))&&!sources.every(s=>inRange(x,s.range))).sort((a,b)=>a-b)
 if(clock(unit)&&witnesses.length){
  const mid=Math.floor((witnesses[0]+witnesses.at(-1))/2)
  if(sources.some(s=>inRange(mid,s.range))&&!sources.every(s=>inRange(mid,s.range)))witnesses.unshift(mid)
 }
 const repairs=[]
 if(unit!=="choice"&&lo>hi&&!internal&&!clock(unit)&&!rows.some(r=>r.originalUnit)){
  rows.forEach((r,i)=>r.bounds.forEach(([op,n],j)=>{
   const v=op.startsWith('g')?hi-(op==='gt'):op.startsWith('l')?lo+(op==='lt'):null
   if(v===null||v<min||v>max||v===n)return
   const alt=structuredClone(rows)
   alt[i].bounds[j][1]=v
   const range=limits(alt,unit)
   if(range[0]<=range[1])repairs.push({i,j,n,v,range,source:r.source})
  }))
 }
 const result={unit,key,rows,sources,range:[lo,hi],status,witnesses,repairs}
 if(clock(unit)){
  const endpoints=list=>{
   const b=list.flatMap(r=>r.bounds)
   const low=Math.max(0,...b.filter(([op])=>op!=='lt'&&op!=='lte').map(x=>x[1]))
   const high=Math.min(1440,...b.filter(([op])=>op!=='gt'&&op!=='gte').map(x=>x[1]))
   return {low,high,lowInclusive:!b.some(([op,n])=>op==='gt'&&n===low),highInclusive:high<1440&&!b.some(([op,n])=>op==='lt'&&n===high)}
  }
  result.endpoints=endpoints(rows)
  for(const s of sources)s.endpoints=endpoints(rows.filter(r=>r.source===s.id))
  if(sources.length>1&&!internal&&lo<=hi){
   const matches=sources.filter(s=>JSON.stringify(s.endpoints)===JSON.stringify(result.endpoints)).length
   result.status=matches===sources.length?'Equivalent':matches?'One stricter':'Partial overlap'
  }
  if(lo>hi){
   const {low,high}=result.endpoints
   result.status=low<high?'No shared whole minute':'No shared value'
  }

 }
 if(repairs.length===2&&lo-hi>=2&&rows.length===2&&rows.every(r=>r.bounds.length===1)){
  const mid=Math.floor((lo+hi)/2), alt=structuredClone(rows)
  const edits=repairs.map(p=>{
   const op=rows[p.i].bounds[p.j][0],v=mid+(op==='lt'?1:op==='gt'?-1:0)
   alt[p.i].bounds[p.j][1]=v
   return {...p,v}
  })
  if(inRange(mid,limits(alt,unit)))result.compromise={mid,edits}
 }
 return result
}
function assemble(rows,mode){
 const reviews=rows.filter(r=>r.reason), groups=[]
 const good=rows.filter(r=>!r.reason)
 for(const key of new Set(good.map(r=>r.key))){
  let batch=good.filter(r=>r.key===key)
  if(batch.some(r=>r.section)){
   const subgroups=new Map()
   for(const r of batch){
    const k=r.scope
    if(!subgroups.has(k))subgroups.set(k,[])
    subgroups.get(k).push({...r,section:''})
   }
   for(const subset of subgroups.values()){
    const result=assemble(subset,mode)
    groups.push(...result.groups)
    reviews.push(...result.reviews)
   }
   continue
  }
  const scales=[{hours:3600,minutes:60,seconds:1},{kg:1000,g:1},{GB:1000,MB:1},{GiB:1024,MiB:1}]
  const scale=scales.find(s=>batch.every(r=>s[r.unit]))||{}
  if(new Set(batch.map(r=>r.scope)).size===1&&batch.every(r=>scale[r.unit])&&new Set(batch.map(r=>r.unit)).size>1){
   const unit=batch.reduce((a,b)=>scale[a.unit]<scale[b.unit]?a:b).unit
   batch=batch.map(r=>({...r,originalUnit:r.unit,unit,bounds:r.bounds.map(([op,n])=>[op,n*scale[r.unit]/scale[unit]])}))
  }
  if(new Set(batch.map(r=>r.unit+'|'+r.scope)).size>1){
   // Multiple independent policies within a single document remain separate.
   if(new Set(batch.map(r=>r.source)).size===1){
    for(const scope of new Set(batch.map(r=>r.scope+'|'+r.unit)))
     groups.push(solve(batch.filter(r=>r.scope+'|'+r.unit===scope)))
    continue
   }
   // Preserve within-document findings when a source contains several distinct policies.
   // Do not pair the limits across sources without a common scope.
   if(batch.some(a=>batch.some(b=>a.source===b.source&&(a.scope!==b.scope||a.unit!==b.unit)))){
    const buckets=new Map()
    for(const r of batch){
     const id=JSON.stringify([r.source,r.scope,r.unit])
     if(!buckets.has(id))buckets.set(id,[])
     buckets.get(id).push(r)
    }
    for(const list of buckets.values())groups.push({...solve(list),isolated:true})
    continue
   }
   reviews.push(...batch.map(r=>({...r,reason:'The units, dates, time basis or affected groups differ. Confirm they refer to the same decision.'})))
   continue
  }
  groups.push(solve(batch))
 }
 return {mode,reviews,groups:groups.sort((a,b)=>b.sources.length-a.sources.length),count:rows.length}
}
