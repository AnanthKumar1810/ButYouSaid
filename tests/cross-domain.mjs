import fs from 'node:fs'
import {analyze} from '../worker/index.js'
const cases=JSON.parse(fs.readFileSync(new URL(process.argv[2]||'cross-domain.json',import.meta.url)))
let score=0
for(const {id,quote,expected,unit,key,scope} of cases){
 const {groups,reviews}=JSON.parse(JSON.stringify(await analyze([quote])))
 const g=groups[0],row=g?.rows[0]
 const pass=expected?groups.length===1&&!reviews.length&&g.unit===unit&&JSON.stringify(g.range)===JSON.stringify(expected)&&row.quote===quote&&row.offset===0&&(key==='notice'?/notice/i.test(g.key):g.key===key)&&(!scope||row.scope.includes(scope)):groups.length===0&&reviews.length===1
 score+=Number(pass)
 console.log(id,pass?'PASS':'FAIL',g?.key||'Review',JSON.stringify(g?.range||[]),row?.scope||reviews[0]?.reason||'')
}
console.log(score,'/',cases.length)
