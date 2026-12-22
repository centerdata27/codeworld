// The learner program only runs inside a fresh QuickJS context, not in our UI.
import {newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core'
import variant from '@jitl/quickjs-singlefile-cjs-release-sync'
import * as acorn from 'acorn'

// Included in the isolated VM. Capture plain data, never access object getters.
function installRecorder() {
  let line=0, steps=[], output='', next=1
  const identities=new WeakMap()
  let cost=0
  function clean(value, depth=0, full=false) {
    if(value===null || typeof value==='boolean') return value
    if(typeof value==='number') return Number.isFinite(value)?value:String(value)
    if(typeof value==='bigint') return String(value)+'n'
    if(typeof value==='string') return value.length>2000?value.slice(0,2000)+'…':value
    if(typeof value!=='object') return typeof value
    if(depth>3 || ++cost>120) return '…'
    const array=Array.isArray(value)
    const copy=array ? [] : Object.create(null)
    let count=0
    for(const key of Object.keys(value)){
      if(++count>(full?128:12)) {
        if(array)copy.push('…')
        else copy['…']='…'
        break
      }
      const descriptor=Object.getOwnPropertyDescriptor(value,key)
      if (!descriptor)continue
      const item='value' in descriptor?clean(descriptor.value,depth+1,full):'[getter]'
      if(array)copy.push(item)
      else copy[key.slice(0,64)]=item
    }
    return copy
  }
  const log=(...args)=>{
    cost=0
    const message=args.map(x=>typeof x==='object'?JSON.stringify(clean(x)):String(x)).join(' ')
    output=(output+message+'\n').slice(0,2000)
  }
  globalThis.console={log,warn:log,info:log,error:log}
  globalThis.__cwLine=n=>{line=n}
  globalThis.__cwStep=(n,values,note,depth)=>{
    line=n
    if(steps.length>=300) throw Error('Stopped at 300 steps. Check the loop or try a smaller input.')
    const vars=Object.create(null), refs=Object.create(null)
    for(const [name,value] of Object.entries(values).slice(-10)){
      if(value && typeof value==='object'){
        if(!identities.has(value))identities.set(value,next++)
        refs[name]=identities.get(value)
      }
      cost=0
      vars[name]=clean(value)
      if(JSON.stringify(vars[name]).length>900)vars[name]='[large value]'
    }
    steps.push({line,vars,refs,depth,note,output,scope:depth?'Call '+depth:'Main'})
  }
  globalThis.__cwRead=()=>{
    cost=0
    return JSON.stringify({steps,output,line,result:clean(globalThis.__cwAnswer,0,true)})
  }
}
function runOne(engine, source, call) {
  const vm=engine.newContext()
  const stop=Date.now()+1250
  vm.runtime.setMemoryLimit(24*1024*1024)
  vm.runtime.setMaxStackSize(768*1024)
  vm.runtime.setInterruptHandler(()=>Date.now()>stop)
  let record={steps:[],output:'',line:0,error:null}
  function run(code){
    const response=vm.evalCode(code,'project.js')
    if(response.error){
      const error=vm.dump(response.error)
      response.error.dispose()
      return {message:error?.message?(error.name||'Error')+': '+error.message:String(error)}
    }
    response.value.dispose()
    return null
  }
  try {
    const setup=run('('+installRecorder.toString()+')()')
    if(setup)throw Error(setup.message)
    const body=instrumentJS(source,call?'globalThis.__cwAnswer = ('+call+');':'')
    const error=run(body)
    vm.runtime.setInterruptHandler(()=>Date.now()>stop+250)
    const readout=vm.evalCode('__cwRead()')
    if(readout.error){readout.error.dispose();throw Error('Run stopped. Try fewer steps or a smaller input.')}
    const raw=vm.getString(readout.value)
    readout.value.dispose()
    record=JSON.parse(raw)
    if(error)record.error={line:(call&&error.message.includes('is not defined')&&error.message.includes(call.split('(')[0]))?0:record.line,message:error.message.slice(0,420)}
  } catch(error) {
    record.error={line:error.loc?.line||0,message:String(error.message).slice(0,400)}
  } finally {vm.dispose()}
  return record
}
const runtime=newQuickJSWASMModuleFromVariant(variant)
self.onmessage=async({data})=>{
  try {
    const engine=await runtime
    self.postMessage({type:'ready'})
    const results=data.calls.map(call=>runOne(engine,data.code,call))
    self.postMessage({type:'done',results})
  } catch(e){self.postMessage({type:'error',message:String(e.message).slice(0,400)})}
}
