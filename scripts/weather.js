(() => {
  const modes = ['clear', 'rain', 'snow', 'aurora']
  const skies = {
    rain: {
      night: ['#0d101c', '#212846', '#535881', '#b58a9f'],
      day: ['#acc3d5', '#c4d3df', '#a5b5ca', '#ffe2ce'],
      glow: ['#ffcfa3', '#b594ba8f', '#8270ba00'],
      disk: ['#fff2d7', '#f2ced5', '#bb97c0'],
      lake: ['#967ba2', '#43415f', '#232435'],
      ridges: [['#826580','#c493a6'], ['#5f5072','#a37c96'], ['#433e60','#6f6389'], ['#2a2a46','#514066'], ['#1c1d33','#413450']],
      clouds: ['#3d3855', '#665873', '#ae859d'],
      reflection: ['#c698bd', '#ffe6c6']
    },
    snow: {
      night: ['#0b1425', '#243966', '#667fa8', '#ffaf9a'],
      day: ['#87bdef', '#c2e1fc', '#f0f3fa', '#fff7c6'],
      glow: ['#ffc8ad', '#ffa2958f', '#e0b7db00'],
      disk: ['#ffffff', '#ffedca', '#ffb39f'],
      lake: ['#ba99b1', '#54619b', '#28375c'],
      ridges: [['#ab819e','#ffc4c0'], ['#716691','#d2c6ed'], ['#454c7d','#a7b9eb'], ['#2a365c','#6e8cb6'], ['#18243d','#4768a3']],
      clouds: ['#404e81', '#765d80', '#eb96a7'],
      reflection: ['#edacb9', '#ffecce']
    },
    aurora: {
      night: ['#0d1125', '#142a54', '#3f5194', '#de81b6'],
      day: ['#77bfe8', '#b0e4ee', '#dffff7', '#ffe6ad'],
      glow: ['#b3f8ff', '#88bcfa63', '#5ca9fa00'],
      disk: ['#f6fffe', '#baf4ff', '#b3bcff'],
      lake: ['#956fb0', '#314580', '#162249'],
      ridges: [['#79599c','#f198cd'], ['#5c498b','#b38dde'], ['#3b3975','#7d76c0'], ['#222657','#554c9b'], ['#151936','#2c376e']],
      clouds: ['#29426b', '#58548a', '#9379ba'],
      reflection: ['#6fade6', '#c1fbfb']
    }
  }
  const coldDay = [['#b3a1bb','#fff9ee'], ['#8c95ba','#f2f6ff'], ['#5d78a3','#c4e2fe'], ['#485b85','#92adcf'], ['#394665','#8796bf']]

  function icon(canvas, mode, day) {
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const shapes = {
      clear: [
        '.......y.......',
        '...y...y...y...',
        '....y.....y....',
        '......www......',
        '.....wwyyy.....',
        '.yy.wyyyyyo.yy.',
        '....yyyyyoo....',
        '....oyyyooo....',
        '..ooooooooooo..',
        '...............',
        'oooooyyyyyooooo',
        '......ooo......',
        '....yyyyyyo....',
        '.......o.......'
      ],
      rain: [
        '......wwww.....',
        '.....wbbbba....',
        '..wwwbbbbbbaw..',
        '.wbbbbbbbbbbba.',
        'wbbbbbbbbbbbbba',
        'baaaaaaaaaaaaaa',
        '.aaaaaaaaaaaaa.',
        '...............',
        '....b...b...b..',
        '...b...b...b...',
        '...............',
        '...b...b...b...',
        '..b...b...b....'
      ],
      snow: [
        '.......b.......',
        '.....b.b.b.....',
        '......bbb......',
        '...b...b...b...',
        '...b...b...b...',
        'bbbbw..w..wbbbb',
        '.....w.w.w.....',
        '......www......',
        '.....w.w.w.....',
        'bbbbw..w..wbbbb',
        '...b...b...b...',
        '...b...b...b...',
        '......bbb......',
        '.....b.b.b.....',
        '.......b.......'
      ],
      aurora: [
        '..........pp...',
        '.........ppa...',
        '........ppab...',
        '..p....ppabb...',
        '..ppppppaabb..p',
        '..apppaaabb..pp',
        '..baaaabbb..ppa',
        '..bbbbbbb..paab',
        '..gggggg..aabbg',
        '..ggg....bbbgg.',
        '.......ggggg...',
        '....gggg.......'
      ]
    }
    const colors = day
      ? { y:'#ff9f19', o:'#cf5626', w:'#4e79b0', b:'#3475bf', a:'#674f99', p:'#dc6745', g:'#13927c' }
      : { y:'#ffd078', o:'#ff8555', w:'#fff4c9', b:'#93d8ff', a:'#818ee5', p:'#c697fc', g:'#72efcd' }
    Art.sprite(ctx, shapes[mode], colors, 1, 1)
  }

  function create(scene, rng) {
    const { w,h,sun,sy,water,radius,weather,day,compact,immersive } = scene
    const area = w * h
    const base = compact && !immersive ? h * .33 : 0
    const start = immersive || compact || scene.game ? 0 : w * .405
    const count = Math.ceil(area * (weather === 'rain' ? .0028 : .0018))
    if (weather === 'rain' || weather === 'snow') {
      scene.flakes = Array.from({ length: count }, () => ({
        x: rng() * (w - start), y: rng() * (h - base), depth: .22 + .78 * rng(), drift: rng() * 6.28
      }))
    }
    scene.start = start
    scene.base = base
    if (weather === 'aurora' && day) {
      const ctx = scene.layer.getContext('2d')
      const top = sy - radius * 2.08
      const r = water - top
      ctx.save()
      ctx.globalAlpha = .34
      for (const [i, color] of ['#eb5555','#ff993b','#fff879','#60efb1','#6bd7ff','#9b85f4'].entries()) {
        const distance = r - i * 2
        for (let x = -distance; x <= distance; x++) {
          const y = water - Math.sqrt(distance ** 2 - x ** 2)
          Art.paint(ctx, color, sun + x, y, 1, 2)
        }
      }
      ctx.restore()
    }
  }

  function aurora(ctx, scene, t) {
    const { w,h,start,sun,sy,radius,compact,immersive } = scene
    const base = compact && !immersive ? sy - radius * 1.04 : h * .34
    const height = compact && !immersive ? h * .12 : h * .22
    for (let j = 0; j < 2; j++) {
      const color = j === 0 ? '#8e7bff' : '#4df5c9'
      const ribbon = ctx.createLinearGradient(0, -height, 0, 3)
      ribbon.addColorStop(0, color + '00')
      ribbon.addColorStop(.72, color + '93')
      ribbon.addColorStop(.92, color)
      ribbon.addColorStop(1, color + '00')
      ctx.fillStyle = ribbon
      for (let x = Math.floor(start); x < w; x++) {
        const k = (x - sun) / h
        const f = k * 8 + .38 * t + j * 3
        const y = base + height * (.23 * Math.sin(f) + .13 * Math.sin(2 * f + t * .19) + .05 * Math.sin(f * 3.2) - .18 * j)
        const fade = Math.min(1, (x - start) / (h * .29), (w - x) / (h * .13))
        const intensity = .37 + Math.sin(k * 169 + t) * .05 + .05 * Math.sin(x * 2 + t * .61)
        ctx.globalAlpha = Math.max(0, fade * intensity)
        const bottom = Math.round(y)
        ctx.setTransform(1, 0, 0, 1, x, bottom)
        ctx.fillRect(0, -height, 1, Math.max(0,height + Math.min(3,scene.treetops[x] - bottom)))
      }
      ctx.resetTransform()
    }
    ctx.globalAlpha = 1
  }

  function birds(ctx, { sun,sy,h,radius,day }, t) {
    const phase = (t + 5.8) % 29
    if (phase > 17) return
    const color = day ? '#484258' : '#402134'
    const length = Math.min(h, radius * 8)
    const x = sun - length * .63 + phase * length * .069
    const y = sy + radius * .35 - phase * length * .021
    ctx.globalAlpha = .9 * Math.min(1, phase * .45, (17 - phase) * .6)
    for (const [dx,dy,speed] of [[0,0,1], [-12,-4,1.1], [-18,3,.97], [-27,1,.91], [-28,-6,1.07]]) {
      const wing = Math.round(Math.sin(t * speed * 5.4 + dx))
      const bx = x + dx, by = y + dy + Math.sin(t * speed * 1.4 + dx) * 1.4
      Art.paint(ctx, color, bx, by, 2)
      Art.paint(ctx, color, bx - 1, by + wing, 1)
      Art.paint(ctx, color, bx + 2, by + wing, 1)
      Art.paint(ctx, color, bx - 2, by - 1 + wing, 1)
      Art.paint(ctx, color, bx + 3, by - 1 + wing, 1)
    }
    ctx.globalAlpha = 1
  }

  function precipitation(ctx, scene, t) {
    const { w,h,start,base,day,weather,flakes,water,catX,catY,sun,radius,immersive } = scene
    const rain = weather === 'rain'
    const color = rain ? day ? '#e4f6ff' : '#b3cbff' : '#f8fbff'
    for (const { x,y,depth,drift } of flakes) {
      const py = base + (y + t * depth * (rain ? 172 : 17)) % (h - base)
      const wind = rain ? (py - base) * -.24 : Math.sin(py * .05 + drift) * 6 - t * 4 * depth
      const px = start + ((x + wind) % (w - start) + (w - start)) % (w - start)
      const fade = Math.max(0, Math.min(1, (py - base) / (immersive ? 8 : 32), (px - start) / 25))
      if (rain && Math.abs(px - catX) < 17 && py > catY - 35 && py < catY) continue
      ctx.globalAlpha = depth * fade * (rain ? .53 : .98)
      if (rain) {
        Art.paint(ctx,color,px,py,1,1 + depth * 2)
        if (depth > .65) Art.paint(ctx,color,px - 1,py + 3,1,2)
      } else {
        const size = depth > .9 ? 2 : 1
        Art.paint(ctx,color,px,py,size,size)
      }
    }
    if (rain) {
      for (let i = 0; i < 21; i++) {
        const p = (t * 1.74 + i * .382) % 1
        const x = sun + radius * Math.sin(i * 34.25) * 1.47
        const y = water + 2 + ((i * .63) % 1) * (h - water) * .73
        if (x > catX - h * .2 && y > catY - 5) continue
        ctx.globalAlpha = .65 * (1 - p)
        Art.paint(ctx,'#b4dbff',x - p * 5,y,p * 10 + 1)
      }
    }
    ctx.globalAlpha = 1
  }

  function accessory(ctx, {weather,catX:x,catY:y}, t) {
    if (weather === 'rain') {
      const left = x - 18, top = y - 40
      Art.paint(ctx,'#46202c',x + 7,top + 6,1,22)
      Art.paint(ctx,'#ffca7b',x + 8,top + 6,1,22)
      Art.paint(ctx,'#ffb86f',x - 1,top - 2,2,2)
      for (let i = -17; i <= 17; i++) {
        const offset = Math.round((i / 17) ** 2 * 8)
        const edge = (i + 17) % 9 === 0
        const length = 10 - offset + Number(edge)
        Art.paint(ctx, '#591b37', left + 18 + i, top + offset - 1, 1, length + 2)
        Art.paint(ctx, Math.abs(i) > 8 - offset / 2 ? '#c64744' : '#fd6549', x + i, top + offset, 1, length)
        Art.paint(ctx, '#ffb867',x + i, top + offset)
      }
    } else if (weather === 'snow') {
      const top = y - 29 - (Math.sin(t * 2.5) > .75 ? 1 : 0)
      Art.sprite(ctx, [
        '.........ww.......',
        '........wssw......',
        '.........ww.......',
        '......rrrraaa.....',
        '....rsrrrrraaa....',
        '...rsrrrraaaaaa...',
        '..rsrrrrraaaaaab..',
        '..rrrrrraaaaabbb..',
        '.wwwwwwwwwwwwwwww.',
        '.wwwwwwwwwwwwwwww.',
        '..ssssssssssssss..'
      ], {w:'#fff3d7',s:'#ffcc8b',r:'#ff5d42',a:'#d84139',b:'#9e363b'}, x - 10, top - 5)
    }
  }

  window.Weather = {
    modes,
    skies,
    coldDay,
    icon,
    create,
    accessory,
    animate(ctx, scene, time) {
      if (scene.weather === 'aurora' && !scene.day) aurora(ctx,scene,time)
      if (scene.weather === 'clear') birds(ctx,scene,time)
      if (scene.flakes) precipitation(ctx,scene,time)
    }
  }
})()
