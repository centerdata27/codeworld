// Draw one frame. The caller owns playback, including reduced motion (t = 1).
// Coordinates use the same 100 x 40 pixel grid as the project miniatures.
function drawProjectWin(canvas, id, t) {
  paintProject(canvas, id)
  const ctx = canvas.getContext('2d')
  const ink = '#101532', white = '#fffcef', pink = '#ff698f'
  const sun = '#fff599', gold = '#ffc343', orange = '#dd7333'
  const mint = '#66ffdc', jade = '#1fb799', teal = '#166b79'
  const blue = '#528aff', ice = '#c5e6ff', sky = '#75dbff'
  const round = Math.round
  const clamp = x => Math.min(1, Math.max(0, x))
  const phase = (a, b) => clamp((t-a)/(b-a))
  const bounce = u => 4*u*(1-u)
  const colors = [mint, gold, pink, sky]
  t = clamp(t)
  function r(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(round(x)*2, round(y)*2, w*2, h*2)
  }
  function spark(x, y, color, size=2) {
    r(x-size, y, 2*size+1, 1, color)
    r(x, y-size, 1, 2*size+1, color)
    r(x, y, 1, 1, white)
  }
  function stamp(x, y) {
    r(x-4,y-6,9,13,ink)
    r(x-6,y-4,13,9,ink)
    r(x-3,y-5,7,11,jade)
    r(x-5,y-3,11,7,jade)
    r(x-3,y-5,7,1,mint)
    r(x-3,y+4,7,2,teal)
    for (let i=0; i<3; i++) r(x-4+i,y+i,2,2,white)
    for (let i=0; i<5; i++) r(x-2+i,y+2-i,2,2,white)
  }
  function stub(x, y, color) {
    r(x+1,y,9,7,ink)
    r(x,y+1,11,5,ink)
    r(x+1,y+1,9,5,color)
    r(x+2,y+2,4,1,ink)
    r(x+2,y+4,2,1,ink)
    for (let j=1; j<=5; j+=2) r(x+7,y+j,1,1,ink)
    r(x+9,y+3,1,1,white)
  }
  function tickets() {
    // Chase the lights across the marquee, then leave them all lit.
    for (let i=0; i<13; i++) {
      if (i>4 && i<9) continue
      const lit = t>.84 || (i+Math.floor(t*23))%3===0
      r(25+4*i,7,2,2,lit?white:orange)
      if (lit) r(25+4*i,9,2,1,sun)
    }
    for (let i=0; i<4; i++) {
      const u = phase(i*.115,.6+i*.115)
      const side = i%2 ? 1 : -1
      const x = 45+side*(39+3*Math.sin(Math.PI*u)-i)
      const y = -8+u*(i<2?38:19+i)-3*bounce(u)
      stub(round(x),round(y),colors[i])
    }
    if (t>.28) {
      spark(43,5,sun,t<.65?3:1)
      spark(57,11,white,t>.65?2:1)
      // Byte smiles at the sold-out show.
      r(49,23,3,1,mint)
      r(48,22,1,1,mint)
      r(52,22,1,1,mint)
    }
  }
  function vehicle(bus) {
    const drive = phase(0,.78)
    const settle = phase(.78,1)
    const dx = round(-68*(1-drive)**2+4*(1-settle))
    const dy = drive<1 ? -round(Math.sin(drive*23)) : -round(2*bounce(settle))
    // Copy the freshly painted vehicle, including its shadow, in one pixel move.
    if (dx || dy) {
      ctx.save()
      ctx.globalCompositeOperation = 'copy'
      ctx.drawImage(canvas,dx*2,dy*2)
      ctx.restore()
    }
    for (let i=0; i<5; i++) {
      const drift = round((i*20+6-64*drive+100)%100)
      r(drift,38,7,1,drive===1?teal:sky)
      if (drive<1) r(dx+5-(drift%20),9+5*i,7+i,1,colors[i%4])
    }
    for (const cx of bus?[33,69]:[37,71]) {
      const angle = (dx/6)*Math.PI
      r(cx+dx+round(2*Math.cos(angle)),31+dy+round(2*Math.sin(angle)),1,1,white)
    }
    if (bus) {
      // A pass floats down to the doors and gets punched.
      const u = phase(.24,.82)
      const x = round(75-20*u)+dx
      const y = round(-7+30*u-4*bounce(u))+dy
      stub(x,y,mint)
      if (u===1) {
        r(x+8,y+2,2,2,ink)
        spark(x+9,y,white,t<.91?3:1)
      }
      if (t>.74) spark(48+dx,5+dy,sun)
    } else {
      // The headlight comes on and the parcel earns a delivered stamp.
      for (let i=0; i<3; i++) r(dx+84+i*3,dy+25-i,3,1+2*i,i===0?white:gold)
      if (t>.56) {
        stamp(dx+54,dy+15-round(24*(1-phase(.56,.77))**2))
        if (t>.77) spark(dx+61,dy+9,sun)
      }
    }
  }
  function refill() {
    for (const [x,top,old,delay] of [[28,11,15,0],[55,15,22,.13]]) {
      const u = phase(delay,.76+delay)
      const level = round(old+(top-old)*u)
      // Repaint the glass, keeping the measuring marks and droplet logo.
      r(x+2,top,18,30-top,'#22427e')
      r(x+2,level,18,30-level,'#2756b1')
      r(x+2,level,16,28-level,blue)
      r(x+2,level,17,2,sky)
      r(x+5+round(2*Math.sin(14*u)),level,5,1,mint)
      r(x+3,top,1,29-top,'#a8faff')
      for (let y=top+1; y<28; y+=3) r(x+16,y,3,1,ice)
      for (let i=0; i<4; i++) {
        const y = 28-Math.floor((u*2+i*.25)%1*(27-level))
        r(x+(i%2?5:14),y,1,1,white)
      }
      const cy = x===28?20:22
      for (let i=0; i<4; i++) r(x+10-i,cy-4+i*2,i*2+1,2,white)
      r(x+8,cy+4,5,1,white)
      r(x+9,cy+5,3,1,white)
      r(x+8,cy+2,2,2,sky)
      if (u===1) spark(x+18,top-4,sun)
    }
    for (let i=0; i<6; i++) {
      const u = phase(.045*i,.71+.045*i)
      const x = round(22-(i%3+2)*4*u)
      const y = round(29+7*u-13*bounce(u))
      if (u===1) r(x-1,y,5,1,sky)
      else {
        r(x,y-2,1,3,sky)
        r(x-1,y,3,2,blue)
        r(x-1,y,1,1,white)
      }
    }
  }
  function badges() {
    // The scanner writes the initials from the first test, Ada Lovelace.
    const scan = phase(0,.55)
    if (scan>.42) {
      r(50,15,20,10,white)
      const letters = ['01110 10000','10001 10000','11111 10000','10001 10000','10001 11111']
      letters.forEach((row,j)=>{
        for (let i=0;i<row.length;i++) if (row[i]==='1') r(52+i,16+j,1,1,teal)
      })
      r(52,23,10,1,'#7888bb')
    }
    if (scan<1) {
      const y = round(10+21*scan)
      r(24,y,52,1,mint)
      r(28,y+1,44,1,white)
      spark(29+round(39*scan),y,white)
    }
    if (t>.46) {
      const u = phase(.46,.78)
      const y = round(24-34*(1-u)**2-2*bounce(phase(.78,1)))
      for (const x of [66,72]) {
        r(x,y+3,4,8,'#ba355f')
        r(x+1,y+3,2,7,pink)
      }
      stamp(70,y)
      if (u===1) spark(76,y-5,sun)
    }
  }
  function orders() {
    // Lift the front carton from the pallet. The remaining parcels stay put.
    const u = phase(.04,.83)
    const x = round(42-40*u)
    const y = round(19+4*u-18*bounce(u)-2*bounce(phase(.83,1)))
    ctx.clearRect(43*2,20*2,15*2,12*2)
    r(42,19,1,13,ink)
    r(43,19,15,1,ink)
    r(58,19,1,13,ink)
    r(43,31,15,1,ink)
    if (u>0 && u<1) {
      r(x+18,y+4,8,1,mint)
      r(x+19,y+8,4,1,white)
      spark(x+18,y+1,gold,1)
    }
    r(x,y,17,13,ink)
    r(x+1,y+1,15,11,'#bc5b36')
    r(x+1,y+1,13,10,'#f59c4a')
    r(x+1,y+1,13,1,'#ffdd86')
    r(x+1,y+3,15,1,'#cb6b37')
    r(x+6,y+1,3,5,sun)
    r(x+2,y+8,5,3,white)
    r(x+3,y+9,3,1,'#9a5160')
    if (u===1) {
      r(2,36,17,1,ink)
      spark(10,y-4,sun,3)
      spark(78,8,mint)
    }
  }
  const painters = {tickets, delivery:()=>vehicle(false), water:refill,
    badges, orders, passes:()=>vehicle(true)}
  if (!Object.prototype.hasOwnProperty.call(painters,id)) return
  painters[id]()
  // Four starbursts frame each finished project, even with motion disabled.
  const pop = phase(.55,1)
  if (pop) {
    for (const [x,y,dir,i] of [[11,8,-1,0],[86,6,1,1],[88,30,1,2],[16,22,-1,3]]) {
      spark(x+round(5*pop)*dir, y-round(4*bounce(pop)), colors[i], 1+round(2*bounce(pop)))
    }
  }
}
