import fs from 'node:fs'
import {analyze} from '../worker/index.js'
const rows=JSON.parse(fs.readFileSync(new URL('release10-100.json',import.meta.url)))
const counts={}
for(const {id,quote,expected,unit,key,scope} of rows){
 const {groups,reviews}=JSON.parse(JSON.stringify(await analyze([quote])))
 const g=groups[0],r=g?.rows[0]
 const pass=expected?groups.length===1&&!reviews.length&&g.unit===unit&&JSON.stringify(g.range)===JSON.stringify(expected)&&r.quote===quote&&r.offset===0&&(key==='notice'?/notice/i.test(g.key):unit==='choice'?r.modality===(key==='ban'?'prohibited':'required'):g.key===key)&&(!scope||r.scope.toLowerCase().includes(scope)):!groups.length&&reviews.length===1&&reviews[0].quote===quote
 const result=pass?(expected?'extracted':'reviewed'):groups.length?'incorrect':'missed'
 counts[result]=(counts[result]||0)+1
 console.log(id,result,g?.key||'',JSON.stringify(g?.range||[]),r?.scope||reviews[0]?.reason||'')
}
console.log(counts)
