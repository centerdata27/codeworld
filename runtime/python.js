// Boot CPython from the embedded standard library and WASM. No network or stdin.
function bytes(encoded){
  const raw=atob(encoded)
  const arr=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)arr[i]=raw.charCodeAt(i)
  return arr
}
self.fetch=async url=>{
  const file=String(url).split('/').pop()
  if(!Object.hasOwn(pythonFiles,file))throw Error('Network access is disabled in projects.')
  const type=file.endsWith('wasm')?'application/wasm':'application/zip'
  const result=new Response(bytes(pythonFiles[file]),{headers:{'Content-Type':type}})
  delete pythonFiles[file]
  return result
}
self.onmessage=async({data})=>{
  try{
    const py=await loadPyodide({
      indexURL:'https://codeworld.invalid/local/',
      lockFileContents:pythonLock,
      jsglobals:Object.create(null),
      stdout:()=>{},stderr:()=>{},stdin:()=>null
    })
    py.runPython(recorder+'\nimport json as _json\ndef _start(src, expr):\n    return _json.dumps(trace_code(src, expr), allow_nan=False)\n')
    const trace=py.globals.get('_start')
    self.postMessage({type:'ready'})
    const results=data.calls.map(call=>JSON.parse(trace(data.code,call)))
    trace.destroy()
    self.postMessage({type:'done',results})
  }catch(error){
    self.postMessage({type:'error',message:String(error.message).slice(-450)})
  }
}
