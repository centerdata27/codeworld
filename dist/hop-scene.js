// The mountains are still. Only Byte, stars, companions and particles redraw.
function starHopScene() {
  const sky=$('hopSky'), stage=$('hopStage')
  const bg=sky.getContext('2d'), ctx=stage.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const colors=['#75ffd7','#ffcd76','#82efff','#ffa4cf','#c6afff','#a9fb80']
  const fields=[
    [85,71,83,69],[79,86,69,78],[87,74,66,81],
    [74,86,77,68],[83,69,85,74],[88,81,74,67]
  ]
  let width=0, zone=0, step=0, buddy=-1, hatched=false, active=false
  let anim=0, previous=0, started=-5000, action=''
  const round=Math.round
  const xAt=i=>round(width*(.115+.257*i))
  const yAt=i=>fields[zone][i]
  function block(c,x,y,w,h,col){
    c.fillStyle=col
    c.fillRect(round(x),round(y),w,h)
  }
  function island(c,i) {
    const x=xAt(i), y=yAt(i), half=Math.floor(width*.088)
    const noise=n=>Math.abs(Math.floor(Math.sin(n*76+i+zone*62)*890))
    const tile=(a,b,w,h,color)=>block(c,x+a,y+b,w,h,color)
    for(let a=-half;a<=half;a++){
      const edge=half-Math.abs(a)
      const n=noise(Math.floor(a/4))
      const depth=6+Math.min(26,Math.floor(edge*.77))+n%6
      tile(a,0,1,depth,'#15132d')
      if(!edge)continue
      tile(a,2,1,depth-4,n%2?'#302655':'#201d44')
      tile(a,4,1,Math.floor((depth-5)*.6),['#57447d','#3b3266','#695398'][n%3])
      tile(a,4,1,3,'#876bbc')
      tile(a,0,1,4+noise(Math.floor(a/2))%3,'#154058')
      tile(a,0,1,3+noise(a)%2,'#139c82')
      tile(a,0,1,2,'#5adc98')
      tile(a,0,1,1,noise(a)%3?'#cafca0':'#82fcea')
      if(a%15===0 && edge>3) {
        tile(a,2,2,6+n%7,'#155865')
        tile(a,2,1,5+n%7,'#2baa8d')
        tile(a+1,6,2,2,'#1f9779')
      }
      if(n%4===1&&edge>5&&a%4===0)tile(a,depth+2,2,2,'#332456')
    }
    for(const sign of [-1,1]){
      const edge=sign*(half-3)
      for(let f=0;f<3;f++){
        const a=edge-sign*f*3, size=noise(a)%5+3
        tile(a,-size,2,size,'#0e6064')
        tile(a,-size,1,size-2,'#5de89b')
        tile(a-1,-size+2,3,1,'#2eb57c')
        if(f===1){
          tile(a-1,-size-3,3,3,'#452056')
          tile(a-1,-size-3,3,2,colors[(zone+i+sign+6)%6])
          tile(a,-size-4,1,3,'#ffeca1')
        }
      }
    }
  }
  function star(x,y,phase){
    const glow=ctx.createRadialGradient(x,y,3,x,y,18)
    glow.addColorStop(0,'#fff690dd')
    glow.addColorStop(1,'#ffdf6400')
    block(ctx,x-18,y-18,36,36,glow)
    const widths=[1,2,2,3,3,6,9,9,8,7,6,5,5,6,6,6,6,6]
    const rows=['#602759','#9b3d51','#eb7b29','#ffbd33','#ffed69']
    widths.forEach((w,i)=>{
      const gap=Math.max(0,i-12)
      for(let j=-w;j<=w;j++){
        const edge=Math.min(w-Math.abs(j),i,17-i,gap?Math.abs(j)-gap:9)
        if(edge<0)continue
        const color=edge===0?rows[0]:edge===1?rows[i<9?2:1]:i>10?rows[3]:i<5?'#fffcd9':rows[4]
        block(ctx,x+j,y+i-9,1,1,color)
      }
    })
    block(ctx,x-4,y-2,3,1,'#ffffed')
    block(ctx,x-3,y-3,1,3,'#ffffed')
    for(const s of [-1,1]){
      const dx=x+12*s, dy=y-5*s+Math.sin(phase*3)*2
      block(ctx,dx-1,dy,3,1,'#fff8b9')
      block(ctx,dx,dy-1,1,3,'#fff')
    }
  }
  function burst(x,y,t) {
    for(let i=0;i<32;i++){
      const a=i*2.4, r=8+(i%9+6)*t*3
      const dx=x+r*Math.cos(a),dy=y+r*Math.sin(a)-t*14+t*t*24
      const shade=['#ffee72','#ff91c9','#a3ffda','#ffffff'][i%4]
      if(i%3===0&&t<.75){
        block(ctx,dx-1,dy,3,1,shade)
        block(ctx,dx,dy-1,1,3,shade)
      }else block(ctx,dx,dy,t<.55?2:1,t<.55?2:1,shade)
    }
  }
  function paint(now){
    if(!width)return
    ctx.clearRect(0,0,width,110)
    ctx.drawImage(terrain,0,0)
    const age=reduced.matches?5000:Math.max(0,now-started)
    const phase=reduced.matches?0:now/1000
    const flight=action==='jump'?Math.min(1,age/530):1
    const landing=step===3&&!hatched
    const target=xAt(step)-(landing?10:0)
    let x=target,y=yAt(step)
    if(flight<1){
      const k=1-flight
      x=xAt(step-1)*k+target*flight
      y=yAt(step-1)*k+y*flight-4*flight*k*28
      for(let i=1;i<10;i++){
        block(ctx,x-8-i*2,y-7+Math.sin(i+phase*10)*2,2,2,i%2?'#fff690':'#69fbd9')
      }
    }
    if(action==='miss'&&age<380)x+=Math.sin(age/30)*2
    for(let i=0;i<4;i++){
      const cx=xAt(i), cy=yAt(i), bob=round(Math.sin(phase*2.9+i)*2)
      const taken=i<=step && !(i===step&&flight<.86)
      block(ctx,cx-10,cy,20,2,'#106b6c')
      block(ctx,cx-7,cy,14,1,'#172e53')
      if(i===3&&!hatched)paintEgg(ctx,cx+(landing?11:0),cy-2+bob,1,phase)
      else if(!taken)star(cx,cy-17+bob,phase+i)
      else if(i<step){
        block(ctx,cx-1,cy-15,2,15,'#272343')
        block(ctx,cx,cy-15,1,14,'#fff5db')
        for(let j=0;j<10;j++)block(ctx,cx+j,cy-16+Math.floor(j/3),1,8-2*Math.floor(j/3),colors[zone])
      }
    }
    if(buddy>=0 && !landing){
      const left=x<32?x+21:x-21
      paintBuddy(ctx,buddy,left,y-8+Math.sin(phase*3)*2-flight*(1-flight)*12,1,phase)
    }
    const bounce=reduced.matches?0:Math.max(0,Math.sin(phase*3.6))*1.25
    window.paintByte(ctx,round(x),round(y-bounce),phase%3.9>3.75)
    const flash=(age-(action==='jump'?435:0))/710
    if((action==='jump'||action==='hatch')&&flash>=0&&flash<1)burst(x,y-15,flash)
  }
  function resize(){
    if(!active||!sky.clientHeight)return
    width=Math.max(155,round(110*sky.clientWidth/sky.clientHeight))
    for(const c of [sky,stage]){c.width=width;c.height=110}
    drawLandscape(bg,width,110,zone+10)
    sky.style.filter='hue-rotate('+[0,39,-34,93,-82,177][zone]+'deg)'
    // Keep the foreground platforms independent from the sky's hue.
    terrain.width=width
    terrain.height=110
    for(let i=0;i<4;i++)island(terrain.getContext('2d'),i)
    paint(performance.now())
  }
  const terrain=document.createElement('canvas')
  function loop(now){
    if(!active||document.hidden||reduced.matches)return
    const interval=now-started<1150?16:66
    if(now-previous>=interval){paint(now);previous=now}
    anim=requestAnimationFrame(loop)
  }
  function refresh(){
    cancelAnimationFrame(anim)
    if(!active)return
    paint(performance.now())
    if(!reduced.matches&&!document.hidden)anim=requestAnimationFrame(loop)
  }
  new ResizeObserver(resize).observe(sky)
  document.addEventListener('visibilitychange',refresh)
  reduced.addEventListener('change',refresh)
  return {
    eggHeight:area=>100*(fields[area][3]-12)/110,
    set(area,position,friend,open,effect=''){
      const rebuild=!active||area!==zone
      zone=area
      step=position
      buddy=friend
      hatched=open
      active=true
      action=effect
      started=effect?performance.now():-5000
      if(rebuild)resize()
      refresh()
    },
    stop(){active=false;cancelAnimationFrame(anim)}
  }
}
