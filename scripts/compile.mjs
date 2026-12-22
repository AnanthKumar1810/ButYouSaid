import fs from 'node:fs'
const read=p=>fs.readFileSync('src/'+p,'utf8')
const ui=read('ui.js'),engine=read('engine.js')
const local='const {offlineCheck,solvePreview}=(()=>{\n'+engine+'\nreturn {solvePreview:rows=>JSON.parse(JSON.stringify(solve(rows))),offlineCheck:docs=>{const rows=scan(docs);if(rows.length>96)throw new RangeError("Use at most 96 clauses.");return JSON.parse(JSON.stringify(assemble(rows,"On device")))}}\n})();\n'
const page=read('index.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*CLIENT*/',()=>local+ui)
fs.mkdirSync('worker',{recursive:true})
fs.writeFileSync('worker/index.html',page)
fs.writeFileSync('worker/index.js','const PAGE='+JSON.stringify(page)+';\n'+engine+'\n'+read('server.js')+'\nexport {parseClause,scan,solve,assemble,analyze,handle,crosscheck};\nexport default {fetch:handle};\n')
fs.writeFileSync('ButYouSaid.html',page.replace('<head>',"<head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'\">").replace("location.protocol!=='file:'","false"))
