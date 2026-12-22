import fs from 'node:fs'
import {analyze} from '../worker/index.js'
const cases=JSON.parse(fs.readFileSync(new URL(process.argv[2]||'public-policy.json',import.meta.url)))
for(const {id,quote,expected,unit} of cases){
 const {groups,reviews}=JSON.parse(JSON.stringify(await analyze([quote])))
 const g=groups[0]
 const pass=expected?groups.length===1&&!reviews.length&&g.unit===unit&&JSON.stringify(g.range)===JSON.stringify(expected)&&g.rows[0].quote===quote&&(unit!=='members'||g.key==='Team size')&&(unit!=='days'||/notice/i.test(g.key)):groups.length===0&&reviews.length===1
 console.log(id,pass?'PASS':'FAIL',g?.key||'Review',JSON.stringify(g?.range||[]),reviews[0]?.reason||'')
}
