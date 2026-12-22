// Each island keeps its own place. Switching languages keeps the same numbers.
;(() => {
  const islands=['Glow Valley','Sunset Ridge','Frost Falls','Bloom Lake','Moon Peak','Nova Bay']
  const topics=['Variables','Decisions','Loops','Lists & arrays','Functions','Mixed puzzles']
  const names=['Peep','Sprig','Pip','Ember','Orbit','Nova','Gizmo','Pixel']
  const bios=[
    'A little glider who loves shiny bolts.',
    'A tiny sprout who grows in starlight.',
    'A pink rabbit with a spring in every step.',
    'A quick fox who spots hidden paths.',
    'A space squid with a knack for juggling.',
    'A sky dragon who collects shooting stars.',
    'A pocket robot who loves solving mysteries.',
    'A curious cat who likes to sit on keyboards.'
  ]
  const storeKey='codeworld.arcade.v1'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const scene=starHopScene()
  const active=()=>!$('arcade').hidden
  const fresh=()=>Math.floor(Math.random()*100000)
  let state={}
  try{state=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
  const inRange=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
  const routes=islands.map((_,i)=>{
    const s=state.routes?.[i]
    if(!inRange(s?.seed,99999)||!inRange(s?.count,3))return {seed:fresh(),count:0}
    return {seed:s.seed,count:s.count,hatched:s.count===3&&!!s.hatched,earned:!!s.earned||!!s.hatched}
  })
  let zone=inRange(state.zone,5)?state.zone:0
  const route=()=>routes[zone]
  let bonusMission=stars.size>0||!!state.bonusMission
  let bonusProject=window.codeProjects.hasWin()||!!state.bonusProject
  const owned=i=>i<6?routes[i]?.earned:i===6?bonusMission:bonusProject
  const collection=()=>names.filter((_,i)=>owned(i)).length
  let friend=inRange(state.friend,7)&&owned(state.friend)?state.friend:names.findIndex((_,i)=>owned(i))
  let jump, puzzle, correct, frame, playback, winFrame, trial
  let language=state.language==='js'||state.language==='py'?state.language:lang
  const sum=()=>routes.reduce((n,s)=>n+(s.earned?3:s.count),0)

  function remember(){
    try{localStorage.setItem(storeKey,JSON.stringify({routes,zone,bonusMission,bonusProject,friend,language}))}catch{}
  }
  function music(notes) {
    if(!sound)return
    notes.forEach((n,i)=>setTimeout(()=>beep(n,.24),i*95))
  }
  function face(canvas,i){
    const c=canvas.getContext('2d')
    c.clearRect(0,0,26,26)
    if(i<0)paintEgg(c,13,24)
    else paintBuddy(c,i,13,24)
  }
  function avatar(i){
    return '<canvas width="26" height="26" data-face="'+i+'" aria-hidden="true"></canvas>'
  }
  function portraits(parent){
    parent.querySelectorAll('[data-face]').forEach(c=>face(c,+c.dataset.face))
  }
  function score(effect){
    $('scoreText').textContent=sum()+' / 18'
    $('score').setAttribute('aria-label',sum()+' of 18 arcade stars earned')
    $('crewCount').textContent=collection()+'/8'
    face($('crew').querySelector('canvas'),friend)
    $('islandName').textContent=islands[zone]
    $('islands').setAttribute('aria-label',islands[zone]+'. Choose an island')
    $('hopStars').innerHTML=[0,1,2].map(i=>'<span class="'+(route().count>i?'lit':'')+'">'+icon('star')+'</span>').join('')
    $('hopStars').setAttribute('aria-label',route().count+' of 3 stars')
    $('tapEgg').hidden=route().count!==3||route().hatched
    $('tapEgg').style.top=scene.eggHeight(zone)+'%'
    scene.set(zone,route().count,friend,route().hatched,effect)
  }

  // Players can inspect every step up to the missing number or final output.
  function limit(){
    if(trial)return trial.frames.length
    if(correct)return puzzle.frames.length
    if(!puzzle.hole)return puzzle.frames.length-1
    return puzzle.frames.findIndex(f=>f[language]===puzzle.hole[language])
  }
  function codeRow(line,n,current){
    const activeLine=current?.[language]===n
    let text=formatLine(line,false)
    if(!correct&&puzzle.hole?.[language]===n){
      const token=puzzle.hole.token, pos=line.lastIndexOf(token)
      const gap=trial?'<mark class="attempt">'+trial.choice+'</mark>':'<mark aria-label="Missing number">?</mark>'
      text=formatLine(line.slice(0,pos),false)+gap+formatLine(line.slice(pos+token.length),false)
    }
    return '<span class="line'+(activeLine?' hot':'')+'"'+(activeLine?' aria-current="step"':'')+'><span class="ln">'+n+'</span><span class="src">'+text+'</span></span>'
  }
  function traceView(){
    const frames=(trial||puzzle).frames
    const current=frames[frame-1]
    const before=frames[frame-2]?.vars||{}
    for(const btn of $('hopLanguages').children)btn.setAttribute('aria-pressed',btn.dataset.lang===language)
    $('hopCode').innerHTML=puzzle[language].map((line,i)=>codeRow(line,i+1,current)).join('')
    const bindings=Object.entries(current?.vars||{}).map(([name,value])=>{
      const changed=before[name]!==value && before[name]!==undefined
      const old=changed?'<s>'+escapeText(before[name])+'</s> → ':''
      return '<span><b>'+escapeText(name)+'</b> '+old+escapeText(value)+'</span>'
    })
    if(current?.out!=null)bindings.push('<span class="hopOut">Output '+escapeText(current.out)+'</span>')
    $('hopValues').innerHTML=bindings.join('')||'<small>No values stored yet</small>'
    $('hopNote').textContent=current?.note||'Step forward to see what Byte stores.'
    $('hopBack').disabled=frame===0
    $('hopStep').disabled=frame>=limit()
    $('hopRun').innerHTML=icon(playback?'pause':frame===limit()?'restart':'play')
    $('hopRun').title=playback?'Pause':frame===limit()?'Replay from the start':'Play the available steps'
    $('hopRun').setAttribute('aria-label',$('hopRun').title)
  }
  function stop(){
    clearInterval(playback)
    playback=null
  }
  function seekFrame(n){
    stop()
    frame=Math.min(limit(),Math.max(0,n))
    traceView()
  }
  function playTrace(){
    if(playback)return seekFrame(frame)
    if(frame>=limit())frame=0
    frame++
    if(frame<limit())playback=setInterval(()=>{
      frame++
      if(frame>=limit())stop()
      traceView()
    },950)
    traceView()
  }
  $('hopRun').onclick=playTrace
  $('hopBack').onclick=()=>seekFrame(frame-1)
  $('hopStep').onclick=()=>seekFrame(frame+1)
  for(const ext of ['py','js']){
    const button=$(ext).cloneNode(true)
    button.id='hop-'+ext
    button.dataset.lang=ext
    button.onclick=()=>{
      language=ext
      remember()
      traceView()
    }
    $('hopLanguages').append(button)
  }

  function startJump(){
    stop()
    trial=null
    $('bonusQuest').hidden=true
    jump=Math.min(2,route().count)
    puzzle=hopPuzzle(zone,jump,route().seed)
    correct=route().count===3
    frame=correct?puzzle.frames.length:1
    $('hopStatus').textContent=''
    $('hopFeedback').textContent=''
    $('hopHint').disabled=false
    $('hopNext').hidden=true
    $('hopChoices').hidden=$('hopClue').hidden=correct
    if(route().hatched)showHatch()
    else if(correct)success()
    else{
      $('jumpNumber').textContent='Jump '+(jump+1)+' of 3 · '+topics[zone]
      $('hopQuestion').textContent=puzzle.question
      $('hopGoal').textContent=puzzle.hole?'Fill in the ? to reach the egg.':
        jump===0?'Pick the right answer to jump. Three jumps hatch the egg.':'Predict the output to grab the next star.'
      $('hopChoices').innerHTML=puzzle.choices.map((c,i)=>'<button data-guess="'+i+'" aria-keyshortcuts="'+(i+1)+'"><kbd aria-hidden="true">'+(i+1)+'</kbd>'+escapeText(c)+'</button>').join('')
      for(const btn of $('hopChoices').children)btn.onclick=()=>guess(btn)
    }
    score()
    traceView()
    remember()
  }
  function clue(missed){
    $('hopFeedback').textContent=(missed?'Try again. ':'')+puzzle.hint
    $('hopHint').disabled=true
  }
  $('hopHint').onclick=()=>clue(false)
  function guess(btn){
    if(correct||btn.disabled)return
    if(+btn.dataset.guess!==puzzle.answer){
      btn.disabled=true
      btn.classList.add('missed')
      clue(true)
      if(puzzle.hole){
        const choice=Number(puzzle.choices[+btn.dataset.guess])
        trial=hopPuzzle(zone,jump,route().seed,choice)
        trial.choice=choice
        const result=trial.frames.at(-1).out
        $('hopFeedback').textContent='Using '+choice+' prints '+result+'. '+puzzle.hint
        $('hopGoal').textContent='Try another number in the orange box.'
        seekFrame(limit())
      }
      score('miss')
      beep(220,.15)
      return
    }
    trial=null
    correct=true
    route().count=jump+1
    remember()
    score('jump')
    $('hopStatus').textContent='Byte landed! '+route().count+' of 3 stars.'
    music([523,659,784])
    if(!reduced.matches)setTimeout(()=>{if(active())beep(1047,.24)},510)
    success()
    stop()
    if(reduced.matches)seekFrame(puzzle.frames.length)
    else {frame=0;playTrace()}
    $('hopNext').focus({preventScroll:true})
  }
  function success(){
    $('hopChoices').hidden=$('hopClue').hidden=true
    $('jumpNumber').textContent='Jump '+(jump+1)+' of 3 · '+topics[zone]
    $('hopQuestion').textContent=['Nice jump!','Star collected!','You found the egg!'][jump]
    $('hopGoal').textContent=puzzle.why
    const next=$('hopNext')
    next.hidden=false
    next.classList.toggle('win',jump===2)
    next.innerHTML=jump===2?avatar(-1)+'Hatch egg':'Next jump '+icon('step')
    portraits(next)
    next.onclick=()=>{
      if(jump===2)return hatch()
      startJump()
      $('hopChoices').firstElementChild.focus({preventScroll:true})
    }
  }
  function hatch(){
    if(route().hatched||route().count!==3)return
    route().earned=true
    route().hatched=true
    friend=zone
    remember()
    seekFrame(puzzle.frames.length)
    score('hatch')
    projectCompanion()
    showHatch()
    $('hopStatus').textContent=names[friend]+' joined the crew!'
    music([523,659,784,1047,1319])
    celebrate($('hopQuestion'))
    $('hopNext').focus({preventScroll:true})
  }
  $('tapEgg').onclick=hatch
  function showHatch(){
    $('jumpNumber').textContent=collection()===8?'Full crew · 8 of 8':'Crew · '+collection()+' of 8'
    $('hopQuestion').innerHTML=avatar(zone)+'Meet '+names[zone]+'!'
    portraits($('hopQuestion'))
    $('hopGoal').textContent=bios[zone]+' Choose who travels with Byte in Crew.'
    const next=$('hopNext')
    next.hidden=false
    next.classList.remove('win')
    const order=islands.map((_,i)=>(zone+1+i)%6)
    const destination=order.find(i=>!routes[i].earned)
    if(destination===undefined){
      $('jumpNumber').textContent='All 18 stars · '+collection()+' of 8 friends'
      $('hopGoal').textContent=collection()===8?'You collected every star and every friend! Pick your crew and try a fresh round.':
        'You crossed all six islands! '+(!bonusMission?'Earn a mission star to meet Gizmo.':'Pass a project to meet Pixel.')
      const bonus=$('bonusQuest')
      bonus.hidden=collection()===8
      bonus.textContent=!bonusMission?'Play a mission':'Build a project'
      bonus.onclick=()=>$(bonusMission?'studio':'map').click()
    }
    next.innerHTML=destination===undefined?icon('map')+'Replay an island':'Next · '+islands[destination]+' '+icon('step')
    next.onclick=()=>destination===undefined?islandList():travel(destination)
  }
  function travel(i){
    if(popup.open)popup.close()
    zone=i
    const r=route()
    if(r.hatched){
      const previous=hopPuzzle(zone,0,r.seed).py.join()
      r.seed=fresh()
      for(let n=0;n<50&&hopPuzzle(zone,0,r.seed).py.join()===previous;n++)r.seed=(r.seed+1)%100000
      r.count=0
      r.hatched=false
    }
    startJump()
    window.scrollTo(0,0)
  }
  function islandList(){
    stop()
    traceView()
    const list=islands.map((name,i)=>{
      const s=routes[i]
      const info=s.hatched?'Replay':s.count===3?'Hatch':s.count+' / 3'
      return '<button class="mission-row'+(i===zone?' current':'')+'" data-area="'+i+'">'+avatar(s.earned?i:-1)+
        '<span>'+name+'<small>'+topics[i]+'</small></span><span class="star">'+info+'</span></button>'
    }).join('')
    showDialog('Choose an island',list,'Star Hop · '+sum()+' of 18 stars',true)
    portraits(popup)
    popup.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>travel(+b.dataset.area))
  }
  $('islands').onclick=islandList
  function crew(){
    if(active()){stop();traceView()}
    const items=names.map((name,i)=>{
      const have=owned(i)
      const note=have?(i===friend?'With Byte':'Take along'):(i<6?islands[i]:i===6?'Earn a mission star':'Pass a project')
      return '<button data-buddy="'+i+'" aria-pressed="'+(friend===i)+'" '+(have?'':'disabled')+'>'+avatar(have?i:-1)+'<span>'+(have?name:'Mystery')+'<small>'+note+'</small></span></button>'
    }).join('')
    showDialog('Your crew','<p>Hatch an egg on each island. Earn two more friends in Missions and Projects.</p><div class="crewGrid">'+items+'</div>','Companions · '+collection()+' of 8',true)
    portraits(popup)
    popup.querySelectorAll('[data-buddy]').forEach(btn=>btn.onclick=()=>{
      friend=+btn.dataset.buddy
      popup.close()
      remember()
      if(active())score('hatch')
      if(!$('missions').hidden)render()
      projectCompanion()
      music([659,880])
    })
  }
  $('crew').onclick=crew
  function instructions(){
    stop()
    traceView()
    showDialog('How to play Star Hop',
      '<p>Look at the code. Pick what <b>print</b> or <b>console.log</b> will show. On the last jump, fill in the missing number.</p>'+
      '<p>Follow the green line in <b>Memory X-ray</b>. Use the arrows to move through the code. The X-ray pauses before the answer. After you jump, watch the full replay.</p>'+
      '<p>Use a hint or try again as often as you like. Three stars hatch an egg. Open <b>Crew</b> to pick a friend.</p>'+
      '<p class="sub">Press 1, 2 or 3 to answer. Left and right step through the code. Progress stays on this device when storage is available.</p>'+
      '<button id="resume" class="primary">Back to Byte</button>')
    $('resume').onclick=()=>popup.close()
  }

  // Shared celebrations. Run these only after the existing quiz or project tests pass.
  function celebrate(anchor){
    if(reduced.matches)return
    const burst=document.createElement('span')
    burst.className='starShower'
    burst.setAttribute('aria-hidden','true')
    for(let i=0;i<16;i++){
      const p=document.createElement('i')
      p.style.setProperty('--dx',Math.round(Math.cos(i*2.4)*(65+6*i))+'px')
      p.style.setProperty('--dy',Math.round(Math.sin(i*2.4)*(45+4*i)-30)+'px')
      burst.append(p)
    }
    anchor.append(burst)
    setTimeout(()=>burst.remove(),1050)
  }
  function unlocked(parent,id){
    friend=id
    remember()
    const note=document.createElement('div')
    note.className='newFriend'
    note.innerHTML=avatar(id)+'<span><b>'+names[id]+' joined your crew!</b><small>'+bios[id]+'</small></span>'
    portraits(note)
    parent.prepend(note)
    projectCompanion()
    music([784,988,1175,1568])
  }
  function winMission(){
    if(!bonusMission){
      bonusMission=true
      unlocked($('reward'),6)
      render()
    }
    celebrate($('dialogTitle'))
  }
  const sidekick=document.createElement('button')
  sidekick.className='sidekick'
  sidekick.onclick=crew
  $('projectLevel').after(sidekick)
  function projectCompanion(){
    sidekick.hidden=friend<0
    sidekick.innerHTML=avatar(friend)
    sidekick.title=names[friend]+' · Change companion'
    sidekick.setAttribute('aria-label',sidekick.title)
    portraits(sidekick)
  }
  let playingId
  function stopWin(){
    cancelAnimationFrame(winFrame)
    if(playingId)paintProject($('projectArt'),playingId)
    playingId=null
  }
  function winProject(id){
    stopWin()
    playingId=id
    const start=performance.now(), area=$('statusArea')
    const mini=document.createElement('canvas')
    mini.className='miniWin'
    mini.setAttribute('aria-hidden','true')
    area.prepend(mini)
    if(!bonusProject){
      bonusProject=true
      unlocked(area,7)
    }else music([659,784,1047])
    celebrate(area)
    function draw(now){
      const t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/2050))
      drawProjectWin($('projectArt'),id,t)
      if(mini.offsetWidth){
        mini.width=200
        mini.height=80
        mini.getContext('2d').drawImage($('projectArt'),0,0)
      }
      if(t<1)winFrame=requestAnimationFrame(draw)
    }
    draw(start)
  }

  // All three modes share the header. Keep the draft when leaving a project.
  function hide(){
    stop()
    scene.stop()
    $('arcade').hidden=true
    $('arcadeBtn').setAttribute('aria-pressed',false)
  }
  function show(){
    if(active())return islandList()
    if(window.codeProjects.active())window.codeProjects.leave()
    pause()
    $('missions').hidden=true
    $('arcade').hidden=false
    $('map').setAttribute('aria-pressed',false)
    $('studio').setAttribute('aria-pressed',false)
    $('arcadeBtn').setAttribute('aria-pressed',true)
    startJump()
    window.scrollTo(0,0)
  }
  function showMissions(){
    hide()
    $('missions').hidden=false
    $('map').setAttribute('aria-pressed',true)
    render()
    save()
    window.scrollTo(0,0)
  }
  const oldMap=$('map').onclick, oldHelp=$('help').onclick
  $('map').onclick=()=>{
    if(!active())return oldMap()
    showMissions()
    try{history.replaceState(null,'','#missions')}catch{}
  }
  $('arcadeBtn').onclick=()=>{
    show()
    try{history.replaceState(null,'','#arcade')}catch{}
  }
  $('help').onclick=()=>active()?instructions():oldHelp()
  document.addEventListener('keydown',event=>{
    if(!active()||popup.open||event.metaKey||event.ctrlKey||event.altKey||event.repeat)return
    if(!correct&&/^[123]$/.test(event.key))$('hopChoices').children[+event.key-1].click()
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault()
      $(event.key==='ArrowLeft'?'hopBack':'hopStep').click()
    }
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&active()&&playback)seekFrame(frame)
  })
  window.starHop={hide,friend:()=>friend,winMission,winProject,stopWin}
  function routeFromLink(){
    if(location.hash.startsWith('#projects'))return
    if(location.hash==='#missions')showMissions()
    else if(!active()){
      show()
      if(location.hash!=='#arcade'&&location.hash) {
        try{history.replaceState(null,'','#arcade')}catch{}
      }
    }
  }
  window.addEventListener('hashchange',routeFromLink)
  projectCompanion()
  routeFromLink()
})()
