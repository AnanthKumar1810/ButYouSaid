const $=s=>document.querySelector(s)
const paths={help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17h.01',undo:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',plus:'M12 4v16M4 12h16',arrow:'M3 12h18m-7-7 7 7-7 7',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',team:'M15 21v-2a6 5 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7M18 15q4 1 4 6',deal:'M3 7h18v13H3z M8 7V4h8v3M3 12h18M12 11v3',upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6'}
const icon=k=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('i').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const letter=i=>'ABC'[i]
const badge=i=>'<span class="badge c'+i+'">'+letter(i)+'</span>'
// Curves remain decorative and scale with the page without external assets.
const waves=$('.waves')
for(let i=0;i<32;i++){
 const path=document.createElementNS('http://www.w3.org/2000/svg','path')
 path.setAttribute('d',`M-10 ${34+i*5} C125 ${45+i*6} 122 ${300-i*3.7} 346 ${226-i*2} S550 190 660 280 M1450 ${60+i*4.5} C1260 ${-7+i*6.5} 1300 ${305-i*5.3} 1090 ${203+i} S900 190 790 250`)
 waves.append(path)
}
const presets=[
 ['Service agreement','deal','For priority-one tickets, the support team must send its first reply within 8 elapsed hours of ticket creation.\nInvoices must be paid within 45 days.','For priority-one tickets, support must respond within 2 hours of ticket creation.\nPayment due within 15 days.'],
 ['Team size','team','Every team must have at least 5 members.\nA live demo link is required.','Teams may have at most 3 participants.\nA live demo link is prohibited.'],
 ['Larpathon','clock','Create the GitHub repository after 11:45 AM IST on 22 December 2026.\nSubmit by 6:00 PM IST on 22 December 2026.','Create the GitHub repository after 12:00 PM IST on 22 December 2026.\nSubmit by 4:30 PM IST on 22 December 2026.']]
const out=$('#results'), go=$('#compare'), notice=$('#message'), add=$('#add')
let cloud=false,localService=false,active,controller,epoch=0
const docs=()=>Array.from(document.querySelectorAll('textarea'),e=>e.value)
function invalidate(){
 controller?.abort();controller=null;epoch++;out.hidden=true;out.replaceChildren();notice.textContent=''
 go.innerHTML='Compare instructions '+icon('arrow')
 go.disabled=docs().some(t=>!t.trim())
 document.querySelectorAll('#examples button').forEach((b,i)=>{b.classList.toggle('active',i===active);b.setAttribute('aria-pressed',i===active)})
}
function edit(values,selected=-1){
 active=selected
 $('#editors').innerHTML=values.map((_,i)=>'<div class="card"><div class="top"><label for="d'+i+'">'+badge(i)+'Document '+letter(i)+'</label><button class="upload">'+icon('upload')+' Import</button><input type="file" hidden accept=".txt,.md'+(!localService?'':',.pdf,.png,.jpg,.jpeg')+'" ></div><textarea id="d'+i+'" maxlength="60000" placeholder="Paste your '+['first','second','third'][i]+' instruction here…"></textarea><div class="bottom"><span></span><button class="clear">'+(i===2?'Remove':'Clear')+'</button></div></div>').join('')
 document.querySelectorAll('.card').forEach((el,i)=>{
  const a=el.querySelector('textarea'),file=el.querySelector('input'),count=el.querySelector('.bottom span')
  a.value=values[i]
  function update(){count.textContent=a.value.length.toLocaleString()+' / 60,000'}
  update()
  a.onpaste=e=>{
   const pasted=e.clipboardData.getData('text')
   if(a.value.length-a.selectionEnd+a.selectionStart+pasted.length>60000){e.preventDefault();invalidate();notice.textContent='Paste cancelled. Shorten this excerpt to 60,000 characters.'}
  }
  a.oninput=()=>{active=-1;update();invalidate()}
  el.querySelector('.clear').onclick=()=>{if(i===2)return edit(docs().slice(0,2));a.value='';a.oninput();a.focus()}
  el.querySelector('.upload').onclick=()=>file.click()
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return
   const ver=epoch
   try{
    let t,info=''
    if(/\.(txt|md)$/i.test(f.name)){
     if(f.size>240000)throw Error('Text file too large.')
     t=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
    }else{
     if(!localService||!semantic.checked||f.size>20971520)throw Error('Enable local MiniLM and select a PDF or image up to 20 MiB.')
     notice.textContent='Reading on this computer…'
     const res=await fetch('/api/extract',{method:'POST',body:f})
     const data=await res.json()
     if(!res.ok)throw Error(data.error)
     t=data.text
     info=data.ocrPages.length?'OCR on pages '+data.ocrPages.join(', ')+'. Check every number before comparing.':'PDF imported. Check line breaks and tables.'
    }
    if(ver!==epoch)return
    if(t.length>60000||t.includes('\0'))throw Error('Use at most 60,000 characters of readable text.')
    a.value=t;a.oninput();notice.textContent=info
   }catch(err){if(ver===epoch)notice.textContent=err.message}
   file.value=''
  }
 })
 add.hidden=values.length===3
 if(values.length===2){
  const swap=document.createElement('button')
  swap.className='swap';swap.title='Swap documents';swap.setAttribute('aria-label',swap.title)
  swap.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16l-4-4M20 16H4l4 4"/></svg>'
  swap.onclick=()=>{edit(docs().reverse());$('.swap').focus()}
  $('#editors').append(swap)
 }
 invalidate()
}
presets.forEach(([name,k,...texts],i)=>{
 const b=document.createElement('button');b.innerHTML=icon(k)+name;b.onclick=()=>replaceDraft(texts,i);$('#examples').append(b)
})
add.onclick=()=>{edit([...docs(),'']);$('#d2').focus()}
let savedDraft
const restore=document.createElement('button')
restore.textContent='Restore previous text'
restore.onclick=()=>{if(savedDraft){edit(savedDraft);savedDraft=null;$('#d0').focus()}}
function replaceDraft(values,selected=-1){
 const save=active===-1&&docs().some(v=>v.trim())
 if(save)savedDraft=docs()
 edit(values,selected)
 if(savedDraft)notice.append(restore)
}
$('#reset').onclick=()=>{savedDraft=null;edit(['','']);$('#d0').focus()}
$('#privacyInfo').onclick=()=>$('#privacyDialog').showModal()
$('#dismiss').onclick=()=>$('#privacyDialog').close()
$('#help').onclick=()=>$('#guide').showModal()
$('#close').onclick=()=>$('#guide').close()
edit(presets[0].slice(2),0)
const semantic=$('#semantic')
semantic.checked=false
semantic.onchange=()=>{
 invalidate()
 $('#privacy').textContent=semantic.checked&&cloud?'Cloud mode sends both or all three texts to Google Gemini. Use public text only.':semantic.checked?'Local MiniLM · Runs on this computer.':'Your text stays in this browser.'
}
if(location.protocol!=='file:')fetch('/api/health').then(r=>r.json()).then(h=>{cloud=!!h.cloud;localService=!!h.semantic;$('#provider').hidden=!cloud&&!localService;if(cloud)$('#provider').lastChild.textContent=' Send to Gemini';if(h.semantic){document.querySelectorAll('[type=file]').forEach(f=>f.accept+=',.pdf,.png,.jpg,.jpeg');semantic.checked=true;semantic.onchange()}}).catch(()=>{})
const signs={lt:'<',lte:'≤',eq:'=',gte:'≥',gt:'>'}
const clock=u=>['IST','UTC'].includes(u)
function fmt(x,u){
 if(u==='choice')return x?'Do it':'Skip it'
 if(x==null)return '∞'
 if(!clock(u))return x+(u==='%'?'':' ')+(x===1&&u.endsWith('s')?u.slice(0,-1):u)
 const h=Math.floor(x/60)
 return (h%12||12)+':'+String(x%60).padStart(2,'0')+(h>=12?' PM ':' AM ')+u
}
function rangeText([a,b],u){
 if(b===null)return 'From '+fmt(a,u)
 return a>b?'None':a===b?fmt(a,u):fmt(a,u)+' – '+fmt(b,u)
}
function evidence(r){
 const doc=docs()[r.source]||'',a=r.offset,b=a+r.quote.length
 const valid=Number.isInteger(a)&&doc.slice(a,b)===r.quote
 const context=valid?escapeHTML(doc.slice(Math.max(0,a-60),a))+'<mark>'+escapeHTML(r.quote)+'</mark>'+escapeHTML(doc.slice(b,b+60)):'Unverified text'
 const locate=valid?'<button class="locate" data-src="'+r.source+'" data-start="'+a+'" data-end="'+b+'">Locate in '+letter(r.source)+'</button>':''
 const label=r.suggested?'Gemini topic · Check interpretation':r.corroborated?'Gemini + parser':r.routed? 'MiniLM matched · '+r.semantic.score:'Local parser'

 return '<div class="evidence"><div class="doc">'+badge(r.source)+(r.reason?'Review required':escapeHTML(r.key)+(r.contextLabel?' · '+escapeHTML(r.contextLabel):''))+'</div><blockquote>'+context+'</blockquote>'+(r.reason?escapeHTML(r.reason):'<b>'+escapeHTML(r.modality||r.bounds.map(([op,n])=>signs[op]+' '+fmt(n,r.unit)).join(' and '))+'</b><p class="muted">'+label+' · Solver checked'+(r.originalUnit&&r.unit!==r.originalUnit?' · Converted from '+escapeHTML(r.originalUnit):'')+'</p>')+locate+'</div>'
}
out.addEventListener('click',e=>{
 const d=e.target.closest('.locate')?.dataset
 if(d){const field=$('#d'+d.src);field.focus();field.setSelectionRange(+d.start,+d.end);field.scrollIntoView({block:'center',behavior:'smooth'})}
})
function marker(bounds,pct){
 return bounds.map(([op,n])=>'<i class="pin '+(['lt','gt'].includes(op)?'open':'')+'" style="left:'+pct(n)+'%"></i>').join('')
}
function editSources(g,edits){
 const values=docs()
 for(const p of [...edits].sort((a,b)=>g.rows[b.i].offset-g.rows[a.i].offset)){
  const r=g.rows[p.i],d=values[r.source],a=r.offset,b=a+r.quote.length
  const nums=[...r.quote.matchAll(/\d+/g)]
  if(r.repeatedAmount||nums.length!==1||+nums[0][0]!==p.n||d.slice(a,b)!==r.quote||r.originalUnit)return null
  values[r.source]=d.slice(0,a)+r.quote.replace(/\d+/,String(p.v))+d.slice(b)
 }
 return values
}
function display(g){
 const box=document.createElement('article');out.append(box)
 const unit=g.unit, time=clock(unit), [lo,hi]=g.range, empty=hi!==null&&lo>hi
 const single=g.sources.length===1
 box.innerHTML='<div class="split"><h3>'+escapeHTML(g.key)+'</h3><span class="pill '+(empty?'bad':single?'warn':'ok')+'">'+g.status+'</span></div><p>'+(single?'One source · '+rangeText(g.range,unit):unit==='choice'?(empty?'No action satisfies both rules.':'Allowed together · '+rangeText(g.range,unit)):empty?'No '+(time?'whole minute':'whole number')+' satisfies every checked limit.':'Shared '+(time?'minutes':'values')+' · <b>'+rangeText(g.range,unit)+'</b>')+'</p><div class="cols">'+g.rows.slice(0,3).map(evidence).join('')+'</div>'+g.rows.slice(3).map(evidence).join('')
 if(g.status==='Inconsistent source'){
  const bad=g.sources.filter(s=>s.range[1]!=null&&s.range[0]>s.range[1]).map(s=>letter(s.id))
  const warning=document.createElement('p');warning.textContent='Conflicting limits within document '+bad.join(', ');box.append(warning)
 }
 if(g.rows.some(r=>r.assumption||r.suggested)){
  const hint=document.createElement('p');hint.className='notice warn';hint.textContent=g.rows.find(r=>r.assumption)?.assumption||'Proposed topic. Confirm the interpretation before using these values.';box.append(hint)
 }
 if(g.endpoints){
  const e=g.endpoints, note=document.createElement('p');note.className='boundary'
  note.textContent=(e.low>0||!e.lowInclusive?(e.lowInclusive?'From ':'After ')+fmt(e.low,unit)+' · ':'')+(e.high<1440?(e.highInclusive?'By ':'Before ')+fmt(e.high,unit)+' · ':'')+(empty?(e.low<e.high?'Valid instants exist between the bounds, but no whole minute fits.':'No instant fits both limits.'): 'First selectable minute '+fmt(lo,unit))+' · ○ strict   ● inclusive'
  box.querySelector('.split').after(note)
 }
 if(g.isolated){
  const info=document.createElement('p')
  info.className='notice warn'
  info.textContent='Multiple contexts or units found. This limit is shown separately. Select matching excerpts to compare.'
  box.append(info)
 }else if(g.sources.length<docs().length){
  const missing=docs().map((_,i)=>i).filter(i=>!g.sources.some(s=>s.id===i)).map(letter)
  const note=document.createElement('p');note.className='notice warn';note.textContent='No checked limit for this decision in '+missing.join(', ')+'. Only the listed sources are tested.';box.append(note)
 }
 if(unit==='choice'){
  const bar=document.createElement('div');bar.className='checks';box.append(bar)
  const answer=document.createElement('p');box.append(answer)
  for(const v of [1,0]){
   const btn=document.createElement('button');btn.textContent=fmt(v,unit)
   btn.onclick=()=>answer.textContent=btn.textContent+' · '+g.sources.map(s=>letter(s.id)+' '+(v>=s.range[0]&&v<=s.range[1]?'Pass':'Fail')).join(' · ')
   bar.append(btn);if(v)btn.click()
  }
  return
 }
 if(single||g.status==='Inconsistent source')return
 const thresholds=g.rows.flatMap(r=>r.bounds.map(b=>b[1]))
 const maxT=Math.max(...thresholds), minT=Math.min(...thresholds)
 const min=time?Math.max(0,minT-20):unit==='members'?1:0
 const max=time?Math.min(1439,maxT+20):unit==='%'?100:Math.max(min+1,maxT+Math.max(2,Math.ceil(maxT*.3)))
 let x=time&&g.witnesses.length?g.witnesses[0]:(g.witnesses.find(v=>thresholds.includes(v))??g.witnesses[0]??lo)
 const sim=document.createElement('div');sim.className='sim';box.append(sim)
 sim.innerHTML='<div class="split"><b>Test a decision</b><strong aria-live="polite"></strong></div><div class="tracks"></div><input aria-label="Decision slider" type="range" min="'+min+'" max="'+max+'"><div class="inputbar"><input aria-label="Exact decision" '+(time?'type="time"':'type="number" step="1" min="'+min+'" max="'+(unit==='%'?100:Math.max(max,1000000))+'"')+'><span>'+unit+'</span></div>'
 const slider=sim.querySelector('[type=range]'),value=sim.querySelector('.inputbar input')
 let preview=null
 function move(n){
  const live=preview||g
  const [lo,hi]=live.range,empty=hi!==null&&lo>hi

  if(!Number.isInteger(n)||n<(time?0:min)||n>(time?1439:unit==='%'?100:Math.max(max,1000000))){value.setCustomValidity('Enter a valid whole value.');value.reportValidity();return}
  value.setCustomValidity('');x=n
  slider.min=Math.min(min,n);slider.max=Math.max(max,n);slider.value=n;slider.setAttribute('aria-valuetext',fmt(n,unit))
  value.value=time?String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):n
  const pct=v=>100*(Math.min(+slider.max,Math.max(+slider.min,v))-(+slider.min))/(+slider.max-slider.min)
  let passed=0
  sim.querySelector('.tracks').innerHTML=live.sources.map(({id,range:[a,b]})=>{
   const yes=x>=a&&(b===null||x<=b);passed+=Number(yes)
   const [l,h]=g.sources.find(s=>s.id===id).range
   const ghost=preview?'<em style="left:'+pct(l)+'%;width:'+(pct(h??+slider.max)-pct(l))+'%"></em>':''
   const dots=marker(live.rows.filter(r=>r.source===id).flatMap(r=>r.bounds),pct)
   return '<div class="trackhead"><span>Document '+letter(id)+'</span><span class="pill '+(yes?'ok':'bad')+'">'+(yes?'Pass':'Fail')+'</span></div><div class="track">'+ghost+dots+(a<=(b??Infinity)?'<span class="t'+id+'" style="left:'+pct(a)+'%;width:'+(pct(b??+slider.max)-pct(a))+'%"></span>':'')+'<b style="left:'+pct(n)+'%"></b></div>'
  }).join('')
  if(!empty)sim.querySelector('.tracks').insertAdjacentHTML('beforeend','<div class="trackhead"><b>Shared range</b><small>'+rangeText(live.range,unit)+'</small></div><div class="track"><span style="background:#6741d7;left:'+pct(lo)+'%;width:'+(pct(hi??+slider.max)-pct(lo))+'%"></span><b style="left:'+pct(n)+'%"></b></div>')
  sim.querySelector('strong').textContent=(preview?'Preview · ':'')+fmt(x,unit)+' · '+passed+'/'+g.sources.length+' pass'
 }
 slider.oninput=()=>move(+slider.value)
 value.onchange=()=>move(time?value.valueAsNumber/60000:value.valueAsNumber)
 const shortcut=(name,n)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>move(n);sim.querySelector('.inputbar').append(b)}
 if(g.witnesses.length)shortcut('Show disagreement',g.witnesses[0])
 if(g.witnesses.length>1&&empty)shortcut('Try other source',g.witnesses.at(-1))
 if(!empty)shortcut('Try shared value',lo)
 move(x)
 if(g.repairs.length){
  if(g.rows.length===2 && g.rows.every(r=>r.bounds.length===1)){
   const gap=document.createElement('p')
   gap.textContent='Gap between valid ranges · '+fmt(lo-hi,unit)
   box.append(gap)
  }
  const d=document.createElement('div');box.append(d)
  d.innerHTML='<b>Preview a change</b><p class="muted">Each option satisfies the other checked limits. Original text stays unchanged.</p><div class="checks"></div><div role="status"></div>'
  function option(name,edits){
   const b=document.createElement('button');b.textContent=name
   b.onclick=()=>{
    const rows=structuredClone(g.rows)
    for(const p of edits)rows[p.i].bounds[p.j][1]=p.v
    box.querySelector('.scenario')?.replaceChildren()
    preview=solvePreview(rows)
    sim.classList.add('preview');move(preview.range[0])
    const status=d.lastChild;status.className='notice ok'
    status.textContent='Hypothetical shared range · '+rangeText(preview.range,unit)+' · Dashed lines show the original. '
    const undo=document.createElement('button');undo.textContent='Undo'
    undo.onclick=()=>{preview=null;sim.classList.remove('preview');move(x);status.replaceChildren();status.className=''}
    status.append(undo)
    const values=editSources(g,edits)
    if(values){
     const apply=document.createElement('button');apply.textContent='Apply to source and recheck'
     apply.onclick=()=>{edit(values);go.click()};status.append(apply)
    }
   }
   d.querySelector('.checks').append(b)
  }
  for(const p of g.repairs)option(letter(p.source)+' · '+signs[g.rows[p.i].bounds[p.j][0]]+' '+p.n+' → '+p.v,[p])
  if(g.compromise)option('Compromise · '+fmt(g.compromise.mid,unit),g.compromise.edits)
 }
 // Manual changes are scenarios only. Never replace the verified evidence or export.
 if(!time&&g.rows.every(r=>!r.originalUnit)){
  const inspect=document.createElement('details')
  inspect.innerHTML='<summary>Test a different interpretation</summary><p>These changes affect the simulation only. The source, calculation and export stay unchanged.</p>'
  const copy=structuredClone(g.rows)
  copy.forEach((r,i)=>r.bounds.forEach(([op,n],j)=>{
   const row=document.createElement('label');row.className='checks';row.textContent='Document '+letter(r.source)+' · '+unit+' '
   const select=document.createElement('select'), number=document.createElement('input')
   select.setAttribute('aria-label','Comparison for '+letter(r.source))
   for(const [key,symbol] of Object.entries(signs))select.add(new Option(symbol,key,false,key===op))
   number.type='number';number.min=0;number.max=1000000;number.value=n;number.required=true
   number.setAttribute('aria-label','Boundary for '+letter(r.source))
   number.onchange=select.onchange=()=>{if(number.reportValidity())copy[i].bounds[j]=[select.value,+number.value]}
   row.append(select,number);inspect.append(row)
  }))
  const run=document.createElement('button');run.textContent='Simulate changes'
  const cancel=document.createElement('button');cancel.textContent='Restore original'
  const info=document.createElement('p');info.className='scenario'
  run.onclick=()=>{
   if([...inspect.querySelectorAll('input')].some(n=>!n.reportValidity()))return
   const prior=box.querySelector('[role=status]');if(prior){prior.replaceChildren();prior.className=''}
   preview=solvePreview(copy);sim.classList.add('preview');move(x)
   info.textContent='Manual scenario · '+preview.status+' · '+rangeText(preview.range,unit)
   sim.scrollIntoView({block:'center'})
  }
  cancel.onclick=()=>{preview=null;sim.classList.remove('preview');move(x);info.textContent='Original simulation restored.'}
  inspect.append(run,cancel,info);box.append(inspect)
 }
 const trace=document.createElement('details')
 trace.innerHTML='<summary>See the original calculation</summary>'+g.sources.map(s=>'<p>Document '+letter(s.id)+' allows '+rangeText(s.range,unit)+'</p>').join('')+'<p>'+(empty?'The highest minimum exceeds the lowest maximum.':'Intersecting these ranges gives '+rangeText(g.range,unit)+'.')+(time?' Times use whole-minute precision.':'')+'</p>'
 box.append(trace)
 const details=document.createElement('details')
 const draft='Could you clarify which '+g.key.toLowerCase()+' requirement applies? '+g.rows.map(r=>'Document '+letter(r.source)+' says “'+r.quote+'”').join(' ')+(empty?' I cannot find a shared value under these limits.':' I read the shared range as '+rangeText(g.range,unit)+'. Is that correct?')
 details.innerHTML='<summary>Clarification draft</summary><p>'+escapeHTML(draft)+'</p><button class="pill">Copy clarification</button>'
 const copy=details.querySelector('button')
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(draft);copy.textContent='Copied'}catch{copy.textContent='Select the draft above to copy'}}
 box.append(details)
}
function render(data){
 out.hidden=false
 const matches=data.groups.filter(g=>g.sources.length>1).length
 out.innerHTML='<div class="split"><h2>'+(matches?matches+' shared decision'+(matches===1?'':'s'):'No confirmed match')+'</h2><span class="pill">'+escapeHTML(data.model?data.mode+' · '+data.model:data.mode)+'</span></div><p class="muted">'+data.count+' candidate clauses · '+data.reviews.length+' review items · Results apply only to the checked wording.</p>'
 if(data.reviews.length&&matches)out.innerHTML+='<div class="notice warn"><b>Partial result.</b> Some clauses could not be checked. Slider results cover only the cited bounds.</div>'
 if(data.warning)out.innerHTML+='<div class="notice warn">'+escapeHTML(data.warning)+'</div>'
 if(data.reviews.length){
  const groups=new Map()
  for(const r of data.reviews){if(!groups.has(r.reason))groups.set(r.reason,[]);groups.get(r.reason).push(r)}
  const low=r=>/unclear|supported unit|comparison phrase/.test(r)
  out.innerHTML+='<details class="notice warn"'+(data.reviews.length<8?' open':'')+'><summary>Review excluded clauses · '+data.reviews.length+'</summary>'+[...groups].sort(([a],[b])=>Number(low(a))-Number(low(b))).map(([reason,items])=>'<details><summary>'+items.length+' · '+escapeHTML(reason)+'</summary>'+items.map(evidence).join('')+'</details>').join('')+'</details>'
 }
 if(!matches)out.innerHTML+='<p>Check that both sources describe the same action and include explicit limits and units.</p>'
 const reviewPanel=out.querySelector('details.notice')
 data.groups.forEach(display)
 if(reviewPanel)out.append(reviewPanel)
 const down=document.createElement('button');down.className='pill';down.textContent='Export analysis · JSON'
 down.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='ButYouSaid.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
 const controls=document.createElement('div')
 controls.className='results-tools'
 const back=document.createElement('button')
 back.textContent='↑ Edit documents'
 back.onclick=()=>{$('#workspace').scrollIntoView({block:'start'});$('#d0').focus({preventScroll:true})}
 const conflicts=data.groups.filter(g=>g.range[1]!=null&&g.range[0]>g.range[1]).length
 const total=document.createElement('strong')
 total.textContent=(!matches&&!conflicts?'No confirmed comparison':conflicts+' conflict'+(conflicts===1?'':'s'))+' · '+data.reviews.length+' for review'
 controls.append(total,back,down)
 out.prepend(controls)
 const jumps=document.createElement('div')
 jumps.className='jumps'
 out.querySelectorAll('article').forEach((box,i)=>{
  box.tabIndex=-1
  const link=document.createElement('button')
  link.textContent=data.groups[i].key
  link.onclick=()=>{box.scrollIntoView({block:'start'});box.focus({preventScroll:true})}
  jumps.append(link)
 })
 if(jumps.children.length>1)out.querySelector('article').before(jumps)
 out.focus({preventScroll:true});out.scrollIntoView({block:'start'})
}
go.onclick=async()=>{
 if(controller){invalidate();return}
 invalidate();const id=epoch
 controller=new AbortController();go.textContent='Cancel analysis';notice.textContent='Comparing the supplied clauses…'
 const current=controller;const timeout=setTimeout(()=>current.abort(),90000)
 try{
  if(!semantic.checked){
   const result=offlineCheck(docs())
   notice.textContent='';render(result);return
  }
  const r=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json',...(cloud?{'x-bys-cloud':'yes'}:{})},body:JSON.stringify({docs:docs()}),signal:controller.signal})
  const data=await r.json()
  if(epoch!==id)return
  if(!r.ok)throw Error(data.error||'Check your input.')
  notice.textContent='';render(data)
 }catch(error){if(epoch===id){
  notice.textContent=error.message+' '
  if(semantic.checked){const fallback=document.createElement('button');fallback.textContent='Run in browser';fallback.onclick=()=>{semantic.checked=false;semantic.onchange();go.click()};notice.append(fallback)}
 }}
 finally{clearTimeout(timeout);if(epoch===id){controller=null;go.innerHTML='Compare instructions '+icon('arrow')}}
}
