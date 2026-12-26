(() => {
  const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x))
  const random = seed => () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const makeLayer = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const paint = (ctx, color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  function haze(ctx, x, y, w, h, stops) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w, h)
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    stops.forEach(([p, color]) => glow.addColorStop(p, color))
    ctx.fillStyle = glow
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }

  function star(ctx, x, y, size, color = '#ffe5aa', core = '#fff9de') {
    paint(ctx, color, x, y - size, 1, size * 2 + 1)
    paint(ctx, color, x - size, y, size * 2 + 1)
    if (size > 2) {
      paint(ctx, color, x - 1, y - 1, 3, 3)
      paint(ctx, color, x, y - size - 1)
      paint(ctx, color, x, y + size + 1)
    }
    paint(ctx, core, x, y)
  }

  function sprite(ctx, rows, colors, x, y, flip = false) {
    rows.forEach((row, py) => {
      for (let px = 0; px < row.length; px++) {
        const color = colors[row[px]]
        if (color) paint(ctx, color, flip ? x - px : x + px, y + py)
      }
    })
  }

  const fur = {
    k: '#1b1321', d: '#592633', r: '#a8402b', b: '#d55a2b', o: '#fb853a',
    s: '#ffac4d', y: '#ffe189', w: '#fff1bf', a: '#ff5132', c: '#862533',
    t: '#fcb075', p: '#ec7060'
  }
  const head = [
    '...kk........kk',
    '...kyk......kyk',
    '...kyyk....kyok',
    '...kysyk..kyosk',
    '...kyryyyyysoobk',
    '...kyrosrobobobk',
    '..kysosorobobbbrk',
    '..kysooooooobrrrk',
    '..kysoooooooobbok',
    '..kyokkoooooobbbk',
    '.kywokksoooorrrrk',
    'kkwwwssooooobbbrk',
    'kdwwwwooosoobbbrk',
    '.kywwwwsooobbbdk',
    '..kkywwwwobbdkk',
    '....kkyysskdk'
  ]
  const body = [
    '....kyysoooobk',
    '....kwwsoooobk',
    '....kwwsoooorrk',
    '....kywyoobbbbk',
    '....kywyooborrk',
    '....kywyoobbbbrk',
    '....kywyooobbbrk',
    '....kwysoobrrrrdk',
    '....kwysoobbbbbrk',
    '....kyysoobbbbbrk',
    '....ksysoobbbbbdk',
    '...kywsorobbbrdk',
    '...kwwsorksoordk',
    '...kkkkkkkkkkkkk'
  ]

  function cat(ctx, x, y, time) {
    const wave = Math.round(Math.sin(time * 1.9) * 1.6)
    const sway = Math.round(Math.sin(time * 2.4))
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 15; i++) {
        const u = i / 14
        const a = x + 4 + Math.round(14 * u - 1.6 * Math.pow(u, 7))
        const b = y - 2 - Math.round(7 * u ** 3 + wave * u ** 2) + Math.round(Math.sin(u * Math.PI) * 1.7)
        if (pass === 0) {
          paint(ctx, fur.k, a - 2, b - 2, 5, 5)
        } else {
          paint(ctx, i > 11 ? fur.y : i % 5 < 2 ? fur.r : fur.o, a - 1, b - 1, 3, 3)
          paint(ctx, i > 11 ? fur.w : i % 5 < 2 ? fur.b : fur.s, a - 1, b - 1, 2)
          paint(ctx, i > 11 ? fur.s : fur.d, a - 1, b + 1, 3)
        }
      }
    }
    sprite(ctx, body, fur, x - 10, y - 13)
    const lift = Math.sin(time * 2.5) > 0.75 ? 1 : 0
    sprite(ctx, head, fur, x - 10, y - 28 - lift)
    if (time % 5.2 > 5.03) paint(ctx, fur.o, x - 5, y - 19 - lift, 2, 1)
    paint(ctx, fur.c, x - 6, y - 14, 12, 3)
    paint(ctx, fur.a, x - 6, y - 14, 10, 2)
    paint(ctx, fur.t, x - 6, y - 14, 4, 1)
    for (let i = 0; i <= 9; i++) {
      const offset = Math.round((1 + sway * 0.5) * Math.sin(time * 3 - i * 0.56) - i * 0.18)
      paint(ctx, fur.c, x + 4 + i, y - 13 + offset, 2, 3)
      paint(ctx, i < 7 ? fur.a : '#ff7352', x + 4 + i, y - 13 + offset, 2, 1)
    }
  }

  function landscape(w, h, { day = false, game = false, compact = false, deep = false, immersive = false, weather = 'clear' } = {}) {
    const layer = makeLayer(w, h)
    const ctx = layer.getContext('2d')
    const box = (...args) => paint(ctx, ...args)
    const rng = random(27091)
    const water = Math.round(h * (game ? 0.80 : compact ? 0.774 : 0.744))
    const radius = Math.round(Math.min(h * (game ? 0.085 : 0.132), w * 0.157))
    const sun = Math.round(game ? w * 0.52 : compact ? w * 0.41 : immersive ? w * .46 : w * 0.5 + Math.min(w * 0.198, 111))
    const polar = weather === 'aurora' && !day
    const snow = weather === 'snow'
    const rain = weather === 'rain'
    const skyColors = Weather.skies[weather]
    const sy = water - Math.round(radius * (game ? 2.5 : polar ? 1.78 : 1.61))
    const catX = Math.round(compact ? w * 0.74 : Math.min(w * 0.88, sun + (immersive ? Math.max(w * .18, h * .35) : .315 * h)))
    const catY = Math.round(h * 0.866)
    const bg = day ? '#fff7e9' : '#101114'
    const scene = { layer, w, h, sun, sy, water, radius, catX, catY, game, day, compact, deep, immersive, weather }
    const sky = ctx.createLinearGradient(0, 0, 0, water)
    const tones = skyColors ? skyColors[day ? 'day' : 'night'] : day
      ? ['#91c4d8', '#b9deeb', '#f8dfae', '#ffc180']
      : deep ? ['#100f23', '#202347', '#4a4579', '#ba6178']
      : ['#101115', '#1d1d2c', '#4b3549', '#dc6952']
    ;[0, 0.45, 0.79, 1].forEach((p, i) => sky.addColorStop(p, tones[i]))
    box(sky, 0, 0, w, h)
    const glowSize = game ? h * 0.79 : h * 1.09
    haze(ctx, sun, sy + radius * 0.96, glowSize, glowSize * 0.584, skyColors && !day
      ? [[0, skyColors.glow[0]], [.45,skyColors.glow[1]], [1,skyColors.glow[2]]]
      : day
      ? [[0, '#fff7ad'], [0.37, '#ffe09a'], [1, '#ffe7b000']]
      : deep ? [[0, '#df8796'], [0.4, '#94559396'], [1, '#5a528100']]
      : [[0, '#ffdc85'], [0.18, '#ff9d58'], [0.36, '#f86e45dc'], [0.53, '#bd4b478f'], [0.72, '#843d4947'], [1, '#7b354000']])
    const stars = []
    for (let i = 0; i < w * water * 0.0062; i++) {
      const x = Math.floor(rng() * w)
      const y = Math.floor(rng() * water)
      const a = 0.25 + rng() * 0.68
      const p = rng() * 6
      const distance = Math.hypot(x - sun, (y - sy) * 1.3)
      if (day || rain || snow || distance < radius * 1.25 || rng() < (y / water) ** 3) continue
      const color = rng() > 0.75 ? '#ffb37a' : '#fff2d9'
      const size = rng() > 0.932 ? 1 : 0
      if (size || i % 3 === 0) stars.push({ x, y, a, color, size, p })
      else {
        ctx.globalAlpha = a * .46
        box(color,x,y)
      }
    }
    ctx.globalAlpha = 1
    Weather.create(scene,random(539))

    const cloud = (x, y, length, depth, distance) => {
      const warm = clamp(1 - Math.abs(x - sun) / (h * 0.88))
      const level = (y / water) * warm
      const patches = []
      const palette = day ? (rain ? ['#9aadc6','#c6cede','#e7e6f1'] : ['#fff6e3', '#fff9e5', '#fffff2'])
        : skyColors ? skyColors.clouds
        : deep ? ['#292646', '#60416a', '#ac5a85']
        : level > 0.54 ? ['#a44442', '#ec6140', '#ffad60']
        : level > 0.34 ? ['#693444', '#a8403c', '#f8794c']
        : ['#432d3c', '#783747', '#bd4a43']
      for (let i = 0; i < 7; i++) {
        const t = rng()
        patches.push([t, (0.25 + 0.75 * Math.sin(t * Math.PI)) * (0.4 + rng() * 0.6), 0.06 + rng() * 0.21])
      }
      ctx.globalAlpha = distance
      for (let i = 0; i < length; i++) {
        let thick = 0
        for (const [t, d, r] of patches) {
          const value = ((i / length) - t) / r
          thick = Math.max(thick, d * (1 - value * value))
        }
        const offset = Math.round((i / length - 0.5) * depth * 0.24)
        const height = Math.max(1, Math.round(thick * depth - rng() * 0.75))
        const foot = y - offset
        box(palette[0], x + i, foot - height, 1, height)
        if (height < 2 || (i + x) % 5 !== 0) box(palette[1], x + i, foot - 1)
        if (i % 17 < 13 && (i / length > 0.7 || i / length < 0.22)) box(palette[2], x + i, foot - 1)
      }
      for (let j = 0; j < 5; j++) {
        box(palette[j === 0 ? 2 : 1], x + (rng() - 0.2) * length, y + rng() * 3, length * (0.06 + rng() * 0.37))
      }
      ctx.globalAlpha = 1
    }
    for (const [dx, dy, len, size, opacity] of [
      [-148,-40,66,5,0.32], [50,-36,81,5,0.4], [84,-45,44,2,0.4],
      [-92,-24,38,3,0.56], [-135,-13,88,9,0.55], [-80,-10,29,2,0.62],
      [39,-18,68,5,0.7], [72,-8,81,10,0.64], [25,-7,27,2,0.52],
      [-160,5,101,13,0.8], [-85,10,62,6,0.8], [47,9,80,8,0.77],
      [-56,18,28,2,0.9], [-120,22,99,4,0.9], [19,16,79,4,0.87]
    ]) {
      const scale = radius / 26
      cloud(Math.round(sun + dx * scale), Math.round(sy + dy * scale), Math.ceil(len * scale), size * scale, opacity)
    }
    haze(ctx, sun, sy, radius * 2.35, radius * 2.15, polar || rain ? [
      [0, '#e1f2ffb0'], [.42, '#98baff42'], [1,'#689aff00']
    ] : [
      [0, deep ? '#fce8fd' : '#ffffa7'], [0.46, deep ? '#e7c0ff66' : '#ffbd4f80'], [1, '#ffc16400']
    ])
    const size = polar ? Math.round(radius * .62) : radius
    const disk = ctx.createLinearGradient(0, sy - size, 0, sy + size)
    const diskColors = day ? ['#fffef3', '#fffbd3', '#ffe6a5'] : skyColors ? skyColors.disk : deep ? ['#ffffff', '#fbe6ff', '#f7b0ca'] : ['#fff4b5', '#ffc064', '#ff7944']
    diskColors.forEach((c, i) => disk.addColorStop(i / 2, c))
    if (rain) ctx.globalAlpha = .48
    for (let i = -size; i < size; i++) {
      const half = Math.round(Math.sqrt(size * size - (i + 0.5) ** 2))
      box(disk, sun - half, sy + i, 2 * half)
    }
    ctx.globalAlpha = 1
    if (polar) {
      for (const [dx,dy,r] of [[-.35,.31,.2],[.36,-.22,.24],[.44,.03,.09],[-.41,-.5,.11],[.18,.57,.14]]) {
        for (let i = -Math.round(r * size); i <= Math.round(r * size); i++) {
          const half = Math.round(Math.sqrt(Math.max(0,(r * size) ** 2 - i ** 2)))
          box('#7ca5ef42', sun + dx * size - half, sy + dy * size + i, 2 * half)
        }
      }
    }
    if (rain) {
      for (let i = 0; i < 7; i++) cloud(sun - radius * (2 + rng()), sy + radius * (.32 * i - 1), radius * 5, radius * (.3 + rng() * .54), .51)
    } else if (!deep && !polar && !snow) {
      ctx.globalAlpha = day ? 0.36 : 0.85
      for (const [left, y, right, width] of [[-1.8,-0.26,-0.65,1],[0.55,-0.12,1.87,1],[-1.57,0.06,-0.15,1],[-1.86,0.12,-0.45,1],[0.16,0.21,1.6,1],[-1.27,0.36,1.27,1],[-1.42,0.51,0.47,2],[-1,0.67,1.09,2],[-0.75,0.83,0.76,2]]) {
        box(day ? '#ffe29c' : '#ff8546', sun + left * radius, sy + y * radius, radius * (right - left), width)
      }
      ctx.globalAlpha = 1
    }
    const base = water - (game ? 2 : 0)
    const noise = (x, k, seed) => {
      const t = x / k
      const hash = a => {
        const n = Math.sin(a * 17.31 + seed) * 43758.5
        return n - Math.floor(n)
      }
      return hash(Math.floor(t)) * (1 - t % 1) + hash(Math.floor(t) + 1) * (t % 1)
    }
    const treetops = new Int16Array(w).fill(water)
    const pine = (x, y, size, color, edge) => {
      const top = y - Math.round(size)
      const thick = Math.max(1, Math.round(size / 24))
      box(color, x - Math.floor(thick / 2), top, thick, size + 2)
      if (x >= 0 && x < w) treetops[x] = Math.min(top,treetops[x])
      for (let a = 2; a < size * 0.92; a++) {
        const phase = (a / size * 7) % 1
        const span = (a + 1) * (0.07 + phase * 0.095 + rng() * 0.08)
        const left = Math.round(span * (0.68 + rng() * 0.54))
        const right = Math.round(span * (0.7 + rng() * 0.59))
        box(color, x - left, top + a, left + right + 1)
        if (size > 20) {
          for (let k = Math.max(0,x - left); k <= Math.min(w - 1,x + right); k++) {
            treetops[k] = Math.min(treetops[k],top + a)
          }
        }
        if (size > 22 && phase > 0.5) {
          box(color, x - left, top + a + 1, Math.ceil(left * 0.49))
          box(color, x + right - 1, top + a + 1, 2)
        }
        if (edge && rng() < 0.34) box(edge, x - left, top + a)
      }
    }
    const palette = skyColors && !day ? skyColors.ridges : day && (rain || snow) ? Weather.coldDay : day
      ? [['#dc947a', '#ffc18a'], ['#b97b79','#e79b7c'], ['#8a6978','#c68274'], ['#595769','#986467'], ['#393e51','#765766']]
      : deep ? [['#69426c','#be6592'], ['#503664','#92578d'], ['#362d59','#69427a'], ['#282443','#49346b'], ['#191a32','#34274c']]
      : [['#b95045','#ff8b49'], ['#873e43','#ea6643'], ['#563143','#a44640'], ['#312538','#64313c'], ['#1e1c2c','#3e2837']]
    const profiles = [
      [[-155,19],[-108,34],[-90,23],[-65,30],[-53,27],[-37,33],[-18,17],[-3,13],[14,17],[36,33],[47,26],[73,46],[122,22]],
      [[-165,46],[-136,32],[-97,38],[-66,25],[-52,30],[-41,17],[-26,22],[-9,10],[9,9],[30,19],[38,17],[52,27],[78,30],[94,45],[152,21]],
      [[-155,28],[-119,26],[-90,42],[-67,19],[-50,16],[-39,18],[-22,10],[-5,5],[16,8],[39,14],[62,34],[82,22],[97,29],[124,41],[145,29]],
      [[-170,41],[-152,36],[-116,44],[-90,28],[-63,11],[-49,12],[-31,4],[-19,2],[9,2],[40,8],[72,20],[93,12],[119,32],[161,57]],
      [[-150,34],[-111,24],[-94,11],[-70,7],[-48,1],[-39,-3],[33,-2],[57,6],[80,15],[113,20],[160,37]]
    ]
    const ridge = []
    for (let layerIndex = 0; layerIndex < profiles.length; layerIndex++) {
      const points = profiles[layerIndex]
      const [color, edge] = palette[layerIndex]
      const factor = radius / 26
      const profile = []
      for (let x = 0; x < w; x++) {
        const d = (x - sun) / factor
        const j = points.findIndex(([offset]) => offset >= d)
        let v
        if (j <= 0) {
          const [start, height] = j === 0 ? points[0] : points.at(-1)
          const delta = d - start
          const blend = clamp(Math.abs(delta) / 92)
          v = height + 6 * Math.sin(delta / 20) + (21 + layerIndex * 3 - height) * blend
        }
        else {
          const [l, vl] = points[j - 1]
          const [r, vr] = points[j]
          v = vl + (vr - vl) * (d - l) / (r - l)
        }
        const seed = 270 + layerIndex * 10
        const wobble = 4 * noise(x, 7, seed) + 2 * noise(x, 3, seed + 1) + 1.4 * rng() - 3.7
        const top = base - Math.round((v + wobble * (layerIndex === 4 ? 0.4 : 1)) * factor)
        profile.push(top)
        if (top >= water) continue
        box(color, x, top, 1, water - top)
        if (snow && layerIndex <= 2) {
          const cover = (base - top) * .36 - radius * .23 + 4 * noise(x,4,layerIndex)
          if (cover > 1) box(day ? '#f9faff' : '#c6d9ff',x,top,1,Math.min(water - top,cover))
        }
      }
      if (layerIndex <= 2) {
        for (let x = 2; x < w - 2; x++) {
          const slope = x < sun ? -1 : 1
          const top = profile[x]
          const lit = profile[x - 2 * slope] - profile[x + slope]
          if (lit < 1 || Math.abs(x - sun) < radius * 0.48 || rng() < .19) continue
          const length = Math.ceil(rng() * Math.min(7, lit + 2))
          for (let k = 0; k < length; k++) {
            const tx = x + k * slope
            const ty = top + k
            if (ty < profile[tx] || ty >= water || (k > 1 && rng() < 0.45)) continue
            box(edge, tx, ty)
          }
        }
      } else {
        for (let x = 0; x < w; x += 1 + Math.round(rng())) {
          const size = (layerIndex === 4 ? 1.6 + rng() ** 3 * 8 : 1.4 + rng() * 3) * factor
          if (profile[x] < water - 1) pine(x, profile[x] + 2, size, color, null)
        }
      }
      ridge.push(profile)
    }
    haze(ctx, sun, water - 6, radius * 2.25, radius * 0.72, [[0, skyColors ? '#e4cdff4d' : deep ? '#ffb9ec70' : '#ff944460'], [1, '#e4795c00']])
    const lake = ctx.createLinearGradient(0, water, 0, h)
    const lakeColors = skyColors ? (day ? ['#c9c7d7','#91aac8','#5e7894'] : skyColors.lake)
      : day ? ['#f69f75','#a57d83','#516076'] : deep ? ['#6b4786','#332953','#1e1d37'] : ['#c35944','#603145','#221d2c']
    const reflection = skyColors ? (day ? ['#ffdfb1','#fff8d4'] : skyColors.reflection) : null
    ;[0,.39,1].forEach((p,i) => lake.addColorStop(p,lakeColors[i]))
    box(lake, 0, water, w, h - water)
    const waterRng = random(784)
    for (let i = 0; i < h - water; i++) {
      const f = i / (h - water)
      const y = water + i
      for (let x = 0; x < w; x++) {
        const n = clamp(x + Math.round((waterRng() - 0.5) * (2 + 12 * f)), 0, w - 1)
        for (let j = 4; j >= 0; j--) {
          if (water - ridge[j][n] > i * 0.61 + waterRng() * 2) {
            ctx.globalAlpha = 0.87 - waterRng() * 0.23
            box(palette[j][0], x, y)
            break
          }
        }
      }
      ctx.globalAlpha = 1
      for (let j = 0; j < w * 0.066; j++) {
        const x = waterRng() * w
        const dist = Math.abs(x - sun) / radius
        ctx.globalAlpha = 0.16 + waterRng() * 0.48
        const color = dist < 1.2 + f * 0.76 ? (reflection?.[0] || (deep ? '#f89bcb' : '#ff844f')) : palette[2][waterRng() > 0.46 ? 1 : 0]
        box(color, x, y, 1 + Math.round(waterRng() ** 2 * (4 + f * 14)))
      }
      ctx.globalAlpha = 1
      const band = size * (0.86 - f * 0.61)
      for (let j = 0; j < 6; j++) {
        const left = sun + (waterRng() * 2 - 1) * band * (0.6 + f)
        const n = (0.4 + waterRng()) * band * 0.64
        ctx.globalAlpha = 0.5 + waterRng() * 0.5
        box(reflection?.[0] || (deep ? '#bd7cae' : day ? '#ffd585' : '#ff7840'), left - n * 0.5, y, n)
      }
      ctx.globalAlpha = 1
      if (waterRng() > 0.05 + f * 0.48) {
        const bandWidth = band * (0.24 + 0.96 * waterRng())
        const x = sun - bandWidth * 0.5 + (waterRng() - 0.5) * (3 + f * 16)
        box(reflection?.[1] || (deep ? '#ffe4ee' : f > 0.49 ? '#ffad54' : '#ffda73'), x, y, bandWidth)
      }
    }
    const lights = []
    for (let j = 0; j < 28; j++) {
      const x = sun + Math.round((j < 17 ? -59 + rng() * 31 : 38 + rng() * 14) * radius / 26)
      if (x < 0 || x >= w) continue
      const y = Math.min(water - 2, Math.max(ridge[3][x] + 1, water - 4 - Math.round(rng() * 6)))
      lights.push([x, y, rng() * 7])
      box(day ? '#fff2ab' : '#ffae54', x, y)
      if (rng() > 0.6) box('#ff854080', x, water + 1, 1, 2)
    }
    if (!game) {
      const far = day ? '#3c4053' : '#191823'
      const near = day ? '#222a3a' : '#0f1016'
      const shore = day ? '#1c2332' : '#0d0e13'
      const slope = Math.round(catY + h * 0.078)
      const leading = catX - Math.round(h * 0.16)
      const left = Math.round(sun - (compact ? 0.24 : 0.44) * h)
      for (let x = 0; x < w; x++) {
        const n = noise(x, 9, 221) * 4
        const lt = slope - Math.round((left - x) * (x < left ? 0.29 : 0.75) + n)
        const rt = slope - Math.round((x - catX) * 0.51 + n)
        const y = x < sun ? lt - 9 : rt
        if (y >= h || (x >= sun && x <= catX + 11)) continue
        const taper = x < sun ? clamp((h - y) / (h * .15)) : 1
        box(far, x, y, 1, h - y)
        if (rng() > 0.51) pine(x, y + 2, (4 + rng() ** 3 * h * 0.13) * taper, far)
      }
      for (const [offset, size] of [[0.105,0.195],[0.149,0.284],[0.193,0.2],[0.242,0.41],[0.3,0.25],[0.33,0.49],[0.397,0.34],[0.46,0.51]]) {
        const x = catX + Math.round(h * offset)
        pine(x, catY + 2 - Math.round(offset * h * 0.33), size * h, near, snow ? '#b8d2fa' : skyColors ? '#524f77' : '#71333a')
      }
      for (let x = 0; x < left + h * 0.23; x++) {
        const y = Math.round(h - h * 0.038 + (x - left) * 0.32 + noise(x, 15, 301) * 5)
        if (y > h) continue
        box(near, x, y, 1, h - y)
        if (rng() < 0.22) pine(x, y + 3, 4 + rng() ** 2 * h * 0.167, near)
      }
      const rockTop = x => {
        const delta = catX - x
        if (delta > h * 0.065) return catY + Math.floor((delta - h * 0.065) / 5) * 2
        if (delta > -h * 0.08) return catY
        return catY + Math.floor((x - catX - h * 0.08) / 5) + Math.round(Math.sin(x / 8) * 2)
      }
      for (let x = leading - 3; x < w; x++) {
        const y = rockTop(x) + (x < leading ? 4 : 0)
        box(near, x, y, 1, h - y)
        if (x < catX + 18) {
          box(snow ? '#b6cefa' : x < catX ? '#ff9046' : '#884035', x, y, 1, rng() > 0.65 ? 2 : 1)
          if (rng() > 0.3) box('#703037', x, y + 2, 1, Math.round(rng() * 3))
        }
        for (let j = 0; j < 3; j++) {
          if (rng() > 0.36) box(j < 1 ? '#34202a' : '#211824', x, y + 3 + Math.round(rng() * 13), 1 + Math.round(rng() * 4), 1 + Math.round(rng() * 2))
        }
      }
      for (let x = leading - 19; x < w; x++) {
        const y = Math.round(catY + h * 0.115 - (x - leading) * 0.13 - 5 * noise(x, 9, 81) + rng() * 3)
        const ground = Math.min(y, h)
        box(shore, x, ground, 1, h - ground)
        if (rng() > 0.35) {
          const v = Math.round(rng() * 5 + 1)
          box(shore, x, ground - v, 1, v)
          box(shore, x - 1, ground - v, 1, 2)
          if (rng() > 0.82) box('#a94c36', x - 1, ground - v)
        }
      }
      for (const side of [1,-1]) {
        const start = side === 1 ? catX + 19 : leading
        for (let i = 0; i < (side === 1 ? 40 : 20); i++) {
          const x = start + Math.floor(rng() * (side === 1 ? 24 : 12))
          const y = rockTop(x)
          const size = Math.ceil(rng() * (side === 1 ? 8 : 4))
          box(near, x, y - size, 1, size + 1)
          box(near, x - 1, y - size - 1, 1, 2)
          if (rng() > 0.5) box(rng() > 0.55 ? '#ffc26b' : '#de4f2a', x - 1, y - size - 1)
        }
      }
    }
    if (!game && !immersive) {
      const veil = ctx.createLinearGradient(0, 0, w, 0)
      if (!compact) {
        const shade = day
          ? [[0,'fa'],[.28,'ed'],[.4,'dd'],[.53,'70'],[.65,'00']]
          : [[0,'dc'],[.26,'dc'],[.38,'c7'],[.5,'59'],[.63,'00']]
        shade.forEach(([p,a]) => veil.addColorStop(p, bg + a))
        box(veil, 0, 0, w, h)
      }
      const top = ctx.createLinearGradient(0, 0, 0, h)
      top.addColorStop(0, bg)
      top.addColorStop(compact ? 0.24 : 0.1, bg + (compact || day ? 'ee' : '60'))
      top.addColorStop(compact ? 0.47 : 0.43, bg + '00')
      box(top, 0, 0, w, h)
    }
    scene.treetops = treetops
    scene.stars = stars.filter(({x,y}) => y < treetops[x] && ridge.every(profile => y < profile[x] - 3))
    scene.lights = lights
    scene.shimmer = reflection?.[1] || (deep ? '#ffc1ea' : '#ffca72')
    return scene
  }

  function meteor(ctx,x,y,age,scale) {
    for (let i = 0; i < 32; i++) {
      const k = age - i * .011
      ctx.globalAlpha = clamp(Math.min(k * 4, (1.12 - k) * 2.5) * (1 - i / 32))
      paint(ctx, i < 5 ? '#fff3cc' : '#ff995e', x - k * .36 * scale, y + k * .167 * scale)
    }
    ctx.globalAlpha = 1
  }

  function animate(ctx, scene, time, hover = false) {
    const { stars, w, h, lights, day, compact, sun, water, radius, catX, catY, game, immersive, weather } = scene
    if (!game) {
      for (let y = water + 1; y < h; y++) {
        const f = (y - water) / (h - water)
        const dx = Math.round((.65 + f * 1.45) * Math.sin(time * 2.08 + y * 1.94 + Math.sin(y + time * .7)))
        if (!dx) continue
        const x = Math.max(4, Math.round(sun - radius * (1.54 - f * .66)))
        const end = Math.min(w - 4, catX - Math.round(h * .16) - 5, sun + Math.round(radius * 1.41))
        if (end > x) ctx.drawImage(scene.layer, x, y, end - x, 1, x + dx, y, end - x, 1)
      }
    }
    for (const {x, y, a, color, p, size} of stars) {
      const mask = !game && !immersive && (compact ? y < h * 0.44 : x < w * 0.45 && y > 30 && y < h * 0.78)
      const top = !game && !immersive && y < 30
      ctx.globalAlpha = a * (mask ? 0.22 : top ? 0.45 : 0.81) * (0.74 + 0.26 * Math.sin(time * 1.7 + p))
      if (size) star(ctx, x, y, size, color)
      else paint(ctx, color, x, y)
    }
    ctx.globalAlpha = 1
    if (!day && !game && (weather === 'clear' || weather === 'aurora')) {
      for (const [dx, dy, s] of [[-0.43,0.281,2],[-0.21,0.175,1],[0.28,0.265,2],[0.15,0.385,1],[-0.32,0.448,1]]) {
        const x = Math.round(sun + dx * h)
        const y = Math.round(dy * h)
        if (compact && !immersive && y < h * 0.45) continue
        const warm = s === 2 ? '#ffab66' : '#ffdbad'
        ctx.globalAlpha = 0.8 + Math.cos(time * 2 + dx * 19) * 0.2
        haze(ctx, x, y, s * 4, s * 4, [[0,'#ff9e502e'],[1,'#ff914000']])
        star(ctx, x, y, s, warm)
      }
      const t = (time + 0.56) % 11.3
      if (t < 1.46) meteor(ctx,sun + .19 * h,h * (compact && !immersive ? .37 : .165),t,h)
    }
    ctx.globalAlpha = 1
    if (!game || weather === 'aurora') Weather.animate(ctx,scene,time)
    for (const [x,y,p] of lights) {
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(p + time * 2)
      paint(ctx, '#fff3a4', x, y)
    }
    for (let i = 0; i < 48; i++) {
      const y = water + Math.round((h - water - 2) * ((i * 0.368) % 1))
      const x = sun + Math.round((Math.sin(i * 4.83) * 1.27 + Math.sin(i + time * 1.3) * 0.18) * radius)
      ctx.globalAlpha = 0.14 + 0.68 * ((Math.cos(i + time * 2.4) + 1) / 2) ** 3
      if (x < catX - h * 0.18 || game || y < catY) paint(ctx, scene.shimmer, x, y, 1 + i % 6)
    }
    ctx.globalAlpha = 1
    if (game) return
    cat(ctx, catX, catY, time)
    Weather.accessory(ctx,scene,time)
    if (hover) {
      sprite(ctx, ['.aa.aa.', 'awaaaaa','aaaaaaa','.aaaaa.','..aaa..','...a...'], fur, catX - 12, catY - (weather === 'rain' ? 51 : 41) + Math.round(Math.sin(time * 3)))
    }
    if (weather === 'rain' || weather === 'snow') return
    for (let i = 0; i < 23; i++) {
      const t = time * (0.42 + i % 3 * 0.25)
      const x = Math.round(catX + h * Math.sin(9.6 * i) * 0.34 + Math.sin(t + i * 3) * 3)
      const y = Math.round(catY - (i * 0.48 % 1) * 0.17 * h + Math.sin(i + t) * 4)
      if (Math.abs(x - catX) < 17) continue
      ctx.globalAlpha = Math.max(0, Math.sin(i + time * 1.3))
      paint(ctx, '#ffd471', x, y)
    }
    ctx.globalAlpha = 1
  }
  window.Art = { landscape, animate, meteor, sprite, star, paint, random, clamp, makeLayer, haze }

})()
