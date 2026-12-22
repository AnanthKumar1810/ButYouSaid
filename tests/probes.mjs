import {analyze} from '../worker/index.js'
import fs from 'node:fs'
for(const [name,expected,...docs] of JSON.parse(fs.readFileSync(new URL('variants.json',import.meta.url)))){
 const result=await analyze(docs)
 const matched=result.groups.filter(g=>g.sources.length===2)
 const actual=matched.length?matched[0].status==='No shared value'?'conflict':'shared':'separate'
 console.log(name,expected,actual,expected===actual?'PASS':'FAIL',matched.map(m=>m.key).join(','))
}
