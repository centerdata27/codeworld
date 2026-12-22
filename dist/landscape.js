// A still background, painted one pixel at a time in the game's low resolution.
function drawLandscape(ctx, w, h, seed = 1) {
  let state = (seed | 0) + 41311
  function random(n) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return Math.floor(n * state / 4294967296)
  }
  function box(x, y, width, height, color) {
    ctx.fillStyle = color
    ctx.fillRect(Math.floor(x), Math.floor(y), width, height)
  }
  function dot(x, y, color) {
    box(x, y, 1, 1, color)
  }
  function mix(a, b, t) {
    let result = '#'
    for (let i = 1; i < 7; i += 2) {
      let x = parseInt(a.slice(i, i + 2), 16)
      let y = parseInt(b.slice(i, i + 2), 16)
      result += Math.round(x + (y - x) * t).toString(16).padStart(2, '0')
    }
    return result
  }
  const sky = [[0, '#25225c'], [15, '#41369b'], [33, '#8c62d3'],
    [48, '#ed8ac1'], [60, '#ffb399'], [70, '#ffe6b6'], [84, '#eb9ad6'],
    [95, '#8c73d8'], [110, '#4c47a0']]
  const glow = Math.floor(w * .55)
  for (let i = 1; i < sky.length; i++) {
    const [y0, a] = sky[i - 1]
    const [y1, b] = sky[i]
    for (let y = y0; y < y1; y++) {
      box(0, y, w, 1, mix(a, b, (y - y0) / (y1 - y0)))
    }
  }
  // Starlight and a pair of bright meteor trails.
  for (let i = 0; i < w * .38; i++) {
    const x = random(w), y = random(37)
    dot(x, y, ['#9e8cdb', '#8577d5', '#c4b7ed', '#fee3ea'][random(4)])
  }
  function sparkle(x, y) {
    box(x - 1, y, 3, 1, '#b1acff')
    box(x, y - 1, 1, 3, '#ded4fd')
    dot(x, y, '#fffadb')
  }
  sparkle(w * .57, 12)
  sparkle(w * .335, 21)
  sparkle(w * .96, 9)
  for (const [x, y] of [[w * .67, 18], [w * .27, 10]]) {
    for (let i = 0; i < 7; i++) {
      box(x + 2 * i, y - i, 2, 1, mix('#fcdda9', '#6251b1', i / 6))
    }
    dot(x, y, '#fffede')
  }

  // A peach-coloured planet with the front half of the ring crossing its disk.
  const px = Math.round(w * .84), py = 22
  const radius = w < 240 ? 10 : 12
  for (let y = -18; y <= 18; y++) {
    for (let x = -26; x <= 26; x++) {
      const distance = Math.hypot(x, y)
      const u = x * .93 - y * .37, v = x * .37 + y * .93
      const ring = Math.hypot(u, v * 4.3) / radius
      if (distance < radius + 6) {
        const ySky = py + y
        const j = sky.findIndex(stop => stop[0] >= ySky)
        const [a, first] = sky[j - 1], [b, last] = sky[j]
        const base = mix(first, last, (ySky - a) / (b - a))
        dot(px + x, py + y, mix('#ffc5c4', base, distance / (radius + 6)))
      }
      if (distance < radius) {
        let col = '#fff1c9'
        if (v > -4) col = '#ffdfa1'
        if (v > -1 && v < 1) col = '#ffbe9a'
        if (v > 5) col = '#ffb599'
        if (Math.hypot(x + 4, y + 4) > radius + 1) col = '#f595ad'
        if (Math.hypot(x + 2, y + 2) > radius + .7) col = '#d780b4'
        if (distance > radius - 1 && x + y < 0) col = '#fffad9'
        if (v > 0 && ring > 1.92 && ring < 2.36) col = '#ee899c'
        dot(px + x, py + y, col)
      }
      if (ring > 1.38 && ring < 1.98 && (v >= 0 || distance >= radius)) {
        dot(px + x, py + y, ring > 1.72 ? '#ffdfa8' : '#f9a9b5')
      }
    }
  }
  // Each cloud is a row of stepped domes with a flat, sunlit underside.
  function cloud(x, y, width, depth, colors) {
    let domes = []
    for (let i = 0; i < 11; i++) {
      const center = random(width)
      domes.push([center, 4 + random(12), .2 + (1 - Math.abs(center / width - .5) * 2) * (.35 + random(55) / 100)])
    }
    for (let i = 0; i < width; i++) {
      let height = 0
      for (const [center, radius, scale] of domes) {
        const curve = Math.max(0, 1 - ((i - center) / radius) ** 2)
        height = Math.max(height, Math.sqrt(curve) * scale)
      }
      const size = 1 + Math.floor(height * depth)
      box(x + i, y - size, 1, size, colors[0])
      if (size > 3) box(x + i, y - size + 1, 1, size - 1, colors[1])
      if (size > 2) dot(x + i, y - 1, colors[2])
    }
    for (let i = 0; i < width / 7; i++) {
      box(x + random(width + 10) - 10, y + random(4), 3 + random(12), 1, colors[2])
    }
  }
  const high = ['#ac72cd', '#7a54b6', '#c27dd3']
  const middle = ['#ea8bcb', '#b66bcc', '#ffb3c6']
  const low = ['#ffb2b2', '#f491b0', '#ffccad']
  cloud(-20, 28, Math.floor(w * .21), 13, high)
  cloud(w * .32, 30, Math.floor(w * .15), 7, high)
  cloud(w * .9, 38, Math.floor(w * .2), 12, middle)
  cloud(w * .575, 41, Math.floor(w * .15), 5, middle)
  cloud(w * .19, 46, Math.floor(w * .29), 11, middle)
  cloud(w * .82, 51, Math.floor(w * .16), 5, low)
  cloud(w * .48, 55, Math.floor(w * .13), 3, low)
  cloud(w * .24, 57, Math.floor(w * .18), 4, low)

  const water = 81
  // Angular peaks with broken ridges facing the sunset.
  function peak(x, y, span, shade, face, edge) {
    const dir = x > glow ? -1 : 1
    const slope = span / (water - y)
    const phase = random(50)
    for (let i = 0; i <= water - y; i++) {
      const width = Math.floor(i * slope)
      const left = width + Math.floor(2 * Math.sin(i / 3)) + random(2)
      const right = width + Math.floor(2 * Math.sin(i / 2)) + random(2)
      const tip = x + Math.floor(Math.sin(i * .22 + phase) * i * .11)
      box(tip - left, y + i, left + right + 1, 1, shade)
      const faceWidth = dir === 1 ? right : left
      let start = Math.floor(i * .24 + Math.sin(i * .56) * i * .12)
      if (i > 11 && i % 10 < 3) start += 3
      if (faceWidth > start) {
        box(dir === 1 ? tip + start : tip - faceWidth, y + i, faceWidth - start, 1, face)
      }
      if (i > 6 && i < 24) {
        const line = Math.floor((i - 6) * .72 * slope)
        box(tip + dir * line, y + i, Math.min(3, Math.floor(i / 6)), 1, shade)
        box(tip - dir * line, y + i, Math.min(2, Math.floor(i / 9)), 1, face)
      }
      if (i < 10 || random(6) === 0) box(tip + dir * faceWidth, y + i, 1 + random(2), 1, edge)
    }
  }
  for (let x = 0; x < w + 20; x += 16 + random(13)) {
    peak(x, 58 + random(13), 17 + random(20), '#cf7cb4', '#f39eb6', '#ffd8ac')
  }
  for (const [x, y, size] of [[.05, 40, 56], [.22, 56, 36], [.4, 47, 45], [.71, 51, 55], [.94, 39, 62]]) {
    peak(w * x, y, Math.min(size, w * .21), '#7550a8', '#a96ac2', '#ffc5bf')
  }
  peak(w * .335, 53, 35, '#534293', '#7954aa', '#b87dcd')
  peak(w * .83, 56, 36, '#534293', '#7954aa', '#b87dcd')
  function pine(x, y, height, color) {
    box(x, y - height, 1, height, color)
    for (let j = 2; j < height - 1; j++) {
      const width = Math.floor((j + 1) * .4 * (.76 + (j + 1) % 3 * .15))
      box(x - width, y - height + j, 2 * width + 1, 1, color)
    }
  }
  // The far bank and its reflected silhouette.
  for (let x = 0; x < w; x++) {
    const rise = Math.min(1, Math.abs(x - glow) / (w * .22))
    const depth = 2 + Math.floor((9 + 5 * Math.sin(x * .082) + 3 * Math.cos(x * .18)) * rise)
    box(x, water - depth, 1, depth + 1, '#473981')
    box(x, water + 1, 1, Math.floor(depth * .7), '#7055ab')
    if (x % 4 === 0) pine(x, water - depth + 2, 2 + random(4) + Math.floor(rise * 6), '#473981')
  }
  for (let i = 0; i < w * .66; i++) {
    const x = random(w)
    const bright = Math.abs(x - glow) < Math.min(34, w / 9)
    box(x, 82 + random(23), 2 + random(9), 1, bright ? '#ffc4bc' : '#9b7ada')
  }
  for (let i = 0; i < 20; i++) {
    const y = 82 + random(21)
    box(glow - 8 + random(13), y, 2 + random(7), 1, '#ffdeaa')
  }
  for (let x = 0; x < w; x++) {
    const slope = Math.abs(x - glow) / w
    const depth = Math.floor(24 - 70 * slope + Math.sin(x * .09) * 3)
    const y = water + depth
    if (depth > h - water) continue
    box(x, y, 1, h - y, '#241f54')
    if (x % 6 === 0) pine(x, y + 3, 5 + random(8) + Math.max(0, -depth), '#241f54')
  }
  for (let x = 0; x < w; x += 4 + random(7)) {
    const edge = Math.min(x, w - x) / w
    if (edge < .32) pine(x, h + 5, 31 + random(22) - Math.floor(edge * 105), '#191940')
  }
  // Small pieces of land floating above the valley.
  function island(x, y, radius) {
    for (let i = -radius; i <= radius; i++) {
      const length = Math.floor((radius - Math.abs(i)) * .65) + random(3)
      box(x + i, y, 1, length + 1, i < 0 ? '#362766' : '#563779')
      if (i % 3 === 0) dot(x + i, y + 1, '#7454a2')
      box(x + i, y - 1, 1, 2, '#397086')
      dot(x + i, y - 1, '#7ad9b9')
    }
    pine(x - 2, y - 1, radius + 1, '#28265d')
    pine(x + 2, y - 1, Math.floor(radius * .7), '#37366e')
    dot(x + 3, y + radius + 1, '#65498b')
    box(x - 2, y + radius + 2, 2, 2, '#553b82')
  }
  island(Math.floor(w * .467), 40, w < 245 ? 6 : 10)
  island(Math.floor(w * .18), 34, 6)
  if (w >= 350) island(Math.floor(w * .982), 48, 6)
}
