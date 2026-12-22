const assert=require('node:assert/strict'),fs=require('fs'),ts=require('typescript')
const localStorage={},ui={replaceChildren(){}},world={impact(){}},speaker={fxPlay(){}}
const main=fs.readFileSync('src/main.ts','utf8')
const source=fs.readFileSync('src/campaign.ts','utf8').replaceAll('export ','')+'\nconst PI=Math.PI, '+main.slice(main.indexOf('{ sin,'),main.indexOf('const keys =')).replace(/\nresize\(\)/,'\nW=1147;H=530;')
const only=process.argv[2]
eval(ts.transpile(source,{target:ts.ScriptTarget.ES2022})+fs.readFileSync('scenarios.txt','utf8'))
