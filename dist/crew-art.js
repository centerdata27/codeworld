// Little companions share a 22-pixel drawing grid. The bottom edge rests on y.
function paintBuddy(ctx, id, x, y, s = 1, phase = 0) {
  crewPixels(ctx, Number(id), x, y, s, phase)
}

function paintEgg(ctx, x, y, s = 1, phase = 0) {
  crewPixels(ctx, 8, x, y, s, phase)
}

function crewPixels(ctx, id, x, y, s, phase) {
  const palettes = [
    ['#fffaa4', '#ffd34f', '#f49728', '#de5c29'],
    ['#b0ffde', '#55ebac', '#24b28f', '#126878'],
    ['#ffdaeb', '#ff94c1', '#ec6098', '#a83978'],
    ['#ffe39a', '#ff9845', '#e8572a', '#972746'],
    ['#f8c2ff', '#b98bff', '#8650db', '#5435aa'],
    ['#9dfff1', '#49e3eb', '#248ecb', '#235196'],
    ['#fff6ff', '#dccbff', '#a186e1', '#675aa5'],
    ['#fff8de', '#ffb056', '#e86b36', '#635278'],
    ['#efffe4', '#82ffcc', '#22cda3', '#168e99']
  ]
  if (!palettes[id]) return
  const [a,b,c,d] = palettes[id]
  const colors = {
    a,b,c,d, k:'#11142f', n:'#342b54', v:'#646098', w:'#ffffff',
    i:'#fdf3d7', j:'#ffa9aa', p:'#ff6d89', r:'#d7385b', m:'#60ffde',
    s:'#cde9ff', g:'#ffc839', y:'#fff69c', o:'#e68b2a', t:'#188889',
    f:'#86e65b', l:'#d7ff72', h:'#39985e'
  }
  const grid = Array.from({length:22}, () => Array(22).fill('.'))
  function draw(left, top, rows) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') grid[top + j][left + i] = row[i]
      }
    })
  }
  const blink = phase > 0 && (phase + id * .31) % 3.5 > 3.34
  const wave = Math.sin(phase * 5 + id) > .3 ? 1 : 0
  const twitch = Math.sin(phase * 3 + id) > .85 ? 1 : 0
  function eye(x, y) {
    draw(x, y, blink ? ['..','kk'] : ['wk','kk','kn'])
  }

  if (id === 0) { // Peep
    draw(8, 2, ['.aa..a','..baab','...bc'])
    const flap = Math.sin(phase * 9) > 0
    draw(1, flap ? 10 : 12, flap
      ? ['aa','aba','abbc','cbbc','.cc']
      : ['..aa','.abc','abbc','accc','c.c'])
    draw(17, flap ? 10 : 12, flap
      ? ['..aa','.aba','cbba','cbbc','.cc']
      : ['aa','cba','cbba','ccca','.c.c'])
    draw(5, 18, ['.cc......cc','cccg....gccc','ddc......cdd'])
    draw(4, 5, [
      '....aaaaaa','..aawaaabbbb','.aawaaabbbbbc','.aabbbbbbbbbc',
      'abbbbbbbbbbbbc','abbbbbbbbbbbbc','abbbbbbbbbbbbc',
      'abbjjbbbbjjbbc','babbbcaacbbbbc','.bbbbaaaabbbc',
      '.bbbaaiiaabbc','.cbbaaiiaabcc','..cbbaaaabbc','....cccccc'
    ])
    eye(7, 9)
    eye(13, 9)
    draw(9, 11, ['.cc.','cggc','.dd.'])
    draw(5, 12, ['pp........pp'])
  } else if (id === 1) { // Sprig
    draw(3, 1 + twitch, [
      'llff........ffff','flfff.....ffllfh','.ffhhf...fflfhh',
      '..hhhff.ffffhh','.....hhhthhh','.......th'
    ])
    draw(4, 7, [
      '....aaaaaa','..aawaaabbbb','.aawaaabbbbbc','aabbbbbbbbbbbc',
      'abbbbbbbbbbbbc','abbbbbbbbbbbbc','bbbbbbbbbabbcc','bbbaaaaaaaabcc',
      '.ccbaaaaaabcc','..bcbaaaabcc','..bcbaaabbcc',
      '.abcbbbbbbcbc','.bac.cccc.abc','.bcc......bcc'
    ])
    draw(2, 14 - wave, ['.aa','abc','bcc','.d'])
    draw(17, 14 + wave, ['aa','cba','ccb','.d'])
    eye(7, 10)
    eye(13, 10)
    draw(5, 13, ['jj...kk...jj'])
    draw(7, 15, ['lf.i..fl','.fiyif','..hih'])
    draw(8, 7, ['.fff','ffhff'])
  } else if (id === 2) { // Pip
    draw(5, 1 + twitch, [
      '.aaa','aapab','appab','apjab','apjab','apjab','aajbb','.abbc'
    ])
    draw(12, 2, [
      '..aaaa','.aabbba','aapjbbb','apjabcc','apjab..','abbb...'
    ])
    draw(3, 7, [
      '....abbbbbbb','..aaabbbbbbbbc','.aabbbbaabbbbbc',
      '.abbbbaaabbbbbc','aaaabaaaaaababcc','aabaaaaaaaaaabcc',
      '.baaaaawwaaaabc','..bbaawwwwaabc','...ccbaaaabcc',
      '...abpprrppbc','..abbaaawaabbc','..bbbaaawaabbc','..aacaaaaabcac','..bbb.....bbb'
    ])
    eye(7, 10)
    eye(13, 10)
    draw(9, 12, ['.pp.','k..k','.kk'])
    draw(5, 13, ['jj........jj'])
    draw(8, 16, ['pp..pp','prggrp','.r..r'])
    draw(15, 4 + wave, ['.pp','apa','bb.'])
  } else if (id === 3) { // Ember
    draw(15, 8 + wave, [
      '....i','...ii','..iia','..aab','.babb','.bbbc','bbbc','bbbc','bbc','cc'
    ])
    draw(2, 3, [
      'kn...........nk','kbn.........nbk','kbba.......abbk','nbpaaabbbbabpbn',
      '.bjbbbbbbbbbjc','.cbbbbbbbbbbcc','abbbbaabbbaabbc','abbbbbbbbbbbbbc',
      '.bibbbbabbbbib','..iiibbaaibii','...iiiiiiiii','....iiiiiii'
    ])
    eye(5, 9)
    eye(12, 9)
    draw(8, 11, ['.i.','iki','.n.'])
    draw(5, 15, [
      'rppppprrr','brrgyrrbcc','bbiiaaabcc','dbiiiabncc','nn.ccc.nn','vn....vn'
    ])
    draw(12, 15, ['rrppp','prrp','..r'])
    draw(2, 3 + twitch, ['kk','nbk'])
  } else if (id === 4) { // Orbit
    draw(4, 4, [
      '....aaaaaa','..aawaaabbbb','.aawaabbbbbbc','.aabbbbbbbbbc',
      'aabbbbbbbbbbbc','abbbbbbbbbbbbc','bbbbbbbbbbbbcc','bbbbbbbbbbbbcc',
      'bbbbbbbbbbbbcc','cbbbbbbbbbbccc','.cbbbbbbbbccc','..ccbbbbbccc'
    ])
    // A tilted ring slips in front of the cap.
    draw(1, 4, [
      '................gggo','..................og','.................gg.',
      '...............ggg..','..gg.........ggg....','gg........gggy......',
      'gy.....gggy.........','.gggyyyg............'
    ])
    draw(12, 2, ['..y..','.yyy.','yywyy','.yyy.','..y..'])
    eye(7, 11)
    eye(13, 11)
    draw(5, 14, ['pp..k..k..pp'])
    draw(2, 15, [
      '...cbbbbbbbbbbc','..cbbaabbbbaabbc','abcbbccbabbccbbcba',
      'bcbcc.cbabbc.ccbcb','.cc.aacc..ccaa.cc','....bcc....ccb'
    ])
    draw(1, 15 + wave, ['a.','bb','ca','.c'])
    draw(19, 16 - wave, ['.a','bb','ac','c.'])
    draw(10, 15, ['kk'])
  } else if (id === 5) { // Nova
    draw(1, 9 + wave, [
      'ab......ab','acb...aab','accc.acbb','.cccbccb','.cdccccb',
      '..ccdccc','..dc..cc'
    ])
    draw(1, 14, ['g','gc','bc..c','bbcaba','.cbbbbbbb','..ccccccc'])
    draw(7, 3, [
      '..g.....g','..gg....gg','..oggaaaog','..aaabbbbbb','aaawbbbbbbbc',
      '.aabbbbbbbbc','abbbbbbbbbbbc','.bbbbbbbbbbbcc','cbbbbbbaaaabbc',
      '.cbbbbaaaaaacc','..bbbbaaaaaac','..cbbbaaiiic','..cbbbaaaa'
    ])
    draw(6, 15, ['..bbbaaiia','..bcbaaiia','..bcbaaia','..ccaaaac','..bbaacbc','..waa..wa'])
    draw(12, 8, blink ? ['...','kkk'] : ['kwk','kwk','kkn'])
    draw(17, 11, ['k.k','...', 'nnn','w..'])
    draw(7, 13, ['jj'])
    draw(4, 6, ['.g','gg','og','cc'])
  } else if (id === 6) { // Gizmo
    draw(9, 1, ['.mm.','mwmm','.tt.','.v..'])
    draw(3, 5, [
      '..aaaaaaaaaaaa','.aawaaabbbbbbbc','aabbbbbbbbbbbbbc',
      'abkkkkkkkkkkkkbc','abknnnnnnnnnnkbc','abknnnnnnnnnnkbc',
      'abknnnnnnnnnnkbc','abkkkkkkkkkkkkbc','.bbbbbbbbbbbbbc','..cccccccccccc'
    ])
    draw(1, 8, ['bc','mt','mt','cd'])
    draw(19, 8, ['cb','tm','tm','dc'])
    for (const offset of [7,13]) draw(offset, 9, blink ? ['..','mm'] : ['wm','mm','mt'])
    draw(10, 11, ['mm'])
    draw(6, 15, ['abbbbbbbbc','cbbggggbbc','.cbbggbbc','..cddddc','...mmmm','....mm'])
    draw(2, 15 + wave, ['.ab','aabc','bbcc','.cc.'])
    draw(16, 16 - wave, ['.ba.','cbaa','ccbb','.cc.'])
    draw(10, 19, [wave ? 'yy' : 'ww'])
  } else if (id === 7) { // Pixel
    draw(15, 10 + wave, [
      '...dd','..daa','...aa','...bb','...bb','...dd','..dda','.aaaa','aaa'
    ])
    draw(2, 3, [
      'dd..........bb','dnd........bcb','djpddaaaabbpjb','ddjddaaaabbbcb',
      'adddddaabbbbbb','aadddaaaabbbbb','aaaaaaaaaaaaaa','aaaaaaaaaaaaaa',
      'aaaaaaaaaaaaaa','.aaaaaaaaaaaa','..aaaaaaaaaa','...aaaaaabb'
    ])
    draw(3, 7, ['kkkkk..kkkkk','kwsskkkkwssk','ksksk..ksksk','ksksk..ksksk','ksssk..ksssk','.kkk....kkk'])
    if (blink) draw(4, 9, ['sss....sss','kkk....kkk'])
    draw(7, 12, ['.pp.','n..n','.nn'])
    draw(4, 15, ['rpppppprrr','bbaaggaadd','bbaaoyaaddd','abaaaaaadbb','aaa.cc.bba','aaa....aaa'])
    draw(1, 13 - twitch, ['.aa','apa','aaa','baa','.ba'])
  } else if (id === 8) { // A mystery egg
    draw(3, 2, [
      '......aaaa','....aawwaaaa','...aawwaaaaab','...awwaabbbaa',
      '..awwaabbbbaab','..awaaabbbbaab','.awwaaaabbaaaab',
      '.awaaaaaaaaabbb','.aabbaaagaaabbb','aabbbbagygaaaabb',
      'abbbbagyyygabbbc','abbbagyywyygabbc','aaabagyyyyygabbc',
      'baaabbgyyygbbbcc','bbaabbbgygbccccc','.bbbbbccgcccccd',
      '..ccbbccccccdd','...ccccccdddd','.....dddddd'
    ])
    draw(14, 6, ['cc','bc'])
    draw(6, 12, ['cb','cc'])
    draw(5, 15, ['cc','cb'])
    draw(10, 4, ['ww'])
    draw(15, 13, ['bb','cc'])
    draw(11, 9, ['y'])
    const light = wave ? 'y' : 'w'
    draw(1, 5 + wave, ['.g.','g'+light+'g','.g.'])
    draw(18, 13 - wave, ['.m.','mwm','.m.'])
    draw(16, 2, [light])
  }

  // Outline the whole silhouette, then merge each run of like-colored pixels.
  const left = Math.round(x) - 11 * s
  const top = Math.round(y) - 22 * s
  for (let j = 0; j < 22; j++) {
    let start = 0, last = '.'
    for (let i = 0; i <= 22; i++) {
      let key = grid[j][i] || '.'
      if (key === '.' && i < 22) {
        const touches = (u, v) => grid[v] && grid[v][u] && grid[v][u] !== '.'
        if (touches(i-1,j) || touches(i+1,j) || touches(i,j-1) || touches(i,j+1)) key = 'k'
      }
      if (key !== last) {
        if (last !== '.') {
          ctx.fillStyle = colors[last]
          ctx.fillRect(left + start * s, top + j * s, (i - start) * s, s)
        }
        start = i
        last = key
      }
    }
  }
}
