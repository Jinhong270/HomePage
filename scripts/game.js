(() => {
  const { t } = I18n
  const $ = id => document.getElementById(id)
  const modal = $('game')
  const canvas = $('playfield')
  const ctx = canvas.getContext('2d')
  const start = $('start')
  const pause = $('game-pause')
  const pulse = $('pulse')
  const sound = $('game-sound')
  const panel = $('intermission')
  const hud = modal.querySelector('.hud')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const game = new Voyage(456, 240)
  const keys = new Set()
  const effects = []
  const { sprite, clamp, paint, haze, star } = Art
  let night, frame, last, accumulated, dragging, hudState, sceneTime = 0, best = 0, audio, soundOn = false
  let daily = { date:'', score:0 }
  try {
    best = Math.max(0, Number(localStorage.getItem('jh.lake.high')) || 0)
    soundOn = localStorage.getItem('jh.lake.audio') === 'on'
    const result = JSON.parse(localStorage.getItem('jh.lake.daily'))
    if (typeof result?.date === 'string' && Number.isSafeInteger(result.score) && result.score >= 0) daily = result
  } catch {}

  function audioReady() {
    if (!soundOn) return
    try {
      audio ??= new AudioContext()
      if (audio.state === 'suspended') audio.resume().catch(() => {})
    } catch {
      soundOn = false
    }
  }

  const signals = {
    star: [620,1300,.115,'sine'],
    comet: [920,1770,.165,'sine'],
    hit: [170,43,.235,'triangle'],
    charged: [550,1880,.33,'sine'],
    pulse: [138,810,.48,'triangle'],
    lost: [250,61,.38,'triangle'],
    finished: [540,1790,.42,'sine']
  }
  function effect(type) {
    if (!soundOn || !audio || !Object.hasOwn(signals, type)) return
    const [from,to,length,form] = signals[type]
    const wave = audio.createOscillator()
    const volume = audio.createGain()
    const now = audio.currentTime
    wave.type = form
    wave.frequency.setValueAtTime(from,now)
    wave.frequency.exponentialRampToValueAtTime(to,now + length)
    volume.gain.setValueAtTime(.0001, now)
    volume.gain.linearRampToValueAtTime(.066, now + .012)
    volume.gain.exponentialRampToValueAtTime(.0001, now + length)
    wave.connect(volume).connect(audio.destination)
    wave.start(now)
    wave.stop(now + length + .01)
  }

  const fur = { k:'#221632', o:'#ff883e', s:'#ffbc66', y:'#ffdf94', w:'#fff6cf', b:'#bf4b2a', r:'#ff533d' }
  const sailor = [
    '..kk......kk..',
    '..ksk....ksk..',
    '..kyykkkkysk..',
    '..ksosssosok..',
    '.ksosoobobobk.',
    '.kyoooooooook.',
    '.kyokooookobk.',
    '.kyokwsoosobk.',
    '.kwwwwkowwwbk.',
    '..kywwwwwwbk..',
    '...krrrrrrk...',
    '..ksyywwoook..',
    '..kywwwwwobk..',
    '..kyswwwosbk..',
    '..kkkkkkkkkk..'
  ]
  const rock = [
    '...mmmmm....',
    '..mppppyym..',
    '.mplyllppym.',
    'mpyydllldpym',
    'mpyldllddpym',
    'mpppldddpplm',
    'mpddlllldplm',
    '.mddplldplm.',
    '.mmdddppllm.',
    '..mmllllmm..',
    '....mmmm....'
  ]
  const ore = { m:'#331947', p:'#a051e1', y:'#ffbffa', d:'#452477', l:'#7137a7' }

  function boat(x, y, t) {
    const flip = game.facing > 0
    const dir = flip ? -1 : 1
    const flashing = game.immune > 0 && !game.wave && game.state === 'playing' && !motion.matches
    const w = Math.round(game.radius)
    const speed = Math.min(1, Math.abs(game.vx) / game.speed)
    if (speed > .08 && !motion.matches) {
      for (let i = 0; i < 12; i++) {
        const age = (t * 2 + i / 12) % 1
        ctx.globalAlpha = (1 - age) * speed
        const dx = dir * (w - 4 + age * speed * 34)
        paint(ctx,'#e5e8ff',x + dx,y + 3 + i % 4 - Math.sin(age * Math.PI) * (i % 3 + 1) * 2,2 + i % 3)
      }
      ctx.globalAlpha = 1
    }
    if (game.charged) haze(ctx, x, y - 7, 31, 23, [[0,'#ffc95f90'],[1,'#ffc95f00']])
    for (let i = 0; i < 4; i++) {
      const offset = Math.round(Math.sin(i * 2 + t * 3) * 4)
      paint(ctx,'#eba9ca77', x - w + offset + 1, y + 4 + i * 2, w * 2 - i * 4)
      paint(ctx,'#fff0bdba', x + w * dir - 4 + offset, y + 5 + i, 6 - i)
    }
    ctx.globalAlpha = flashing && Math.cos(t * 24) < 0 ? .5 : 1
    for (let j = 0; j < 11; j++) {
      const tailX = x + (4 + j - Math.floor(Math.max(0,j - 7) * 1.8)) * dir
      const tailY = y - 5 - Math.round((Math.sin(t * 3) * .5 + 1.85) * Math.max(0,j - 6))
      paint(ctx,fur.k,tailX - 2,tailY - 2,5,5)
      paint(ctx,j >= 9 ? fur.w : j % 5 < 2 ? fur.b : fur.o,tailX - 1,tailY - 1,3,3)
    }
    sprite(ctx,sailor,fur,x - 7 * dir,y - 19,flip)
    paint(ctx,'#ff633d',x + 3 * dir,y - 8,7 * dir,2)
    paint(ctx,'#ff9d61',x + 9 * dir,y - 7 + Math.round(Math.sin(t * 5)),4 * dir,2)
    for (let i = 0; i < 8; i++) {
      const half = w - Math.max(i - 1,0)
      paint(ctx,'#1e1732', x - half - 1, y - 4 + i, half * 2 + 2)
      if (i > 0 && i < 7) paint(ctx,['','#ffd07d','#d97145','#903936','#571f30','#b54b36','#853238'][i], x - half, y - 4 + i, half * 2)
    }
    for (const side of [-1,1]) {
      paint(ctx,'#ffe094', x + side * (w - 2) - 1, y - 5, 3, 3)
      paint(ctx,'#622638', x + side * 6, y - 2, 2, 4)
    }
    ctx.globalAlpha = 1
  }

  function drawDrop(item, t) {
    const x = Math.round(item.x), y = Math.round(item.y)
    if (item.type === 'rock') {
      for (let j = 0; j < 8; j++) {
        const f = (t * 2.5 + j / 8) % 1
        ctx.globalAlpha = (1 - f) ** 2
        paint(ctx,j % 2 ? '#f2abff' : '#9358f0',x + Math.sin(j * 37) * 3,y - 5 - f * 20,2,3)
      }
      ctx.globalAlpha = 1
      haze(ctx, x, y, 13, 13, [[0,'#c36acfaa'],[1,'#b345ff00']])
      sprite(ctx,rock,ore,x - 6,y - 5)
      return
    }
    const gold = item.type === 'comet' ? '#fffcd4' : '#ffb635'
    haze(ctx,x,y,14,14,[[0,'#ffe06898'],[1,'#f7d84e00']])
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = .86 - i * .18
      paint(ctx,gold, x + Math.round(Math.sin(i * 7 + t * 3 + item.seed) * 3), y - 5 - i * 3)
    }
    ctx.globalAlpha = 1
    const size = 5 + Math.round(Math.sin(t * 4.8 + item.seed))
    star(ctx,x,y,size,gold)
    paint(ctx,gold,x - 2,y - 1,5,3)
    paint(ctx,gold,x - 1,y - 2,3,5)
    star(ctx,x,y,3,'#fff293','#fff')
  }

  function drawEffects() {
    if (game.wave && !motion.matches) {
      const radius = (1 - game.wave) * Math.hypot(game.w,game.h) * 1.4
      ctx.save()
      ctx.globalAlpha = game.wave ** 2
      for (const offset of [0,7,9]) {
        ctx.beginPath()
        ctx.arc(game.origin, game.y, radius + offset, Math.PI, Math.PI * 2)
        ctx.lineWidth = offset ? 1 : 3
        ctx.strokeStyle = offset ? '#ffac5e' : '#ffe69c'
        ctx.stroke()
      }
      ctx.restore()
    }
    for (const e of effects) {
      const progress = e.age / e.duration
      ctx.globalAlpha = 1 - progress ** 3
      if (e.type === 'splash') {
        paint(ctx,'#f7cdee',e.x - 9 * progress,e.y + 2,18 * progress)
      } else if (e.type === 'charged') {
        const label = t('game.charged')
        ctx.font = 'bold 10px sans-serif'
        const margin = Math.min(game.w / 2, ctx.measureText(label).width / 2 + 3)
        const x = clamp(e.x, margin, game.w - margin)
        ctx.fillStyle = '#ffe8a7'
        ctx.textAlign = 'center'
        ctx.fillText(label,x,e.y - 42)
      } else {
        const color = e.type === 'hit' ? '#ff725e' : '#ffe486'
        if (!motion.matches) {
          for (let j = 0; j < 9; j++) {
            const theta = j * Math.PI * .22
            const r = progress * (15 + j % 3 * 8)
            paint(ctx,color,e.x + Math.sin(theta) * r,e.y + Math.cos(theta) * r - 9 * progress,j % 2 + 1,2)
          }
        }
        if (e.value) {
          ctx.font = 'bold 10px "JetBrains Mono", monospace'
          ctx.fillStyle = '#fffcdf'
          ctx.textAlign = 'center'
          ctx.fillText('+' + e.value, clamp(e.x,13,game.w-13),e.y - 8 - 16 * progress)
        }
      }
    }
    ctx.globalAlpha = 1
  }

  function draw() {
    const t = motion.matches ? 0 : sceneTime
    ctx.drawImage(night.layer,0,0)
    Art.animate(ctx,night,t)
    if (game.state === 'ready') {
      drawDrop({type:'star', x:game.w * .22, y: game.h * .68 + Math.cos(t) * 3,seed:2},t)
      drawDrop({type:'rock', x:game.w * .78, y: game.h * .73 + Math.sin(t) * 4,seed:1},t)
    }
    for (const item of game.drops) drawDrop(item,t)
    boat(Math.round(game.x),game.y + Math.round(Math.sin(t * 3) * .82),t)
    drawEffects()
  }

  function updateHUD() {
    const signature = [I18n.locale, game.score, game.combo, game.remaining, game.lives, game.charge, game.state].join(',')
    if (hudState === signature) return
    hudState = signature
    const fields = [
      ['score','✦ ' + String(game.score).padStart(4,'0')],
      ['combo',game.multiplier > 1 ? t('game.combo', {count:game.combo, multiplier:game.multiplier}) : ''],
      ['timer',game.remaining === 60 ? '01:00' : '00:' + String(game.remaining).padStart(2,'0')],
      ['hearts','♥'.repeat(game.lives) + '♡'.repeat(3 - game.lives)],
      ['charge',game.charge + '/5']
    ]
    for (const [id,value] of fields) if ($(id).textContent !== value) $(id).textContent = value
    $('score').setAttribute('aria-label', t('game.score', {score:game.score}))
    $('hearts').setAttribute('aria-label', t('game.lives', {count:game.lives}))
    const enabled = game.state === 'playing' && game.charged
    pulse.disabled = !enabled
    pulse.style.setProperty('--progress', game.charge * 20 + '%')
    pulse.title = t(enabled ? 'game.release' : 'game.charge')
  }
  function updateButton(button,name,label) {
    button.title = label
    button.setAttribute('aria-label',label)
    button.querySelector('use').setAttribute('href','#' + name)
  }

  function resetControls() {
    dragging = null
    keys.clear()
    game.target = null
  }

  function updateStage(focus = true) {
    const { state,score } = game
    const playing = state === 'playing', paused = state === 'paused'
    if (state === 'finished') document.dispatchEvent(new Event('voyagecomplete'))
    const ended = state === 'lost' || state === 'finished'
    const high = game.daily ? (daily.date === game.date ? daily.score : 0) : best
    const record = ended && score > high
    if (record) {
      if (game.daily) {
        daily = { date:game.date, score }
        try { localStorage.setItem('jh.lake.daily',JSON.stringify(daily)) } catch {}
      } else {
        best = score
        try { localStorage.setItem('jh.lake.high',String(score)) } catch {}
      }
    }
    resetControls()
    hud.hidden = !playing
    panel.hidden = playing
    pause.disabled = !playing && !paused
    $('restart').hidden = !paused
    $('modes').hidden = playing || paused
    for (const choice of $('modes').children) choice.setAttribute('aria-pressed',String(game.mode === choice.dataset.mode))
    $('round-stats').hidden = !ended
    if (ended) $('round-stats').textContent = t('game.stats',{stars:game.stars,streak:game.streak,waves:game.waves})
    updateButton(pause, paused ? 'play' : 'pause', t(paused ? 'game.resumeTimer' : 'game.pause'))
    pause.title = t(paused ? 'game.resume' : 'game.pause') + ' [P]'
    updateButton(sound, soundOn ? 'sound' : 'mute', t(soundOn ? 'game.soundOff' : 'game.soundOn'))
    updateHUD()
    if (playing) {
      $('game-info').textContent = t('game.active')
      canvas.focus({preventScroll:true})
      return
    }
    const stages = {
      ready: ['game.title', game.daily ? 'game.dailyTip' : 'game.readyTip', 'game.start'],
      paused: ['game.paused', 'game.pausedTip', 'game.resume'],
      lost: ['game.lost', 'game.lostTip', 'game.again'],
      finished: ['game.finished', 'game.finishedTip', 'game.again']
    }
    const [heading, instructions, action] = stages[state]
    const title = t(heading)
    const tip = t(instructions, {
      score, seconds: paused ? game.remaining : Math.floor(game.time),
      lives: t('game.lives', {count:game.lives})
    })
    $('stage-title').textContent = title
    $('stage-tip').textContent = tip
    $('game-info').textContent = title + ' ' + tip + (ended ? ' ' + $('round-stats').textContent : '')
    $('best').textContent = t(record ? 'game.record' : game.daily ? 'game.dailyBest' : 'game.best', {
      score:String(record ? score : high).padStart(4,'0'),date:game.date
    })
    start.textContent = t(action)
    if (focus) start.focus({preventScroll:true})
  }

  function schedule() {
    cancelAnimationFrame(frame)
    if (!modal.open || document.hidden) return
    if (game.state === 'playing' || (game.state === 'ready' && !motion.matches)) frame = requestAnimationFrame(tick)
  }

  function tick(now) {
    if (!modal.open) return
    const elapsed = clamp((now - last) / 1000,0,.08)
    if (game.state === 'playing') {
      last = now
      sceneTime += elapsed
      accumulated += elapsed
      const dir = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'))
      while (accumulated >= 1/120) {
        game.step(1/120,dir)
        accumulated -= 1/120
      }
      for (const event of game.events) {
        effect(event.type)
        if (event.type === 'charged') $('game-info').textContent = t('game.charged')
        if (event.type !== 'pulse' && event.type !== 'lost' && event.type !== 'finished') {
          effects.push({...event, age:0, duration:event.type === 'charged' ? 1.05 : .52})
        }
      }
      game.events.length = 0
      for (let i = effects.length - 1; i >= 0; i--) {
        effects[i].age += elapsed
        if (effects[i].age > effects[i].duration) effects.splice(i,1)
      }
      if (game.state !== 'playing') updateStage()
      else updateHUD()
      draw()
    } else if (!motion.matches && game.state === 'ready' && elapsed >= .033) {
      last = now
      sceneTime += elapsed
      draw()
    }
    schedule()
  }

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!modal.open || !width || !height) return
    const scale = clamp(height / 244, 1.35, 2.4)
    const w = Math.round(width / scale), h = Math.round(height / scale)
    const weather = game.daily ? 'aurora' : 'clear'
    if (night?.weather === weather && w === canvas.width && h === canvas.height) return
    canvas.width = w
    canvas.height = h
    night = Art.landscape(w,h,{game:true, deep:true,weather})
    game.resize(w,h)
    effects.length = 0
    draw()
  }

  function open(mode = 'classic') {
    if (modal.open) return
    game.reset(mode)
    sceneTime = accumulated = 0
    effects.length = 0
    canvas.tabIndex = -1
    modal.showModal()
    resize()
    updateStage()
    draw()
    last = performance.now()
    schedule()
  }
  function begin(restart = false) {
    audioReady()
    if (!restart && game.state === 'paused') game.resume()
    else {
      game.start()
      effects.length = 0
    }
    accumulated = 0
    last = performance.now()
    updateStage()
    draw()
    schedule()
  }
  function freeze() {
    if (game.state === 'playing') {
      game.pause()
      updateStage()
      schedule()
    }
  }
  function togglePause() {
    if (game.state === 'paused') begin()
    else freeze()
  }
  function release() {
    if (game.pulse()) {
      $('game-info').textContent = t('game.released')
      for (let i = effects.length - 1; i >= 0; i--) if (effects[i].type === 'charged') effects.splice(i,1)
      updateHUD()
      canvas.focus({preventScroll:true})
    }
  }
  for (const choice of $('modes').children) choice.addEventListener('click', () => {
    if (choice.dataset.mode === game.mode) return
    game.reset(choice.dataset.mode)
    effects.length = 0
    resize()
    updateStage(false)
    last = performance.now()
    schedule()
  })
  start.addEventListener('click', () => begin())
  pause.addEventListener('click',togglePause)
  $('restart').addEventListener('click', () => begin(true))
  pulse.addEventListener('click',release)
  sound.addEventListener('click', () => {
    soundOn = !soundOn
    audioReady()
    updateButton(sound, soundOn ? 'sound' : 'mute', t(soundOn ? 'game.soundOff' : 'game.soundOn'))
    try { localStorage.setItem('jh.lake.audio', soundOn ? 'on' : 'off') } catch {}
    effect('star')
    if (game.state === 'playing') canvas.focus({preventScroll:true})
  })
  modal.addEventListener('close', () => {
    cancelAnimationFrame(frame)
    resetControls()
    game.reset()
  })
  document.addEventListener('keydown', event => {
    if (!modal.open || event.altKey || event.metaKey || event.ctrlKey || event.isComposing) return
    const key = event.key.toLowerCase()
    if (key === 'p' && !event.repeat) {
      event.preventDefault()
      togglePause()
      return
    }
    if (game.state !== 'playing') return
    if (['a','d','arrowleft','arrowright'].includes(key)) {
      event.preventDefault()
      keys.add(key)
      game.target = null
    }
    if (key === ' ' && !event.repeat && event.target.tagName !== 'BUTTON') {
      event.preventDefault()
      release()
    }
  })
  document.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()))
  const steer = event => {
    const rect = canvas.getBoundingClientRect()
    game.target = clamp((event.clientX - rect.left) * game.w / rect.width, 19, game.w - 19)
  }
  canvas.addEventListener('pointerdown', event => {
    if (game.state !== 'playing' || event.button !== 0) return
    dragging = event.pointerId
    canvas.setPointerCapture(dragging)
    steer(event)
  })
  canvas.addEventListener('pointermove', event => {
    if (game.state !== 'playing') return
    if (event.pointerType === 'mouse' || event.pointerId === dragging) steer(event)
  })
  canvas.addEventListener('lostpointercapture', () => { dragging = null })
  window.addEventListener('blur',freeze)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) freeze()
    schedule()
  })
  motion.addEventListener('change',() => {
    if (modal.open) draw()
    schedule()
  })
  new ResizeObserver(resize).observe(canvas)
  window.StarLake = { open }
})()
