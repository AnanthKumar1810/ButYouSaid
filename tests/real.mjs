import fs from 'node:fs'
import {analyze} from '../worker/index.js'
const cases=JSON.parse(fs.readFileSync('tests/sources.json'))
for(const [i,[domain,url,quote,key,unit,low,high]] of cases.entries()){
 const a=await analyze([quote,''])
 const g=a.groups[0]
 const match=key==='review'?(!g&&a.reviews.length>0):g?.key===key&&g.unit===unit&&g.range[0]===low&&g.range[1]===high&&g.rows[0].quote===quote
 const ok=match
 console.log(i+1,domain,ok?'PASS':'FAIL',a.mode,g?.key??a.reviews[0]?.reason??'missed',g?.range||'')
 if(!ok)process.exitCode=1
}
