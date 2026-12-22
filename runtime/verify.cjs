// Exercise the exact browser worker bundles in Node. Only run the project's trusted fixtures here.
const {Worker}=require('node:worker_threads')
const fs=require('node:fs')
const zlib=require('node:zlib')
const assert=require('node:assert/strict')
const path=require('node:path')
const dist=file=>fs.readFileSync(path.join(__dirname,'../dist',file))
const catalog=Function(dist('projects-data.js')+';return PROJECTS')()
const solutions=require('./project-solutions.json')
const adapter=`
const {parentPort}=require('node:worker_threads')
globalThis.self=globalThis
globalThis.location=new URL("https://codeworld.invalid/project")
globalThis.WorkerGlobalScope=Object
globalThis.importScripts=()=>{throw Error('unexpected import')}
globalThis.postMessage=x=>parentPort.postMessage(x)
parentPort.on('message',data=>self.onmessage({data}))
globalThis.process=undefined
globalThis.require=undefined
`
async function boot(lang,code,calls){
  const runtime=zlib.gunzipSync(dist('runners/'+lang+'.bin')).toString()
  return new Promise((resolve,reject)=>{
    const worker=new Worker(adapter+';\n'+runtime,{eval:true})
    const timer=setTimeout(()=>{worker.terminate();reject(Error('Worker timed out'))},15000)
    function stop(){clearTimeout(timer);worker.terminate()}
    worker.on('error',err=>{stop();reject(err)})
    worker.on('message',msg=>{
      if(msg.type==='ready')return
      stop()
      if(msg.type==='error')reject(Error(msg.message))
      else resolve(msg.results)
    })
    worker.postMessage({code,calls})
  })
}
async function test(lang) {
  const isPy=lang==='py'
  for(const item of catalog){
    const code=solutions[item.id][lang]
    const calls=item.cases.map(c=>item.name+'('+c.args.map(v=>JSON.stringify(v)).join(', ')+')')
    const records=await boot(lang,code,calls)
    for(const [i,record] of records.entries()){
      assert(!record.error,JSON.stringify(record.error))
      assert.deepEqual(record.result,item.cases[i].expected)
      assert(record.steps.length>=2)
      assert(record.steps.every(s=>s.line>0&&s.line<=code.split('\n').length && s.vars))
    }
    console.log(lang,item.id,records.length,'passed')
  }
  const errors=await boot(lang,isPy?'total = 3\nprint(totl)':'let total = 3;\nconsole.log(totl);',[''])
  assert.equal(errors[0].error.line,2)
  assert.equal(errors[0].steps[0].vars.total,3)
  const invalid=await boot(lang,isPy?'a = 1\nif a\n    a += 1':'let a = 1;\nlet b = ;',[''])
  assert.equal(invalid[0].error.line,2)
  const alias=await boot(lang,isPy?'a = [1]\nb = a\nb.append(2)\nprint(a[1])':'let a = [1];\nlet b = a;\nb.push(2);\nconsole.log(a[1]);',[''])
  assert.equal(alias[0].output.trim(),'2')
  const last=alias[0].steps.at(-1)
  assert.equal(last.refs.a,last.refs.b)
  assert.deepEqual(last.vars.a,[1,2])
  const limited=await boot(lang,isPy?'while True:\n    pass':'while (true) {}',[''])
  assert.match(limited[0].error.message,/300|interrupt/)
  console.log(lang,'verified error lines, shared values, output and loop limit')
}
if(require.main===module)Promise.all(['js','py'].map(test)).catch(err=>{
  console.error(String(err), String(err.stack).slice(-900));process.exitCode=1
})
module.exports=boot
