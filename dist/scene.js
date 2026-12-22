// The two canvas layers keep the scenery still while Byte and the charge move.
const world = (() => {
  const sky = document.getElementById('land')
  const front = document.getElementById('sprites')
  const bg = sky.getContext('2d')
  const ctx = front.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let w, center, token, seed, energy = 2, gain = 0
  let sleep = false, jump = false, frame = 0
  const floor = 86

  function rect(c, x, y, width, height, color) {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), width, height)
  }
  function platform() {
    const left = Math.round(w*.58)
    const right = Math.round(w*.94)
    const width = right-left
    const block = (x,y,b,h,color) => rect(bg,x,y,b,h,color)
    const noise = (x) => Math.abs(Math.floor(Math.sin(x*87+seed)*1975))
    for (let x=left; x<right; x++) {
      const i=x-left
      const edge=Math.min(i,width-1-i)
      const drop = Math.min(28,5+Math.floor(edge/4)*3+noise(Math.floor(i/5))%4)
      block(x,floor,1,drop,'#161536')
      block(x,floor+2,1,drop-4,i%14<7?'#433268':'#32295c')
      block(x,floor+4,1,Math.min(9,drop-5),'#493770')
      block(x,floor+5,1,2+noise(Math.floor(i/2))%3,'#7464a5')
      block(x,floor,1,4+noise(Math.floor(i/3))%5,'#195269')
      block(x,floor,1,3+noise(i)%3,'#19a491')
      block(x,floor,1,2+noise(Math.floor(i/2))%2,'#57dc9e')
      block(x,floor,1,1,noise(i)%3===0?'#aff99e':'#afffd0')
      if(edge>25 && i%11===3) {
        block(x,floor+13+noise(i)%5,5,3,'#241c4c')
        block(x-2,floor+13+noise(i)%5,4,1,'#655090')
      }
      if(noise(i)%4===0) block(x,floor-1,1,1,'#57dc9e')
      if(i%21===3 && edge>4) {
        block(x,floor+3,2,7+noise(i)%6,'#197271')
        block(x+1,floor+6,1,4+noise(i)%6,'#32b591')
        block(x+3,floor+5,1,3,'#57dc9e')
      }
    }
    // Ferns and flowers frame the landing.
    for (const x of [left+4,left+9,right-12,right-5]) {
      for(let i=0;i<5;i++) {
        block(x+i-4,floor-i,2,i,'#0d736f')
        block(x-i+3,floor-i,2,1+i,'#1cb78b')
        block(x+i-4,floor-2-i,2,2,'#65e89d')
      }
      block(x,floor-8,1,7,'#27ae92')
      block(x-1,floor-9,3,3,'#fe86b3')
      block(x,floor-8,1,1,'#fff4a8')
    }
    for(let i=0;i<3;i++) {
      const x=right-3-i*3
      block(x,floor+3,2,7+i*3,'#17526d')
      block(x-1,floor+9+i*3,3,3,'#29a786')
    }
  }

  const paint = {
    k:'#101532',w:'#f7feff',b:'#b5cdf0',s:'#7786be',v:'#3d4279',
    a:'#586ba0',m:'#5ffddb',t:'#159da3',g:'#ffc343',y:'#fff599',d:'#222d55'
  }
  const bot = [
    '          kkkk           ',
    '         kmmmtk          ',
    '         kmwmtk          ',
    '          kkkk           ',
    '           ks            ',
    '    kkkkkkkkkkkkkkkk     ',
    '   kwwwwwwwwwwwwwwwbk    ',
    '  kwbbbbwwwwwwwwwwwbbk   ',
    '  kwbwwwwwwwwwwwwwwwbk   ',
    '  kwbwkkkkkkkkkkkkkkbk   ',
    ' kkkwkvddddddddddddkvkk  ',
    'kbskwkdkkkkkkkkkkkkdkbbk ',
    'kmskwkdkmmkkkkkkmmkdkkmk ',
    'kmtkwkdkmmkkkkkkmmkdkktk ',
    'kbskbkdkmmkkkkkkmmkdkbsk ',
    ' kkkbkdkkkkkmmkkkkkdkkk  ',
    '  ksbbkddddddddddddkbk   ',
    '   ksbkkkkkkkkkkkkkbk    ',
    '    kbbbbbbbbbbbbbbk     ',
    '     kkkksssssskkkk      ',
    '   kkwwskkkkkkkkswwkk    ',
    '  kwbkkwwwwwwwwwwkkbwk   ',
    '  kbskkwbbbbgygbwkkssk   ',
    '  kmtkkbbbbyygbbskkmtk   ',
    '  kvvkksssbgysbsskkvvk   ',
    '   kk  kkkkkkkkkk  kk    ',
    '      kwwbsk ksbwwk      ',
    '     kwwwbsk ksbbwwk     ',
    '     kkkkkkk kkkkkkk     '
  ]
  const bolt = ['     kkkk','    kyygk','   kyygk ','   kyygk ','  kyygkkk',' kyyyyygk',' kkkgygk ','   kygk  ','  kygk   ','  kgk    ','  kk     ']
  function sprite(data,x,y,s,target=ctx,blink=sleep||!energy) {
    data.forEach((line,j)=>{
      for(let i=0;i<line.length;i++) {
        const key = line[i]
        if (key===' ') continue
        let color=paint[key]
        if(data===bot && j>=12 && j<=14 && key==='m' && blink) color=j===14?'#63f6db':paint.k
        rect(target,x+i*s,y+j*s,s,s,color)
      }
    })
  }
  window.paintByte=(target,x,y,blink)=>sprite(bot,x-12,y-29,1,target,blink)
  function render(t) {
    ctx.clearRect(0,0,w,110)
    const small=w<238
    const s=small?1:2
    const elapsed=Math.max(0,t-gain)
    const phase=gain && elapsed<680 ? elapsed/680 : 1
    const lift=Math.round((jump?17:7)*4*phase*(1-phase))
    const bob=Math.round(2*Math.sin(t/380))
    sleep=t%3700>3530
    rect(ctx,center-11*s,floor,22*s,2,'#16676c')
    rect(ctx,center-8*s,floor,16*s,1,'#173b57')
    const x=center-12*s, y=floor-29*s-lift
    sprite(bot,x,y,s)
    const friend=window.starHop?.friend()
    if(friend>=0)paintBuddy(ctx,friend,center-21*s,floor-3-bob-lift,s,t/1000)
    // A little light along the visor.
    if(energy>0&&!sleep){
      for(const col of [8,16]) rect(ctx,x+col*s,y+12*s,1,1,'#ffffff')
    }
    if (energy<5 && !(jump&&phase<1)) {
      const ox=token, oy=floor-18*s+bob
      const glow=ctx.createRadialGradient(ox,oy,1,ox,oy,13*s)
      glow.addColorStop(0,'#fff178a8')
      glow.addColorStop(1,'#ffd03c00')
      rect(ctx,ox-13*s,oy-13*s,26*s,26*s,glow)
      sprite(bolt,ox-4*s,oy-5*s,s)
      for(const [i,j] of [[-7,-5],[6,4],[-5,6],[8,-6]]) {
        rect(ctx,ox+i*s-1,oy+j*s-bob,3,1,'#fff6aa')
        rect(ctx,ox+i*s,oy+j*s-bob-1,1,3,'#fff6aa')
      }
    }
    if(phase<1||energy===5) {
      for(let i=0;i<10;i++) {
        const a = 2*Math.PI*i/10
        const dist=(15+phase*4)*s
        const px = x + 12*s + Math.cos(a)*dist
        const py = y + 16*s + Math.sin(a)*dist+bob
        rect(ctx,px-1,py,3,1,'#fff491')
        rect(ctx,px,py-1,1,3,'#fffece')
      }
    }
  }
  function resize() {
    if(!sky.clientHeight) return
    w=Math.round(110*sky.clientWidth/sky.clientHeight)
    for(const layer of [sky,front]){layer.width=w;layer.height=110}
    center=Math.round(w*.70)
    token=Math.round(w*.84)
    drawLandscape(bg,w,110,seed)
    platform()
    render(performance.now())
  }
  let previous=0
  function tick(now) {
    if(reduced.matches || document.hidden) return
    if (sky.clientWidth&&now-previous>65) {render(now);previous=now}
    frame=requestAnimationFrame(tick)
  }
  function start() {
    cancelAnimationFrame(frame)
    if(w)render(0)
    if(!reduced.matches&&!document.hidden) frame=requestAnimationFrame(tick)
  }
  new ResizeObserver(resize).observe(sky)
  document.addEventListener('visibilitychange',start)
  reduced.addEventListener('change',start)
  start()
  return function update(index,value,action) {
    energy=value
    jump=action==='spend'
    gain=action&&!reduced.matches?performance.now():0
    if (seed!==index+1) {seed=index+1;resize()}
    else if(w)render(performance.now())
  }
})()
