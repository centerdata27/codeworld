// Codeworld. A step is a snapshot from a lesson, including the line that just ran.
const $ = id => document.getElementById(id)
const icons = {
  pad:'<path d="M8 6h8q4 0 5 6l1 5q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-5q1-6 5-6Z"/><path d="M6 11h4M8 9v4m7-1h.1m2.9-2h.1"/>',
  folder:'<path d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM4 10h16"/>',
  bulb:'<path d="M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  stop:'<rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor"/>',
  code:'<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>',
  scan:'<path d="M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4M3 16v4q0 1 1 1h4m8 0h4q1 0 1-1v-4M2 12h20"/><path d="M8 9V7h8v2m-8 6v2h8v-2"/>',
  terminal:'<path d="m4 6 6 6-6 6m9-1h7"/>',
  back:'<path d="M5 5v14"/><path d="M19 5 9 12l10 7Z" fill="currentColor"/>',
  step:'<path d="M19 5v14"/><path d="m5 5 10 7-10 7Z" fill="currentColor"/>',
  play:'<path d="M6 4v16l13-8Z" fill="currentColor"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  restart:'<path d="M3 4v6h6M3 10a9 9 0 1 1 .8 6"/>',
  map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17"/>',
  star:'<path d="m12 2 3.05 6.3L22 9.4l-5 4.85L18.2 21 12 17.7 5.8 21 7 14.25 2 9.4l6.95-1.1Z" fill="currentColor"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3h.01"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.2"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  check:'<path d="m4 13 5 5L20 6"/>'
}
function icon(name) {
  return '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+icons[name]+'</svg>'
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const escapeText = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const stages = ['Beginner','Builder','Advanced','Expert']
const missions = [...lessons, ...BUILDER, ...ADVANCED, ...EXPERT, rescue]
const popup = $('popup')
const savedKey = 'codeworld.xray.v1'
let saved = {}
try {saved = JSON.parse(localStorage.getItem(savedKey)) || {}} catch {}
const stars = new Set(Array.isArray(saved.stars)?saved.stars:[])
const solved = new Set(Array.isArray(saved.solved)?saved.solved:[])
let index = Number.isInteger(saved.index) && missions[saved.index] ? saved.index : 0
let lang = saved.lang==='js' ? 'js' : 'py'
let values = lessons.map((item,i)=>TRACES[i].some(t=>t.n===saved.values?.[i])?saved.values[i]:item.initial)
let sound = saved.sound===true
let at = 1
let timer = null
let rate = 1
let audio
let answers = Array.isArray(saved.answers) ? saved.answers : ['','','']
let attempt = null
const lesson = () => missions[index]
const stage = () => Math.floor(index/5)
const number = n => String(n).padStart(2,'0')
function trace() {
  if (index<5) return TRACES[index].find(data=>data.n===values[index])
  if (index===19 && attempt) return attempt
  return lesson()
}
function save() {
  const state = {stars:[...stars],solved:[...solved],index,lang,values,sound,answers}
  try { localStorage.setItem(savedKey,JSON.stringify(state)) } catch {}
  if ($('missions').hidden) return
  $('scoreText').textContent = stars.size+' / '+missions.length
  $('score').setAttribute('aria-label',stars.size+' of '+missions.length+' stars earned')
}
function beep(freq=580,seconds=.1) {
  if (!sound) return
  try {
    if(!audio) audio = new AudioContext()
    const wave=audio.createOscillator(), volume=audio.createGain()
    wave.type='triangle'
    wave.frequency.value=freq
    wave.connect(volume)
    volume.connect(audio.destination)
    volume.gain.setValueAtTime(.09,audio.currentTime)
    volume.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+seconds)
    wave.start()
    wave.stop(audio.currentTime+seconds)
  } catch {}
}
function speaker() {
  $('sound').innerHTML=icon(sound?'sound':'mute')
  $('sound').title=sound?'Turn sound off':'Turn sound on'
  $('sound').setAttribute('aria-label',$('sound').title)
}
$('sound').onclick=()=>{sound=!sound;speaker();save();beep()}
speaker()

// Render code as text tokens. A highlighted number lets the player change an input.
function formatLine(line, editable) {
  const tokens=line.match(/"[^"]*"|'[^']*'|[a-zA-Z_][a-zA-Z_0-9]*|[0-9]+|[^a-zA-Z0-9_'"]+|./g) || []
  let lastNumber=tokens.findLastIndex(word=>/^[0-9]+$/.test(word))
  return tokens.map((word,i)=>{
    let color=''
    if(editable && i===lastNumber){
      return '<button type="button" class="literal" title="Change this number" aria-label="Change '+lesson().input.toLowerCase()+', now '+word+'">'+word+icon('down')+'</button>'
    }
    if (/^[0-9]+$/.test(word)) color='num'
    if (['let','if','else','while','function','def','return','for','in','of','break','const','True','False','true','false','and','or','not','continue'].includes(word)) color='kw'
    if (['print','console','log','charge','range','len','push','pop','append','shift','min','max','floor','Math'].includes(word)) color='fn'
    if (['power','pack','cells','stack','route'].includes(word)) color='var1'
    if (['boost','backup','result','x','delta'].includes(word)) color='var2'
    if (word.startsWith('"')||word.startsWith("'")) color='num'
    return color?'<span class="'+color+'">'+escapeText(word)+'</span>':escapeText(word)
  }).join('')
}
function showCode(data,step) {
  const lines=data[lang]
  $('source').innerHTML=lines.map((line,i)=>{
    const active = step && step[lang]===i+1
    const skip = index===1 && at>=3 && !data.steps[2].pass && i===3
    const html = formatLine(line,index<5 && i+1===lesson().line)
    return '<span class="line'+(active?' hot':'')+(skip?' skipped':'')+'" '+(active?'aria-current="step"':'')+'><span class="ln">'+(i+1)+'</span><span class="src">'+html+'</span></span>'
  }).join('')
  const edit=$('source').querySelector('.literal')
  if(edit) edit.onclick=editNumber
  $('output').textContent=step?.out??'—'
  $('output').className=step?.out==null?'waiting':''
  $('source').setAttribute('aria-label',(lang==='py'?'Python':'JavaScript')+' lesson')
}

// A memory chip is a name and its current value. The faded old number is history.
function chip(name,value,before,alternate,animate) {
  const empty=value===undefined
  const changed=before!==value && !empty
  const old=before!==undefined && changed?'<span class="old">'+before+'</span><span class="delta">→</span>':''
  return '<div class="bank'+(alternate?' alt':'')+(empty?' inactive':'')+(changed?' active':'')+'">'+
    '<span class="label">'+name+'</span><div class="slot">'+old+
    '<span class="'+(animate&&changed?'change':'')+'">'+(value??'–')+'</span></div>'+
    '<span class="type">'+(empty?'Not set':lang==='py'?'int':'number')+'</span></div>'
}
function references(step) {
  if (!step) return '<span class="muted">No values yet</span>'
  const shared = !!step.vars.backup
  return '<div class="refs"><div class="names"><span class="var1">pack</span>'+
    (shared?'<span class="var2">backup</span>':'')+'</div>'+
    '<svg viewBox="0 0 62 72" fill="none" stroke-width="2" aria-hidden="true"><path d="M0 '+(shared?16:36)+' H18 L38 36 H59" stroke="#75ebcb"/>'+
    (shared?'<path d="M0 56 H18 L38 36 H59" stroke="#b5baff"/>':'')+
    '<circle cx="58" cy="36" r="4" fill="#75ebcb"/></svg>'+
    '<div class="list"><small>One '+(lang==='py'?'list':'array')+'</small><div class="array">'+step.vars.pack.map((item,i)=>'<div><small>['+i+']</small>'+item+'</div>').join('')+'</div></div></div>'
}
function showValue(value) {
  if (value===null) return lang==='py'?'None':'null'
  if(typeof value==='boolean'&&lang==='py')return value?'True':'False'
  return JSON.stringify(value)
}
function group(title,vars,old={},local=false) {
  const contents=Object.entries(vars).map(([name,value])=>{
    const changed=JSON.stringify(value)!==JSON.stringify(old[name])
    if (value && typeof value==='object') {
      const cells=Object.entries(value).map(([key,entry])=>{
        const updated=JSON.stringify(old[name]?.[key])!==JSON.stringify(entry)
        return '<span class="cell'+(updated?' fresh':'')+'"><small>'+escapeText(key)+'</small>'+escapeText(showValue(entry))+'</span>'
      }).join('')
      return '<div class="collection"><code>'+escapeText(name)+'</code>'+(cells||'<small>empty</small>')+'</div>'
    }
    const previous=(changed&&old[name]!==undefined&&!Array.isArray(value)&&typeof value!=='object')?'<span class="was">'+escapeText(showValue(old[name]))+'</span> ':''
    return '<code class="'+(changed?'updated':'')+'">'+escapeText(name)+' = '+previous+escapeText(showValue(value))+'</code>'
  }).join('')
  return '<div class="scopeRow'+(local?' local':'')+'"><small>'+title+'</small>'+contents+'</div>'
}
function memory(data,step,animate) {
  const prev=data.steps[at-2]||{}
  const vars=step?.vars||{}
  let html=''
  if(index<3){
    html=chip('power',vars.power,prev.vars?.power,false,animate)
    if(index===0) html+=chip('boost',vars.boost,prev.vars?.boost,true,animate)
    if(step?.id==='test'){
      html+='<div class="chipTest">'+vars.power+(index===1?' ≥ 5':' &lt; '+data.n)+'<strong class="'+(step.pass?'':'false')+'">'+(step.pass?'Yes':'No')+'</strong></div>'
    }
  } else if (index===3) html=references(step)
  else if(!step) html='<span class="muted">No values yet</span>'
  else {
    html='<div class="scope">'
    if(index===4) html+='<div class="fnTitle">'+icon('code')+' charge(x) · '+(step.locals?'in use':'ready')+'</div>'
    if(index===9||index===14) html+='<div class="fnTitle">'+icon("code")+(index===9?"spend(power, cost)":"ways(n)")+" · "+(step.locals?"in use":"ready")+"</div>"
    if(Object.keys(vars).length)html+=group('Main',vars,prev.vars)
    if(step.frames?.length){
      for(const [i,frame] of step.frames.entries())html+=group('Call '+(i+1),frame,prev.frames?.[i],true)
    } else if(step.locals)html+=group(index===4?'charge':'Inside function',step.locals,prev.locals,true)
    if(step.returned!==undefined)html+='<div class="returning">Returning '+escapeText(step.returned)+'</div>'
    if(step.pass!==undefined) html+='<div class="returning">Condition · '+(step.pass?'true':'false')+'</div>'
    html+='</div>'
  }
  $('memory').innerHTML=html
}
function render(animate=false) {
  const data=trace(), item=lesson(), step=data.steps[at-1], end=at===data.steps.length
  const power=index<5?(step?.vars?.power??step?.vars?.pack?.[0]??0):Math.ceil(at*5/data.steps.length)
  $('py').setAttribute('aria-pressed',lang==='py')
  $('js').setAttribute('aria-pressed',lang==='js')
  $('kicker').innerHTML='Mission '+number(index+1)+'<span class="marker"></span><span class="topic">'+escapeText(item.topic)+'</span>'
  $('title').textContent=item.title
  $('objective').textContent=item.goal
  const gauge=Math.max(0,Math.min(5,power))
  $("build").hidden=index<10
  $("build").textContent=index===19?"Edit code":index<15?"Fix code":"Build"
  $("gauge").classList.toggle("later",index>=5)
  $("source").classList.toggle("long",data[lang].length>7)
  $('gauge').setAttribute('aria-valuenow',gauge)
  $('gauge').setAttribute('aria-label',index<3||index===4?'Battery charge':index===3?'First battery':'Mission progress in fifths')
  $('charge').textContent=gauge+' / 5'
  Array.from($('bars').children).forEach((bar,i)=>bar.classList.toggle('on',i<gauge))
  world(index,gauge,animate&&['add','edit','store','spend'].includes(step?.id)?step.id:null)
  showCode(data,step)
  memory(data,step,animate)
  $('explanation').innerHTML=step?.note?escapeText(step.note):explain(index,data,step,lang)
  $('stepLabel').textContent='Step '+at+' of '+data.steps.length
  $('time').max=data.steps.length
  $('time').value=at
  $('time').style.setProperty('--at',(at/data.steps.length*100)+'%')
  $('back').disabled=!at
  $('restart').disabled=!at
  $('step').classList.toggle('win',end)
  $('step').innerHTML=end?icon('star')+'Quiz':icon('step')+'Step'
  $('step').title=end?'Answer a question to earn a star':'Run the next line'
  $('play').innerHTML=timer?icon('pause')+'Pause':end?icon('restart')+'Replay':icon('play')+'Run'
  $('speed').textContent=rate+'×'
}
function pause() {
  if(timer) clearInterval(timer)
  timer=null
}
function seek(position,effect=false){
  pause()
  at=Math.max(0,Math.min(trace().steps.length,position))
  render(effect)
  if(effect) beep(440+at*30)
}
function play() {
  if(timer) {pause();render();return}
  if(at===trace().steps.length) at=0
  timer=setInterval(()=>{
    at++
    const end=at===trace().steps.length
    if(end) pause()
    render(true)
    beep(end?910:530)
  },1550/rate)
  render()
}
$('play').onclick=play
$('speed').onclick=()=>{
  const rates=[0.5,1,1.5,2]
  rate=rates[(rates.indexOf(rate)+1)%rates.length]
  if(timer){pause();play()}else render()
}
$('back').onclick=()=>seek(at-1)
$('restart').onclick=()=>seek(0)
$('step').onclick=()=>at===trace().steps.length?quiz():seek(at+1,true)
$('time').oninput=()=>seek(Number($('time').value))
for(const language of ['py','js']) $(language).onclick=()=>{
  lang=language
  render()
  save()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){pause();render()}})
document.addEventListener('keydown',event=>{
  if ($('missions').hidden||popup.open||event.altKey||event.ctrlKey||event.metaKey||event.target.tagName==='INPUT')return
  if(event.key==='ArrowRight'){event.preventDefault();$('step').click()}
  if(event.key==='ArrowLeft'){event.preventDefault();$('back').click()}
  if(event.key===' '&&event.target===document.body){event.preventDefault();play()}
})

// Navigation and challenges. Every mission is open so players can revisit any topic.
function showDialog(title,body,category='',wide=false) {
  if(timer){pause();render()}
  popup.classList.toggle('wide',wide)
  $('dialogBody').innerHTML=(category?'<div class="kicker">'+escapeText(category)+'</div>':'')+
    '<h2 id="dialogTitle">'+escapeText(title)+'</h2>'+body
  if(!popup.open)popup.showModal()
  popup.scrollTop=0
}
$('close').onclick=()=>popup.close()
popup.addEventListener('click',e=>{
  const b=popup.getBoundingClientRect()
  if(e.target===popup&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))popup.close()
})
function help() {
  showDialog('How to play',
    '<p><b>Step</b> runs one instruction. The green line shows what just ran. <b>Run</b> plays the whole lesson.</p>'+
    '<p><b>Memory X-ray</b> shows the values names hold. Compare them with what the program prints in Output.</p>'+
    '<p>Change a gold number, switch languages or move the timeline back to see what caused a change.</p>'+
    '<p>Finish a run and take the <b>Quiz</b> to earn a star. Find all four stages in Missions.</p>'+
    '<p class="sub">Keyboard controls include the left and right keys to step and Space to play when the page is focused. Stars are saved on this device when browser storage is available.</p>'+
    '<button class="primary" id="resume">Got it</button>')
  $('resume').onclick=()=>popup.close()
}
$('help').onclick=help
$('info').onclick=()=>{
  showDialog('Reading the X-ray',
    '<p>Each snapshot shows <b>named values</b> after the highlighted step. A crossed-out value shows what changed. “Not set” means a value hasn’t been assigned yet.</p>'+
    '<p>Python calls a whole number an <b>int</b>. JavaScript uses <b>number</b> for the numbers in these lessons.</p>'+
    '<p>Inside a function, <b>local</b> names belong to that call. When it returns, its caller gets the result.</p>'+
    '<p class="sub">The guided lessons replay Python and JavaScript runs. The final project calculates your expressions locally. The diagram leaves out raw memory addresses and interpreter internals.</p>'+
    '<button class="primary" id="resume">Back to the game</button>')
  $('resume').onclick=()=>popup.close()
}
function editNumber(){
  const item=lesson()
  showDialog(item.input,'<p>Change the number on line '+item.line+' and replay the mission.</p><div class="choices">'+
    TRACES[index].map(t=>'<button data-value="'+t.n+'" aria-pressed="'+(values[index]===t.n)+'">'+t.n+'</button>').join('')+'</div>','Try a different value')
  popup.querySelectorAll('[data-value]').forEach(button=>button.onclick=()=>{
    values[index]=Number(button.dataset.value)
    popup.close()
    save()
    seek(1)
  })
}
function openMission(i) {
  if(popup.open)popup.close()
  index=i
  attempt=null
  if(index===19 && answers.every(Boolean)) {
    try {attempt=grade(answers).data} catch {}
  }
  seek(1)
  save()
  window.scrollTo(0,0)
  if(index===19 && !solved.has(index))project()
  else if(lesson().puzzle && !solved.has(index))puzzle()
}
function map(chapter=stage()) {
  const stageNotes=[
    'Follow each line and experiment with values.',
    'Predict what changes when the inputs change.',
    'Find bugs and trace more complex programs.',
    'Complete algorithms and build your own solution.'
  ]
  let nav=stages.map((name,i)=>'<button class="chapter" data-stage="'+i+'" aria-pressed="'+(chapter===i)+'">'+name+'</button>').join('')
  let rows=''
  for(let i=5*chapter;i<5*chapter+5;i++){
    const item=missions[i]
    rows+='<button data-mission="'+i+'" class="mission-row'+(index===i?' current':'')+'"><span class="num">'+number(i+1)+'</span><span>'+escapeText(item.title)+'<small>'+escapeText(item.topic)+'</small></span>'+
      (stars.has(i)?'<span class="star" aria-label="Star earned">'+icon('star')+'</span>':'')+'</button>'
  }
  showDialog('Missions','<div class="stages">'+nav+'</div><p>'+stageNotes[chapter]+'</p>'+rows,'Your path · '+stars.size+' of 20 stars',true)
  popup.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>map(+b.dataset.stage))
  popup.querySelectorAll('[data-mission]').forEach(b=>b.onclick=()=>openMission(+b.dataset.mission))
}
$('map').onclick=()=>map()

function quiz(){
  if(index===19 && !attempt?.passed) return project()
  if(lesson().puzzle && !solved.has(index))return puzzle(0,true)
  const item=lesson()
  showDialog('Earn your star','<p>'+escapeText(item.test)+'</p><div class="choices quiz">'+item.choices.map((c,i)=>'<button data-choice="'+i+'">'+escapeText(c)+'</button>').join('')+'</div><p id="feedback" role="status"></p><div id="reward"></div>',
    stages[stage()]+' · Mission '+number(index+1))
  popup.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
    if(+b.dataset.choice!==item.correct){
      b.disabled=true
      b.classList.add('tried')
      $('feedback').textContent='Try again. '+item.hint
      beep(215)
      return
    }
    stars.add(index)
    save()
    beep(790)
    setTimeout(()=>beep(1080,.22),130)
    $('dialogTitle').textContent='Star earned!'
    popup.querySelectorAll('[data-choice]').forEach(el=>{el.disabled=true})
    b.setAttribute('aria-pressed','true')
    $('feedback').textContent=item.why
    $('feedback').className='good'
    const complete=stars.size===missions.length
    const next=complete?0:missions.findIndex((m,i)=>!stars.has(i)&&i>index)
    const dest=next<0?missions.findIndex((m,i)=>!stars.has(i)):next
    const stageDone=missions.slice(stage()*5,stage()*5+5).every((m,i)=>stars.has(stage()*5+i))
    $('reward').innerHTML=(complete?'<p>You earned all 20 stars! Try a new route in the final project or revisit a mission in the other language.</p>':stageDone?'<p>'+stages[stage()]+' complete. All five stars earned!</p>':'')+
      '<button id="next" class="primary">'+(complete?'Review missions':'Next mission · '+escapeText(missions[dest].title))+'</button>'
    $('next').onclick=()=>complete?map():openMission(dest)
    window.starHop?.winMission()
    $('next').focus()
  })
}
function puzzle(part=0,thenQuiz=false) {
  const data=lesson(), item=data.puzzle[part]
  const right=data[lang][item[lang]-1].trim()
  const wrong=lang==='py'?item.wrongPy:item.wrongJs
  const options=wrong.slice()
  const correct=(index+part+1)%3
  options.splice(correct,0,right)
  const program=data[lang].map((line,i)=>{
    const missing=data.puzzle.slice(part).some(p=>p[lang]===i+1)
    const gap=line.slice(0,line.length-line.trimStart().length)+'________'
    return '<span class="'+(i+1===item[lang]?'focusLine':'')+'">'+escapeText(missing?gap:line)+'</span>'
  }).join('')
  showDialog(data.title,'<p>'+escapeText(item.task)+'</p><pre class="snippet">'+program+'</pre><div class="codeChoices">'+
    options.map((option,i)=>'<button data-line="'+i+'">'+escapeText(option.trim())+'</button>').join('')+
    '</div><p id="feedback" role="status"></p><button class="study" id="study">Study the code first</button>',
    (index<15?'Fix the code':'Build the code')+' · '+(part+1)+' of '+data.puzzle.length,true)
  popup.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{
    if(+b.dataset.line!==correct){
      b.disabled=true
      $('feedback').textContent=item.hint
      beep(240)
      return
    }
    beep(895)
    if(part+1<data.puzzle.length) return puzzle(part+1,thenQuiz)
    solved.add(index)
    save()
    if(thenQuiz)quiz()
    else {popup.close();seek(1)}
  })
  $('study').onclick=()=>popup.close()
}
function project() {
  showDialog('Rescue route',
    '<p>Write three expressions to find the <b>least starting energy</b> that keeps Byte at or above zero. Each stop adds or takes energy.</p>'+
    '<p class="sub">For [−2, 1, −3, 4], Byte needs 4. Follow the running total from zero and track how far below zero it goes.</p>'+
    '<div class="projectCode" id="projectCode"></div>'+
    '<p class="sub">Use charge, delta, low, whole numbers, +, −, &lt;, &gt;, &lt;= or &gt;=. Try a hint if you get stuck.</p>'+
    '<div id="testReport" role="status"></div><div class="projectActions"><button id="hint" class="secondary">Hint</button><button id="testIt" class="primary">Run tests</button></div><button id="study" class="study">Study a working example</button>',
    'Final project · '+(lang==='py'?'Python':'JavaScript'),true)
  const placeholders=['new total','new low?','energy needed']
  const lines=routeLines(['@0','@1','@2'],routes[0])[lang]
  $('projectCode').innerHTML=lines.map(line=>{
    const row=escapeText(line).replace(/@([0-2])/,(_,i)=>'<input type="text" autocomplete="off" spellcheck="false" maxlength="30" data-edit="'+i+'" value="'+escapeText(answers[i])+'" placeholder="'+placeholders[i]+'" aria-label="'+placeholders[i]+'">')
    return '<div>'+row+'</div>'
  }).join('')
  popup.querySelectorAll('[data-edit]').forEach(field=>field.oninput=()=>{
    answers[+field.dataset.edit]=field.value
    if(attempt){attempt=null;seek(1)}
    $('testReport').textContent=''
    save()
  })
  let hintIndex=0
  $('hint').onclick=()=>{
    $('testReport').textContent=['Add delta to charge to include the next stop.','Update low only when charge drops below it.','Subtract low from zero to turn a shortfall into a positive starting amount.'][hintIndex++%3]
  }
  $('testIt').onclick=()=>{
    try {
      const outcome=grade(answers)
      attempt=outcome.data
      if(attempt.passed)solved.add(index)
      save()
      seek(1)
      $('testReport').innerHTML='<p class="'+(attempt.passed?'success':'')+'">'+escapeText(outcome.message)+'</p><button class="secondary" id="viewTest">'+(attempt.passed?'Trace my solution':'See the failing run')+'</button>'
      $('viewTest').onclick=()=>{popup.close();window.scrollTo(0,0)}
      $('viewTest').focus()
    }catch(error){$('testReport').textContent=error.message}
  }
  $('study').onclick=()=>{attempt=null;popup.close();seek(1)}
}
$('build').onclick=()=>index===19?project():puzzle()
if(index===19 && answers.every(Boolean)){
  try {attempt=grade(answers).data} catch {}
}
render()
save()
