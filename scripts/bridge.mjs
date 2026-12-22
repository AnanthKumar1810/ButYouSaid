import {scan,parseClause,assemble} from '../worker/index.js'
let input=''
process.stdin.setEncoding('utf8')
for await(const part of process.stdin)input+=part
const {docs,rows,mode}=JSON.parse(input)

function collect(docs){
 const result=[]
 for(const [source,doc] of docs.entries()){
  let section='',offset=0,previous=''
  for(const line of doc.split('\n')){
   const title=line.trim().match(/^(?:#{1,6}\s+(.{1,90})|([^:]{1,65}):|((?:premium|basic|standard|enterprise|free|pro|gold|silver|domestic|international)(?: plan| tier| customers)?))$/i)
   if(title){
    // List introductions describe layout. Do not treat them as eligibility tiers.
    const label=(title[1]||title[2]||title[3]).trim().toLowerCase()
    const wrapped=title[2]&&/\b(?:of|for|the|in|an?|to|and|or|by|with|on|from)$/i.test(previous)
    if(!wrapped&&!/^(?:how it works|instructions|requirements|guidelines|overview|eligibility|details|.*\bthe following\b.*)$/.test(label))
     section=label
   }
   else for(const r of scan([line])){
    result.push({...r,source,offset:r.offset+offset,section})
    if(result.length>512)return result
   }
   previous=line.trim()
   offset+=line.length+1
  }
 }
 return result
}
function normalizeUnits(q){
 // Convert only when the finer unit has an exact integer representation.
 return q.replace(/\b(\d+)\.(\d{1,3})\s*(kg|gb|gib|hours?|minutes?)\b/gi,(original,a,b,u)=>{
  const [factor,name]=({kg:[1000,'g'],gb:[1000,'MB'],gib:[1024,'MiB'],hour:[3600,'seconds'],minute:[60,'seconds']})[u.toLowerCase().replace(/s$/,'')]
  const n=Number(a+b)*factor/10**b.length
  return Number.isSafeInteger(n)&&n<=1000000?n+' '+name:original
 })
}
function prepare(r){
 const {quote,source,offset,semantic:s,section}=r
 const review=reason=>({quote,source,offset,semantic:s,reason})
 if(r.modality)return {...r,scope:r.scope+' '+section}
 if(quote.length>900)return review('Split this long clause before checking its scope.')
 if(/\b(during normal business|aim|aims|strive|estimate[ds]?|target|try|usually|average|expected|allow up to|approximately|except|excluding|unless|if|when(?! (?:prompting|uploading|submitting)\b)|only if|provided|optional|recommend|debería|salvo|si|excepto|hábiles|sauf|ouvrables|werktage|sofern)\b/i.test(quote+' '+section))return review('Confirm whether this is conditional, advisory or tied to a calendar.')
 if(/\b(?:no more than|not exceed|no less than)\b/i.test(quote)===false && /\b(?:no|not|never|nicht|ne|sin)\b/i.test(quote)&&r.reason)return review('Check the negation.')
 if(/\b(?:by|before|after)\s+\d{1,2}(?::\d\d)?\s*(?:am|pm|utc|ist)\b/i.test(quote)){
  for(const date of quote.match(/\b\d{4}-\d\d-\d\d\b/g)||[]){
   if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return review('Invalid calendar date.')
  }
 }
 if(/\b(?:with (?:a |an |your )?(?:valid |original )?(?:receipt|proof of purchase|authorization|approval|permission|consent)|on presentation of|upon presentation|subject to|during (?:regular|normal) (?:business|office)|business hours?|working hours?)\b/i.test(quote))return review('Confirm the prerequisite or business calendar before comparing.')
 let t=normalizeUnits(quote)
 // In a named institution 'International' modifies the institution, not an SLA tier.
 // Preserve it in regular geographic restrictions such as international shipping.
 if(/\b(?:get back to|hear back from|contact you|respond|reply)\b/i.test(t))
  t=t.replace(/\bInternational (?=(?:House|University|Institute|College|School|Centre|Center)\b)/g,'')
 // Optional solo entry changes the minimum to one, not the team cap.
 t=t.replace(/^(?:individual|individualmente|solo) o en (?=equipos de hasta \d+ (?:personas|miembros|participantes)\.?$)/i,'')

 const normalized=t.replace(/máximo (?:permitido )?(?:de |del |por )?(?:cada |un )?archivo (?:permitido )?es (?:de )?(?=\d)/gi,'at most ').replace(/\b(?:hasta|máximo de|máximo(?: permitido)? (?:es de|es)|como máximo|au maximum|jusqu’à|maximal|höchstens|bis zu|maximum of|no longer than|cannot be more than)\s*(?=\d)/gi,'at most ')
 .replace(/\b(?:al menos|mínimo de|au moins|mindestens)\s*(?=\d)/gi,'at least ')
 .replace(/\b(?:dentro de|en un plazo de|sous|innerhalb von)\s*(?=\d)/gi,'within ')
 .replace(/\b(?:personas|miembros|participantes|personnes|person(en)?|mitglieder)\b/gi,'members')
 .replace(/\b(?:días|jours|tage[n]?)\b/gi,'days').replace(/\b(?:horas|heures|stunden)\b/gi,'hours')
 .replace(/\b(?:palabras|mots|wörter)\b/gi,'words').replace(/\b(?:años|ans|jahre)\b/gi,'years')
 .replace(/\b(?:maximum|max\.?)\s*:\s*(?=\d)/gi,'at most ')
 // A limit following a callback governs the reply, even when the object is a submission.
 const callback=/\b(?:hear back from (?:us|me|our team)|get back to (?:you|the customer)|contact you|call you back)\s+within\s+\d+/i.test(t)
 if(callback&&/\b(?:or|resolve|refund|deliver|return|pay)\b/i.test(t))return review('Separate the callback and the other obligation.')
 let parsed=r.originalUnit&&r.assumption?{...r}:parseClause(t,source,offset,callback?'First response':undefined)
 // A count of groups is distinct from the limit per group.
 const french=t.match(/^(?:\d+\s+)?(?:équipes?|groupes?) de (\d+) (?:personnes|membres|participants) (maximum|minimum)[.!]?$/i)
 if(french)parsed=parseClause('Team size '+french[2]+' '+french[1]+' members',source,offset)

 if(parsed.reason&&/^(?:team size|file size|video duration|first response|payment|delivery|abstract length|attendance|package weight)$/.test(section)&&/^(?:minimum|maximum|at most|at least|up to|within|under|over)\b/i.test(t)){
  parsed=parseClause(section+' '+t,source,offset)
 }
 // A weak centroid hit on the actor ("customer") must not outrank the action.
 if(!callback&&parsed.key==='First response'&&!/\b(?:respond|response|reply|replies|acknowledge|answer|contact|support|hear back|get back)\b/i.test(t)){
  parsed=review('The decision is unclear. Check the action and actor.')
 }
 const explicitFile=/\b(?:datei|dateigröße|archivo|fichier|file)\b/i.test(t)&&!/\b(?:mail|e-mail|email|attachments?|anhang|adjunto|total|combined)\b/i.test(t)
 const corroborated=explicitFile&&s?.label==='File size'&&s.score>=.60
 let routed=false
 if(parsed.reason && s && s.score>=0.56 && (s.margin>=0.055||corroborated) && s.label!=='Other' &&
    /decision is unclear|unit does not match|supported unit|comparison phrase/.test(parsed.reason)){
  if(/\b(?:response|respond|reply|resolve|resolution|delivery|payment|pay|invoice|refund|return|ship|submit|register|file|attachment)\b/i.test(t) &&
     /\b(?:and|or|versus|plus)\b/i.test(t))return review('Split multiple actions before using the model.')
  const candidate=parseClause(normalized,source,offset,s.label)
  if(!candidate.reason){parsed=candidate;routed=true}
 }
 if(parsed.reason)return review(parsed.reason)
 if(parsed.key==='Returns'&&/\b(?:from|after|of|following)\s+(?:your |the )?(?:order|receipt|receipt of|arrival|purchase|delivery|dispatch|receiving)\b/i.test(t)&&!parsed.scope)
  return review('Confirm what event starts the return window.')
 if(routed && /\b(?:not guaranteed|terms apply|as long as|however|where applicable|business hours|excluding|provided|subject to)\b/i.test(quote))return review('Check the exception or condition.')
 if(['UTC','IST'].includes(parsed.unit)){
  const date=quote.match(/\b\d{4}-\d\d-\d\d\b/)?.[0]
  if(date && parsed.unit==='IST'){
   const utc=parsed.bounds[0][1]-330
   if(utc<0)return review('The deadline crosses midnight in UTC. Confirm the shared calendar day.')
   parsed.bounds[0][1]=utc
   parsed.unit='UTC'
   parsed.originalUnit='IST'
  }
 }
 if(/\b(?:checked|carry-on|cabin|hand luggage|hand baggage)\b/i.test(quote)&&parsed.key==='Package weight')return review('Confirm whether this is baggage or parcel weight.')
 if(parsed.key==='Abstract length'&&!/\b(words?|palabras|mots|wörter)\b/i.test(quote))return review('Check the word count unit.')
 const extra=(quote.toLowerCase().match(/\b(?:checked|cabin|carry-on|hand baggage|hand luggage|economy|business class|first class|per bag|per passenger|express|regular|after receipt|from purchase|from delivery|after purchase|after delivery|after receipt of goods)\b/g)||[])
 if(extra.length||section){
  parsed.scope=[parsed.scope,...extra,section].filter(Boolean).join(' · ')
  parsed.contextLabel=parsed.scope
 }
 if(normalizeUnits(quote)!==quote)parsed.originalUnit=quote.match(/\d+\.\d+\s*(kg|gb|gib|hours?|minutes?)/i)?.[1]||"decimal value"
 return {...parsed,quote,section,semantic:s,routed}
}
if(docs)process.stdout.write(JSON.stringify(collect(docs)))
else{
 const checked=rows.map(prepare)
 process.stdout.write(JSON.stringify({...assemble(checked,mode),routed:checked.filter(r=>r.routed).length}))
}
