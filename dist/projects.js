// Project work stays on the device. Each project and language gets its own file.
;(() => {
  const el = id => document.getElementById(id)
  const box = el('codeInput')
  const chapter = [...PROJECTS, {
    id:'lab',title:'Free play',level:'Sandbox',
    brief:'Try your own program. Print a value, call your functions and replay what happened in memory.',
    goal:'Explore any small Python or JavaScript program.', cases:[]
  }]
  const prefix='codeworld.projects.v2.'
  const displayLang = () => language==='py'?'Python':'JavaScript'
  let current=0, language=lang, runs=[], selected=0, position=0, mode=''
  let timer=null, controller=null, displayed=0, hints=0
  let drafts={}, savedHere=true
  let gameMap=el('map').onclick,gameHelp=el('help').onclick
  const active=()=>!el('workshop').hidden
  const task=()=>chapter[current]
  const key=()=>task().id+'.'+language
  function read(k){
    try{return localStorage.getItem(prefix+k)}catch{return null}
  }
  function write(k,v){
    try{localStorage.setItem(prefix+k,v);return true}catch{return false}
  }
  function remember(){
    drafts[key()]=box.value
    savedHere=write(key(),box.value)
    showSave()
  }
  function showSave(){
    const saved=savedHere&&read(key())===box.value
    el('draft').textContent=!box.value?'Blank file':saved?'Saved locally':'Session only'
    el('saveInfo').textContent=savedHere?'Drafts stay in this browser. Download a file to keep a copy.':'Storage is unavailable. Download your code to keep it.'
    el('download').disabled=!box.value
  }
  const done=(id,ext)=>read('passed.'+id+'.'+ext)==='1'
  const sig=()=>task().name+'('+task().params.join(', ')+')'
  const invocation=(p,c)=>p.name+'('+c.args.map(a=>JSON.stringify(a)).join(', ')+')'
  const fmt=value=>value===null?(language==='py'?'None':'null'):JSON.stringify(value)
  const safe=escapeText
  const word=()=>language==='py'?'print':'console.log'
  function showList(){
    const cards=chapter.map((p,i)=>{
      const progress=['py','js'].filter(ext=>done(p.id,ext)).map(ext=>ext==='py'?'Python':'JS')
      const earned=progress.length?'<small class="achieved">Passed in '+progress.join(' and ')+'</small>':''
      return '<button class="mission-row'+(i===current?' current':'')+'" data-task="'+i+'"><span class="num">'+(p.name?number(i+1):icon('code'))+'</span><span>'+safe(p.title)+'<small>'+safe(p.level)+' · '+safe(p.goal)+'</small>'+earned+'</span></button>'
    }).join('')
    showDialog('Choose a project',cards,'Build from scratch',true)
    popup.querySelectorAll('[data-task]').forEach(btn=>btn.onclick=()=>{
      popup.close()
      go(Number(btn.dataset.task))
    })
  }
  function projectHelp(){
    showDialog('Writing your own code',
      '<p>Start with a blank file. Use the exact function name and inputs in the brief. Give the answer back with <b>return</b>.</p>'+
      '<p><b>Run code</b> runs only what you write. Add a call to see your function in action, or choose <b>Check tests</b> to call it with the project inputs.</p>'+
      '<p>Select a test to see what went wrong. Use <b>Replay</b>, <b>Back</b> and <b>Step</b> to inspect each line. Names with the same object number point to the same item.</p>'+
      '<p>Open <b>Projects</b> for another brief or a free play file. Each language has a separate draft.</p>'+
      '<p class="sub">This workspace runs short, synchronous programs locally using CPython and QuickJS. There is a 300-step limit. Large values are shortened. Interactive input, browser APIs and external packages are unavailable. A language loads on its first run. Use Ctrl or Cmd + Enter to run your code.</p>'+
      '<button class="primary" id="startTyping">Start coding</button>')
    el('startTyping').onclick=()=>{popup.close();box.focus()}
  }
  function hint(){
    const p=task()
    if(!p.name)return projectHelp()
    hints=Math.min(p.hints.length,hints+1)
    const intro=language==='py'?'def '+sig()+':':'function '+sig()+' {'
    const tips=p.hints.slice(0,hints).map((tip,i)=>'<p><b>'+number(i+1)+'</b> &nbsp;'+safe(tip)+'</p>').join('')
    showDialog('Need a clue?', '<p>Write your function header, then put the steps inside it.</p><pre class="snippet">'+safe(intro)+(language==='py'?'\n    # Your steps go here':'\n  // Your steps go here\n}')+'</pre>'+tips+
      '<button id="anotherHint" class="primary">'+(hints===p.hints.length?'Back to my code':'Another hint')+'</button>',p.title)
    el('anotherHint').onclick=()=>{if(hints===p.hints.length){popup.close();box.focus()}else hint()}
  }
  function progress(){
    el('completed').hidden=!done(task().id,language)
    const count=PROJECTS.filter(p=>done(p.id,language)).length
    el('scoreText').textContent=count+' / '+PROJECTS.length
    el('score').setAttribute('aria-label',count+' projects completed in '+displayLang())
  }
  function showProject(){
    window.starHop?.stopWin()
    const p=task()
    el('projectCount').textContent=p.name?'Project '+number(current+1)+' of '+number(PROJECTS.length):'Free play'
    el('projectLevel').textContent=p.level
    el('projectTitle').textContent=p.title
    el('projectBrief').textContent=p.brief
    el('signature').textContent=p.name?sig():word()+'("Hello, Byte!")'
    el('specLabel').textContent=p.name?'Write this function':'Try a first line'
    el('exampleBox').hidden=!p.name
    el('example').textContent=p.name?invocation(p,p.cases[0])+' → '+fmt(p.cases[0].expected):''
    el('runChecks').hidden=!p.name
    el('showHints').hidden=!p.name
    el('langs').querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.lang===language)))
    box.setAttribute('aria-label','Your '+displayLang()+' code')
    box.placeholder=language==='py'?'# Write your Python here':'// Write your JavaScript here'
    box.value=drafts[key()]??read(key())??''
    box.scrollTop=0
    box.scrollLeft=0
    paintProject(el('projectArt'),p.id==='lab'?'tickets':p.id)
    hints=0
    progress()
    showSave()
    clearRun()
    lines()
  }
  function go(i){
    window.starHop?.hide()
    if(active())remember()
    cancel()
    pause()
    if(!active())render()
    current=i
    el('missions').hidden=true
    el('workshop').hidden=false
    el('studio').setAttribute('aria-pressed','true')
    el('map').setAttribute('aria-pressed','false')
    write('last',task().id)
    showProject()
    try{history.replaceState(null,'','#projects/'+task().id)}catch{}
    window.scrollTo(0,0)
  }
  function leave(){
    window.starHop?.stopWin()
    remember()
    cancel()
    el('workshop').hidden=true
    el('missions').hidden=false
    el('studio').setAttribute('aria-pressed','false')
    el('map').setAttribute('aria-pressed','true')
    try{history.replaceState(null,'','#missions')}catch{}
    render()
    save()
    window.scrollTo(0,0)
  }
  el('studio').onclick=()=>{
    if(active())return showList()
    const last=chapter.findIndex(p=>p.id===read('last'))
    go(Math.max(0,last))
  }
  el('map').onclick=()=>{if(active())leave();else gameMap()}
  el('help').onclick=()=>active()?projectHelp():gameHelp()
  el('choose').onclick=showList
  el('showHints').onclick=hint
  el('runnerHelp').onclick=projectHelp
  for(const ext of ['py','js']){
    const button=el(ext).cloneNode(true)
    button.id='projects-'+ext
    button.dataset.lang=ext
    button.onclick=()=>{
      if(language===ext)return
      remember()
      cancel()
      language=ext
      write('language',language)
      showProject()
    }
    el('langs').append(button)
  }

  // A transparent textarea keeps normal editing, undo, paste and mobile keyboards.
  function lines(){
    const count=Math.max(8,box.value.split('\n').length)
    el('lineNos').textContent=Array.from({length:count},(_,i)=>i+1).join('\n')
    syncView()
  }
  function syncView(){
    const lineHeight=parseFloat(getComputedStyle(box).lineHeight)
    el('lineNos').style.transform='translateY('+(-box.scrollTop)+'px)'
    const highlight=el('highlight')
    highlight.hidden=!displayed
    if(!displayed)return
    highlight.style.height=lineHeight+'px'
    highlight.style.top=(parseFloat(getComputedStyle(box).paddingTop)+(displayed-1)*lineHeight-box.scrollTop)+'px'
  }
  function mark(n,error=false){
    displayed=n
    el('highlight').classList.toggle('broken',error)
    if(n){
      const lh=parseFloat(getComputedStyle(box).lineHeight)
      const offset=(n-1)*lh
      if(offset<box.scrollTop||offset+lh+32>box.scrollTop+box.clientHeight){
        box.scrollTop=Math.max(0,offset-box.clientHeight*.4)
      }
    }
    syncView()
  }
  box.onscroll=syncView
  window.addEventListener('resize',()=>{if(active())syncView()})
  box.oninput=()=>{remember();cancel();clearRun();lines()}
  box.onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();execute(false);return}
    const indent=language==='py'?'    ':'  '
    const start=box.selectionStart
    if(e.key==='Tab'&&!e.shiftKey&&box.value.slice(box.selectionStart,box.selectionEnd).indexOf('\n')<0){
      e.preventDefault()
      box.setRangeText(indent,start,box.selectionEnd,'end')
      box.oninput()
    }
    if(e.key==='Enter'&&!e.shiftKey){
      const before=box.value.slice(0,start).split('\n').pop()
      const pad=before.match(/^\s*/)[0]+(before.trimEnd().endsWith(language==='py'?':':'{')?indent:'')
      if(!pad)return
      e.preventDefault()
      box.setRangeText('\n'+pad,start,box.selectionEnd,'end')
      box.oninput()
      const y=(box.value.slice(0,box.selectionStart).split('\n').length+1)*parseFloat(getComputedStyle(box).lineHeight)
      if(y>box.scrollTop+box.clientHeight)box.scrollTop=y-box.clientHeight
    }
  }
  el('download').onclick=()=>{
    const url=URL.createObjectURL(new Blob([box.value],{type:'text/plain;charset=utf-8'}))
    const anchor=document.createElement('a')
    anchor.download=(task().name||'codeworld')+'.'+language
    anchor.href=url
    anchor.click()
    setTimeout(()=>URL.revokeObjectURL(url),1500)
  }

  function stopReplay(){
    clearInterval(timer)
    timer=null
  }
  function busy(on){
    el('stopCode').hidden=!on
    el('execute').hidden=on
    el('runChecks').hidden=on||!task().name
  }
  function cancel(){
    stopReplay()
    if(controller)controller.abort()
    controller=null
    busy(false)
  }
  function message(title,detail='',tone=''){
    el('statusArea').className=tone
    el('statusArea').innerHTML='<b>'+safe(title)+'</b>'+(detail?'<p>'+safe(detail)+'</p>':'')
  }
  function clearRun(){
    window.starHop?.stopWin()
    runs=[]
    selected=0
    position=0
    mode=''
    mark(0)
    el('cases').hidden=true
    el('playback').hidden=true
    el('printed').textContent='—'
    el('scope').textContent=''
    message('Ready to trace',task().name?'Write your function, then use Check tests to see it work on different inputs.':'Run your code to see how values change.')
    el('variables').innerHTML='<div class="waitingArt"><img src="logo.svg" alt="" width="40" height="38"><span>Variable values will appear here.</span></div>'
  }
  function errorTip(error){
    const msg=error.message||''
    if(!error.line&&mode==='test'&&/not defined|not a function|is not callable/i.test(msg))return 'Define '+sig()+' using the exact name. Remember to return the answer.'
    if(/indent/i.test(msg))return 'Align the lines in the same block and indent the lines inside it.'
    if(/not defined|before initialization|unbound/i.test(msg))return 'Check the spelling of each name. Assign its value before using it.'
    if(/SyntaxError|unexpected|expected|unterminated/i.test(msg))return 'Check the punctuation on this line and the one above it. Look for a missing quote, bracket or '+(language==='py'?'colon.':'brace.')
    if(/index|out of range/i.test(msg))return 'Positions start at 0. The last position is one less than the length.'
    if(/TypeError/i.test(msg))return 'Check the types of the values on this line. A string and a number may look alike.'
    if(/zero/i.test(msg))return 'Check that the divisor is not zero before dividing.'
    return 'Trace back through the earlier steps, edit your code, then run it again.'
  }
  function matches(record,i){
    return !record.error && JSON.stringify(record.result)===JSON.stringify(task().cases[i].expected)
  }
  function inspectCase(i){
    stopReplay()
    selected=i
    const record=runs[i]
    const test=mode==='test'
    const label=test?invocation(task(),task().cases[i]):''
    el('cases').hidden=!test
    if(test){
      const count=runs.filter(matches).length
      el('cases').innerHTML='<div class="testTabs" aria-label="Test cases">'+runs.map((run,k)=>
        '<button data-case="'+k+'" class="'+(matches(run,k)?'good':'bad')+'" aria-label="Test '+(k+1)+(matches(run,k)?' passed':' failed')+'" aria-pressed="'+(k===i)+'">'+(k+1)+(matches(run,k)?' ✓':' ×')+'</button>').join('')+'</div><div class="testCount">'+count+' of '+runs.length+' passed</div>'
      el('cases').querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>inspectCase(+b.dataset.case))
    }
    if(record.error){
      const e=record.error
      message((e.line?'Line '+e.line+' · ':'')+e.message,(label?label+' · ':'')+errorTip(e),'issue')
      if(e.line){
        const edit=document.createElement('button')
        edit.className='editIssue'
        edit.textContent='Edit line '+e.line
        edit.onclick=()=>{
          const text=box.value.split('\n')
          const start=text.slice(0,e.line-1).join('\n').length+(e.line>1?1:0)
          box.focus()
          box.setSelectionRange(start,start+(text[e.line-1]?.length||0))
          mark(e.line,true)
        }
        el('statusArea').append(edit)
      }
    }else if(test){
      const ok=matches(record,i),every=runs.every(matches)
      const detail=ok?(every?task().why:'This input works. Open a marked test to compare its values.'):
        'Expected '+fmt(task().cases[i].expected)+' but got '+fmt(record.result)+'. '+(record.result==null||record.result==='undefined'?'Return the answer from your function.':'Replay this input and check where the values change.')
      message(label+(ok?' → '+fmt(record.result):''),detail,ok?'correct':'issue')
      if(every){
        const next=document.createElement('button')
        next.className='editIssue'
        next.textContent=current<PROJECTS.length-1?'Next project':'Choose a project'
        next.onclick=()=>current<PROJECTS.length-1?go(current+1):showList()
        el('statusArea').append(next)
      }
    }else{
      message('Run complete',record.output?'Replay the steps to see how the output was made.':task().name?'To call your function with a test input, choose Check tests.':'Use '+word()+' to display a value.','correct')
    }
    const last=record.steps.at(-1)
    if(record.error?.line && last?.line!==record.error.line){
      record.steps.push({line:record.error.line,vars:last?.vars||{},refs:last?.refs||{},note:'Execution stopped here. '+record.error.message,output:record.output,scope:last?.scope||'Main',depth:last?.depth||0})
    }
    position=record.steps.length-1
    showFrame()
  }
  function showFrame(){
    const record=runs[selected]
    const steps=record.steps,step=steps[position]
    const previous=steps[position-1]?.vars||{}
    const last=position===steps.length-1
    mark(step?.line||0,last&&!!record.error?.line)
    el('printed').textContent=(last?record.output:step?.output)||'—'
    el('playback').hidden=!step
    el('scope').textContent=step?.depth?(step.scope||'Function')+' · depth '+step.depth:step?'Main':''
    if(!step){
      el('variables').innerHTML='<div class="waitingArt">No lines to replay yet.</div>'
      return
    }
    const seen=new Set()
    let html='<div class="stepNote"><span>Line '+Number(step.line)+'</span>'+safe(step.note)+'</div>'
    for(const [name,value] of Object.entries(step.vars)){
      const ref=step.refs?.[name]
      const shared=ref&&seen.has(ref)
      if(ref)seen.add(ref)
      const before=previous[name]
      const change=JSON.stringify(before)!==JSON.stringify(value)
      const label=ref?'<small>Object '+Number(ref)+'</small>':''
      html+='<div class="binding'+(change?' changed':'')+'"><div class="bindLabel">'+safe(name)+label+'</div>'
      if(shared)html+='<span class="aliasTag">Shares object '+Number(ref)+'</span>'
      else if(value!==null&&typeof value==='object'){
        const items=Object.entries(value)
        html+='<div class="arrayItems">'+(items.map(([k,v])=>'<span class="'+(JSON.stringify(before?.[k])!==JSON.stringify(v)?'updated':'')+'"><small>'+safe(k)+'</small>'+safe(fmt(v))+'</span>').join('')||'<span>Empty</span>')+'</div>'
      }else{
        const old=change&&before!==undefined?'<s>'+safe(fmt(before))+'</s> ':''
        html+='<code>'+old+safe(fmt(value))+'</code>'
      }
      html+='</div>'
    }
    if(Object.keys(step.vars).length===0)html+='<span class="noValues">No named values on this step.</span>'
    el('variables').innerHTML=html
    el('tracePosition').textContent='Step '+(position+1)+' of '+steps.length
    el('traceBar').max=steps.length
    el('traceBar').value=position+1
    el('traceBar').style.setProperty('--at',100*(position+1)/steps.length+'%')
    el('previousStep').disabled=!position
    el('nextStep').disabled=last
    el('watch').disabled=steps.length===1
    el('watch').innerHTML=timer?icon('pause')+'Pause':last?icon('restart')+'Replay':icon('play')+'Play'
  }
  function moveTo(n){
    stopReplay()
    position=Math.min(Math.max(0,n),runs[selected].steps.length-1)
    showFrame()
  }
  el('traceBar').oninput=()=>moveTo(Number(el('traceBar').value)-1)
  el('previousStep').onclick=()=>moveTo(position-1)
  el('nextStep').onclick=()=>moveTo(position+1)
  el('watch').onclick=()=>{
    if(timer){stopReplay();showFrame();return}
    const end=runs[selected].steps.length-1
    if(position===end)position=0
    timer=setInterval(()=>{
      if(++position>=end)stopReplay()
      showFrame()
    },1050)
    showFrame()
  }
  async function execute(check){
    const code=box.value
    cancel()
    clearRun()
    if(!code.trim()){
      message('Start with a line of code',task().name?'Define '+sig()+'. Open Hints to see how to write the first line.':'Try '+word()+'("Hello, Byte!")')
      box.focus()
      return
    }
    const job=new AbortController()
    controller=job
    mode=check?'test':'script'
    const calls=check?task().cases.map(c=>invocation(task(),c)):['']
    busy(true)
    message('Preparing '+displayLang()+'…','The first run loads the language on this device.')
    if(matchMedia('(max-width: 760px)').matches)el('execute').parentElement.scrollIntoView({block:'start'})
    try{
      const results=await CodeworldRunner.run(language,code,calls,()=>{
        if(controller===job)message(check?'Checking your solution…':'Running your code…')
      },job.signal)
      if(controller!==job)return
      runs=results
      if(check&&runs.every(matches)){
        write('passed.'+key(),'1')
        progress()
        beep(840,.2)
      }
      const first=check?runs.findIndex((r,i)=>!matches(r,i)):0
      inspectCase(Math.max(0,first))
      if(check&&first===-1)window.starHop?.winProject(task().id)
    }catch(e){
      if(controller===job)message('Run stopped',e.message,'issue')
    }finally{
      if(controller===job){controller=null;busy(false)}
    }
  }
  el('stopCode').onclick=()=>{cancel();message('Stopped','Edit the code and try again.')}
  el('execute').onclick=()=>execute(false)
  el('runChecks').onclick=()=>execute(true)
  function fromLink(){
    if(location.hash.startsWith('#projects')){
      language=read('language')||lang
      if(!['py','js'].includes(language))language='py'
      const id=location.hash.split('/')[1]||read('last')
      go(Math.max(0,chapter.findIndex(p=>p.id===id)))
    } else if(active()&&location.hash==='#missions')leave()
  }
  window.codeProjects={leave,active,hasWin:()=>PROJECTS.some(p=>done(p.id,'py')||done(p.id,'js'))}
  window.addEventListener('hashchange',fromLink)
  fromLink()
})()
