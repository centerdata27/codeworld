// Each run uses a disposable worker in a separate frame with no same-origin access.
// Language assets are loaded only when requested. No learner code is sent to a server.
const CodeworldRunner=(()=>{
  const engines=new Map()
  async function loadEngine(language) {
    if (engines.has(language))return engines.get(language)
    let bytes
    if (window.packedEngines) {
      const binary=atob(window.packedEngines[language])
      bytes=new Uint8Array(binary.length)
      for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
    } else {
      const file=await fetch('runners/'+language+'.bin')
      if(!file.ok)throw Error('Could not load the language. Check the connection or use the offline edition.')
      bytes=new Uint8Array(await file.arrayBuffer())
    }
    if(bytes[0]===31&&bytes[1]===139){
      if(!window.DecompressionStream)throw Error('Use a current browser with WebAssembly and gzip support.')
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      bytes=new Uint8Array(await new Response(stream).arrayBuffer())
    }
    if(bytes.length<100000 || bytes[0]===60) throw Error('The language files could not load. Reopen the game or use the offline edition.')
    engines.set(language,bytes)
    return bytes
  }

  function isolatedRunner() {
    window.onmessage=event=>{
      if(event.source!==parent||!event.ports[0])return
      const port=event.ports[0]
      window.onmessage=null
      try {
        port.postMessage({type:'boot'})
        const url=URL.createObjectURL(new Blob([event.data.engine],{type:'text/javascript'}))
        const worker=new Worker(url)
        function stop(){worker.terminate();URL.revokeObjectURL(url)}
        port.onmessage=()=>stop()
        worker.onerror=()=>{
          port.postMessage({type:'error',message:'The language engine could not start. Use a current browser with WebAssembly.'})
          stop()
        }
        worker.onmessage=event=>{
          port.postMessage(event.data)
          if(event.data.type!=='ready')stop()
        }
        worker.postMessage(event.data.job)
      } catch(error) {port.postMessage({type:'error',message:'Code execution is blocked here. Open the offline edition in your browser.'})}
    }
  }
  function run(language,code,calls,onStart,signal) {
    return new Promise((resolve,reject)=>{
      const frame=document.createElement('iframe')
      const channel=new MessageChannel()
      frame.hidden=true
      frame.title='Isolated code runner'
      frame.setAttribute('sandbox','allow-scripts')
      frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\' blob:; worker-src blob:; connect-src \'none\'"><script>('+isolatedRunner.toString()+')()<\/script>'
      let timer,closed=false
      function finish(error,result){
        if(closed)return
        closed=true
        clearTimeout(timer)
        channel.port1.postMessage('stop')
        channel.port1.close()
        frame.remove()
        if(error)reject(error)
        else resolve(result)
      }
      function limit(ms,message){
        clearTimeout(timer)
        timer=setTimeout(()=>finish(Error(message)),ms)
      }
      signal.addEventListener('abort',()=>finish(Error('Stopped. Edit your code and try again.')),{once:true})
      limit(90000,'Loading took too long. Check your connection or open the offline edition.')
      loadEngine(language).then(engine=>{
        if(closed)return
        limit(10000,'This page could not start a private code runner. Try the offline edition in a current browser.')
        channel.port1.onmessage=event=>{
          const response=event.data
          if(response.type==='boot'){
            limit(60000,'The language engine took too long to start. Close other tabs and try again.')
          }else if(response.type==='ready'){
            onStart()
            limit(6500,'Run stopped after 6 seconds. Check whether a loop keeps going forever.')
          } else if(response.type==='done'&&Array.isArray(response.results))finish(null,response.results)
          else finish(Error(response.message||'Could not complete this run.'))
        }
        frame.onload=()=>{
          if(!closed)frame.contentWindow.postMessage({engine,job:{code,calls}},'*',[channel.port2])
        }
        document.body.append(frame)
      }).catch(error=>finish(error))
    })
  }
  return {run}
})()
