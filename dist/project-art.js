// Original miniatures for the project chooser. Each art pixel is two canvas pixels.
function paintProject(canvas, projectId) {
  canvas.width = 200
  canvas.height = 80
  const ctx = canvas.getContext('2d')
  const ink = '#101532', shade = '#282553', purple = '#5a5089'
  const white = '#fffcef', ice = '#c5e6ff', steel = '#7888bb'
  const pink = '#ff698f', rose = '#ba355f', wine = '#822654'
  const gold = '#ffc343', lemon = '#fff599', orange = '#dd7333'
  const mint = '#66ffdc', jade = '#1fb799', teal = '#166b79'
  const blue = '#528aff', sea = '#2756b1', sky = '#75dbff'
  function r(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x * 2, y * 2, w * 2, h * 2)
  }
  // Rounded corners in a square pixel grid.
  function tile(x, y, w, h, color, cut = 1) {
    if (w <= 2 * cut || h <= 2 * cut) return r(x, y, w, h, color)
    r(x + cut, y, w - 2 * cut, h, color)
    r(x, y + cut, w, h - 2 * cut, color)
  }
  function panel(x, y, w, h, color) {
    tile(x, y, w, h, ink)
    tile(x + 1, y + 1, w - 2, h - 2, color)
  }
  function spark(x, y, color) {
    r(x - 1, y, 3, 1, color)
    r(x, y - 2, 1, 5, color)
    r(x, y, 1, 1, white)
  }
  function shadow(x, w) {
    tile(x, 34, w, 4, '#171938', 1)
    r(x - 2, 35, w + 4, 1, '#362e69')
    r(x + 4, 34, w - 8, 2, ink)
  }
  function glass(x, y, w, h) {
    panel(x, y, w, h, sea)
    r(x + 1, y + 2, w - 2, h - 4, blue)
    for (let i = 0; i < h - 4; i++) {
      r(x + w - 4 - i, y + 2 + i, 2, 1, sky)
      r(x + w - 2 - i, y + 2 + i, 1, 1, ice)
    }
    r(x + 1, y + h - 2, w - 2, 1, purple)
  }
  function wheel(x) {
    tile(x - 5, 26, 11, 10, ink, 2)
    tile(x - 4, 27, 9, 8, purple, 2)
    tile(x - 4, 28, 9, 7, shade, 2)
    tile(x - 2, 29, 5, 5, steel)
    r(x - 1, 29, 3, 2, ice)
    r(x - 1, 31, 2, 2, purple)
  }
  function parcel(x, y, w, h) {
    const band = x + Math.floor(w / 2) - 2
    r(x, y, w, h, ink)
    r(x + 1, y + 1, w - 2, h - 2, '#a94f40')
    r(x + 1, y + 1, w - 4, h - 3, '#f59c4a')
    r(x + 1, y + 1, w - 4, 1, '#ffdd86')
    r(x + w - 3, y + 1, 2, h - 2, '#bc5b36')
    r(x + 1, y + 3, w - 2, 1, '#cb6b37')
    r(band, y + 1, 3, 5, lemon)
    r(band + 1, y + 5, 1, 1, '#f59c4a')
    r(x + 2, y + h - 5, 5, 3, white)
    r(x + 3, y + h - 4, 3, 1, '#9a5160')
  }
  // Byte looks out from the ticket window and the ID photo.
  function byte(x, y) {
    r(x + 6, y - 2, 1, 3, ink)
    tile(x + 5, y - 4, 3, 3, mint)
    panel(x + 3, y + 8, 7, 6, ice)
    r(x + 5, y + 10, 3, 2, gold)
    tile(x - 1, y + 3, 15, 5, ink)
    r(x, y + 4, 13, 2, jade)
    panel(x, y, 13, 10, steel)
    tile(x + 1, y + 1, 10, 7, white)
    tile(x + 2, y + 3, 9, 5, ink)
    r(x + 4, y + 4, 1, 2, mint)
    r(x + 8, y + 4, 1, 2, mint)
    r(x + 6, y + 6, 1, 1, mint)
  }
  function tickets() {
    shadow(21, 58)
    panel(29, 11, 42, 25, rose)
    r(31, 12, 38, 22, pink)
    r(33, 15, 34, 13, wine)
    r(34, 15, 32, 12, shade)
    glass(34, 16, 10, 10)
    glass(56, 16, 10, 10)
    byte(44, 17)
    r(27, 26, 46, 3, ink)
    r(28, 26, 44, 2, gold)
    r(30, 26, 40, 1, lemon)
    r(30, 29, 40, 4, pink)
    for (let x = 32; x < 69; x += 4) r(x, 29, 2, 5, white)
    panel(27, 33, 46, 3, wine)
    // A neon star tops the striped awning.
    for (let i = 0; i < 9; i++) {
      tile(23 + i * 6, 10, 6, 6, (i % 2) ? '#e7a5a5' : wine)
      tile(23 + i * 6, 10, 6, 5, (i % 2) ? white : pink)
    }
    panel(22, 5, 56, 7, rose)
    r(24, 6, 52, 1, pink)
    for (let x = 25; x <= 74; x += 4) {
      r(x, 8, 2, 2, orange)
      r(x, 7, 2, 2, lemon)
    }
    tile(42, 2, 16, 13, wine, 2)
    tile(43, 3, 14, 11, '#e94365', 2)
    ;['    ##    ', '    ##    ', '   ####   ', '##########', ' ######## ',
      '  ######  ', '  ######  ', '  ##  ##  ', ' ##    ## '].forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '#') r(45 + i, 4 + j, 1, 1, j < 5 ? lemon : gold)
      }
    })
    spark(17, 17, gold)
    spark(81, 24, mint)
  }
  function delivery() {
    shadow(18, 66)
    panel(27, 6, 35, 23, steel)
    tile(28, 7, 32, 19, white)
    r(28, 22, 32, 4, gold)
    r(28, 25, 32, 2, orange)
    // The side panel carries a parcel with speed lines.
    parcel(41, 10, 13, 11)
    r(33, 12, 6, 1, orange)
    r(30, 15, 9, 1, orange)
    r(35, 18, 4, 1, orange)
    panel(61, 11, 16, 20, rose)
    tile(62, 12, 14, 14, pink)
    panel(72, 20, 11, 11, rose)
    tile(70, 21, 12, 6, pink)
    glass(64, 13, 12, 9)
    r(64, 23, 4, 1, wine)
    r(78, 24, 4, 3, lemon)
    r(80, 24, 2, 2, white)
    panel(25, 28, 59, 4, steel)
    r(28, 29, 52, 1, ice)
    r(25, 27, 3, 2, pink)
    wheel(37)
    wheel(71)
    r(18, 12, 6, 1, sky)
    r(12, 16, 11, 1, mint)
    r(20, 21, 4, 1, ice)
    spark(67, 6, lemon)
    spark(86, 16, mint)
  }
  function water() {
    shadow(20, 61)
    // Steel pipes with brass connectors lead into the two tanks.
    panel(39, 22, 27, 5, steel)
    r(40, 23, 24, 1, ice)
    panel(20, 16, 15, 5, steel)
    panel(20, 17, 5, 14, steel)
    r(21, 17, 10, 1, white)
    r(21, 17, 1, 13, ice)
    r(20, 26, 5, 2, gold)
    for (const [x, top, level] of [[28, 7, 15], [55, 11, 22]]) {
      const h = 33 - top
      panel(x + 6, top - 4, 10, 6, steel)
      r(x + 7, top - 3, 8, 1, ice)
      panel(x, top, 22, h, steel)
      tile(x + 1, top + 1, 19, h - 2, ice, 2)
      tile(x + 2, top + 3, 18, h - 6, '#22427e')
      r(x + 2, level, 18, 30 - level, sea)
      r(x + 2, level, 16, 28 - level, blue)
      r(x + 2, level, 17, 2, sky)
      r(x + 4, level - 1, 5, 2, mint)
      r(x + 12, level, 6, 1, mint)
      r(x + 3, top + 4, 1, h - 8, '#a8faff')
      for (let y = top + 5; y < 28; y += 3) r(x + 16, y, 3, 1, ice)
      const cy = x === 28 ? 20 : 22
      for (let i = 0; i < 4; i++) r(x + 10 - i, cy - 4 + i * 2, i * 2 + 1, 2, white)
      r(x + 8, cy + 4, 5, 1, white)
      r(x + 9, cy + 5, 3, 1, white)
      r(x + 8, cy + 2, 2, 2, sky)
      panel(x - 1, top, 24, 4, teal)
      r(x, top + 1, 20, 1, mint)
      panel(x - 1, 30, 24, 5, teal)
      r(x, 31, 21, 1, mint)
    }
    spark(22, 9, mint)
    spark(81, 18, ice)
  }
  function badges() {
    shadow(27, 46)
    // Two strands join the metal clasp behind the badge.
    for (let i = 0; i < 8; i++) {
      r(36 + i, 1 + i, 7, 1, rose)
      r(37 + i, 1 + i, 4, 1, pink)
      r(57 - i, 1 + i, 7, 1, teal)
      r(58 - i, 1 + i, 4, 1, mint)
    }
    tile(25, 8, 50, 27, ink, 2)
    tile(26, 9, 48, 25, steel, 2)
    tile(26, 9, 47, 23, white, 2)
    tile(26, 9, 47, 5, jade)
    r(27, 10, 44, 1, mint)
    panel(44, 6, 12, 6, steel)
    r(46, 7, 8, 2, ice)
    r(47, 9, 6, 2, shade)
    tile(29, 15, 19, 16, blue)
    r(30, 16, 17, 14, '#9cdcff')
    byte(32, 18)
    r(31, 30, 16, 2, white)
    r(51, 16, 12, 2, purple)
    r(51, 20, 18, 1, steel)
    r(51, 23, 13, 1, steel)
    for (let i = 0; i < 19; i++) {
      if (i % 3 !== 1 && i !== 9) r(51 + i, 26, 1, 4, shade)
    }
    spark(20, 17, lemon)
    spark(80, 22, mint)
  }
  function orders() {
    shadow(19, 62)
    panel(22, 31, 56, 5, '#a64c3e')
    r(23, 32, 54, 1, '#ffbd63')
    for (let x = 26; x < 76; x += 10) r(x, 34, 6, 2, ink)
    parcel(44, 5, 22, 15)
    parcel(28, 9, 17, 16)
    parcel(24, 18, 19, 14)
    parcel(42, 19, 17, 13)
    parcel(58, 15, 18, 17)
    // A green inspection seal with a check.
    tile(66, 6, 13, 13, ink, 3)
    tile(67, 7, 11, 11, jade, 2)
    r(69, 7, 7, 1, mint)
    for (let i = 0; i < 3; i++) r(69 + i, 12 + i, 2, 2, white)
    for (let i = 0; i < 5; i++) r(71 + i, 14 - i, 2, 2, white)
    spark(21, 12, mint)
    spark(82, 25, lemon)
  }
  function passes() {
    shadow(18, 64)
    panel(22, 7, 55, 24, orange)
    tile(23, 8, 52, 20, gold)
    r(25, 8, 48, 1, lemon)
    panel(29, 5, 24, 4, steel)
    r(31, 6, 19, 1, ice)
    r(23, 11, 53, 12, shade)
    for (const x of [24, 34, 44, 65]) glass(x, 11, 10, 11)
    r(23, 24, 53, 2, white)
    r(23, 26, 53, 1, rose)
    panel(54, 11, 11, 19, teal)
    r(55, 12, 9, 10, sky)
    r(55, 23, 9, 4, jade)
    r(59, 12, 1, 17, shade)
    r(23, 23, 3, 2, pink)
    r(73, 23, 3, 2, lemon)
    panel(21, 29, 57, 3, steel)
    wheel(33)
    wheel(69)
    // Two travel passes, one perforated edge and a small punch mark.
    panel(11, 19, 15, 10, pink)
    r(12, 20, 12, 1, '#ffb1bd')
    panel(14, 23, 16, 10, mint)
    r(16, 25, 7, 2, teal)
    r(16, 28, 5, 1, jade)
    for (let y = 24; y < 32; y += 2) r(25, y, 1, 1, teal)
    r(28, 27, 2, 2, ink)
    spark(17, 10, ice)
    spark(82, 17, lemon)
  }
  const painters = {tickets, delivery, water, badges, orders, passes}
  if (Object.prototype.hasOwnProperty.call(painters, projectId)) painters[projectId]()
}
