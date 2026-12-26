(() => {
  const $ = id => document.getElementById(id)
  const t = (key, values) => I18n.t('lake.' + key, values)
  const panel = $('lodge')
  const stops = ['trail','card','fire','book']
  const stamps = ['trail','card','fire','voyage','weather','repo']
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const palette = {
    k:'#23192f', p:'#7954b4', v:'#ad8dfa', l:'#e3cfff', b:'#487bbd', c:'#7bc7fb',
    s:'#fff7dc', y:'#ffd566', a:'#ff9b44', o:'#f66236', r:'#b43737', d:'#683341',
    n:'#453357', e:'#996151', h:'#d59062', m:'#72e6c6', g:'#27a891', f:'#146370'
  }
  const art = {
    trail:[
      '.................l...',
      '.........ss......s...',
      '........syys...llsll.',
      '........syys.....s...',
      '.......syyyys....l...',
      '.....ssyyssyass......',
      '..sssyyyssssyyasss...',
      '..syyyyyssssyyyyaa...',
      '...sayyyyssyyyyaa....',
      '....sayyyyyyyyaa.....',
      '.....sayyyyyyaa....l.',
      '.....syyyayyyya......',
      '....syyaapaayyya.....',
      '....saapp..paaya.....',
      '..l.ap.......pa......',
      '.lsl.................',
      '..l....vvvllllvvv....',
      '.....vlssvvvvvvllv...',
      '....vllpppppppppllv..',
      '....ppvvvvvvvvvvvpp..',
      '......ppppppppppp....'
    ],
    card:[
      '..............sssss..',
      '..........sssssysas..',
      '......sssscccsaaoys..',
      '..sssscccccccssssssh.',
      '..sccccccccccccccsch.',
      '..scccccccccccbsccsh.',
      '..sccccyyyyccbbbccsh.',
      '..scccyssssybbbbbcsh.',
      '..scccysssybbbbbbbsh.',
      '..scbbbyyybbbbnnnbsh.',
      '..sbbbbbbbbbnnnnnnsh.',
      '.hsssssssssssssssssh.',
      '.hyasssssssssssssayh.',
      '.hyyyaasssssssaayyyh.',
      '.hysyyyaaoooayyyssyh.',
      '.hyysssrooyorassyyyh.',
      '.hyyyyaoroaooayyyyyh.',
      '.hyyaaaysrrryyaaayyh.',
      '.haayyyyyyyyyyyyyaah.',
      '.hhhhhhhhhhhhhhhhhhh.'
    ],
    fire:[
      '..........a..........',
      '.........ya....o.....',
      '.....a...yo..........',
      '........ayo..........',
      '.......ayyoa.........',
      '.......ayyyoo...a....',
      '....o.oayyyyao.......',
      '....ooayyyyyyo.o.....',
      '....oayyyssyyooo.....',
      '...oayyyssssyaaoo....',
      '...oayyssssssyaao....',
      '...oayyssssssyyao....',
      '...roayyyyyssyaor....',
      '....roaayyyyyaor.....',
      '..hhhdroaaaaordhhh...',
      '.hyyahheorrrheehyyah.',
      '.haaaedhhehheddhaaae.',
      '..eeeedehhhhedddeee..',
      '....dhehheeeheded....',
      '..hhhaeeddddehhhaee..',
      '..eeddd......deedde..'
    ],
    book:[
      '......mmmmmmmmmmmm...',
      '...mmmssssssssssmsf..',
      '..msssssssssssssssf..',
      '.gmmmmmmmmmmmmmmmgf..',
      '.ggfggggggggggggggf..',
      '.ggfgggggyyyggggggf..',
      '.ggfgggyygggyyggggf..',
      '.ggfggygmgygmgygggf.',
      '.ggfgygggyyygggyggf..',
      '.ggfgyggyyssyggyggf..',
      '.ggfgygysssssygyggf..',
      '.ggfgyggysyygggyggf..',
      '.ggfgygggyyggggyggf..',
      '.ggfggygmgygmgygggf..',
      '.ggfgggyygggyyggggf..',
      '.ggfgggggyyyggggggf..',
      '.ggfggggggggggggggf..',
      '.ggfgggyyyyyyyggggf..',
      '.ggfggggggggggggggf..',
      '.fffffffffffffffff...',
      '....oao..............',
      '....o.o..............'
    ]
  }

  function badge(name) {
    const canvas = Art.makeLayer(25,25)
    canvas.setAttribute('aria-hidden','true')
    const ctx = canvas.getContext('2d')
    const rows = art[name]
    const outline = Object.fromEntries(Object.keys(palette).map(c => [c,palette.k]))
    for (const [x,y] of [[1,2],[2,1],[3,2],[2,3],[2,4]]) Art.sprite(ctx,rows,outline,x,y)
    Art.sprite(ctx,rows,palette,2,2)
    return canvas
  }

  function makeButton(parent, label, handler) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click',handler)
    parent.append(button)
    return button
  }

  function read(key) {
    try { return JSON.parse(localStorage.getItem('jh.' + key)) } catch { return null }
  }

  function save(key, value) {
    try { localStorage.setItem('jh.' + key,JSON.stringify(value)) }
    catch { temporary = true }
  }

  let temporary = false
  let current = ''
  const list = key => {
    const value = read(key)
    return Array.isArray(value) ? value : []
  }
  const earned = new Set(list('stamps').filter(name => stamps.includes(name)))
  const skies = new Set(list('skies').filter(name => Weather.modes.includes(name)))
  const buttons = {}
  for (const name of stops) {
    buttons[name] = [$('dock'),$('destinations')].map(parent => {
      const btn = makeButton(parent,'',() => open(name))
      btn.dataset.stop = name
      btn.setAttribute('aria-haspopup','dialog')
      const group = document.createElement('span')
      const title = document.createElement('strong')
      title.dataset.i18n = 'lake.' + name
      title.textContent = t(name)
      group.append(title,document.createElement('small'))
      btn.append(badge(name),group)
      return btn
    })
  }

  function hint(name,text) {
    buttons[name].forEach(btn => { btn.querySelector('small').textContent = text })
  }

  let messageTimer
  function notify(text) {
    clearTimeout(messageTimer)
    const award = $('award')
    const container = document.querySelector('dialog[open]') || document.body
    container.append(award)
    award.hidden = false
    award.textContent = text
    messageTimer = setTimeout(() => { award.hidden = true },3500)
  }

  function stamp(name, announce = true) {
    if (earned.has(name)) return
    earned.add(name)
    save('stamps',[...earned])
    if (announce) notify('✦ ' + t('earned') + ' · ' + t('stamp' + stamps.indexOf(name)))
    book()
  }

  function visit() {
    skies.add(Scene.mode)
    save('skies',[...skies])
    if (skies.size === Weather.modes.length) stamp('weather')
  }

  function book() {
    const total = t('collected',{n:earned.size, max:stamps.length})
    hint('book',total)
    $('stamp-count').textContent = total
    $('stamps').max = stamps.length
    $('stamps').value = earned.size
    $('album').replaceChildren()
    stamps.forEach((name,i) => {
      const unlocked = earned.has(name)
      const row = makeButton($('album'),'',() => {
        if (stops.includes(name)) return open(name)
        panel.close()
        if (name === 'voyage') StarLake.open()
        if (name === 'repo') document.querySelector('nav a[href="#repositories"]').click()
        if (name === 'weather') {
          Scene.expand()
          requestAnimationFrame(() => { if ($('viewer').open && $('weather-menu').hidden) $('weather').click() })
        }
      })
      row.className = unlocked ? 'earned' : ''
      const icon = document.createElementNS('http://www.w3.org/2000/svg','svg')
      const use = document.createElementNS(icon.namespaceURI,'use')
      icon.setAttribute('class','icon')
      icon.setAttribute('aria-hidden','true')
      use.setAttribute('href','#' + ['star','download','sun','gamepad','moon','bookmark'][i])
      icon.append(use)
      const missing = Weather.modes.filter(mode => !skies.has(mode))
      const progress = name === 'weather' ? ' (' + skies.size + '/' + Weather.modes.length + ')' : ''
      const label = t('stamp' + i) + progress
      if (name === 'weather' && missing.length) row.title = missing.map(mode => Scene.name(mode)).join(' · ')
      row.append(icon,label)
      if (unlocked) {
        row.setAttribute('aria-label',t('earned') + ' · ' + label)
        const check = document.createElement('b')
        check.textContent = '✓'
        row.append(check)
      }
    })
    $('storage-note').textContent = t(temporary ? 'temporary' : 'stored')
  }

  document.addEventListener('reposaved',() => stamp('repo'))
  document.addEventListener('voyagecomplete',() => stamp('voyage'))
  document.addEventListener('scenerychange',visit)

  function open(name) {
    stopPlayback()
    current = name
    for (const el of panel.querySelectorAll('section')) el.hidden = el.id !== name
    $('lodge-title').textContent = t(name)
    $('show-dock').hidden = name === 'menu'
    if (name === 'card') postcard()
    if (name === 'trail') prepare()
    if (name === 'book') book()
    if (name === 'fire') updateClock()
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
    $('lodge-title').focus({preventScroll:true})
  }

  $('lake-menu').onclick = $('show-dock').onclick = () => open('menu')
  panel.addEventListener('close',() => {
    if (panel.open) return
    stopPlayback()
    current = ''
  })
  for (const [key,label,run] of [
    ['G','game.classic',() => StarLake.open('classic')],
    ['','game.daily',() => StarLake.open('daily')],
    ['V','scene.view',() => Scene.expand()],
    ['T','nav.terminal',() => $('open-terminal').click()],
    ['R','nav.repos',() => document.querySelector('nav a[href="#repositories"]').click()],
    ['/','repos.search',() => { $('search').focus(); $('search').scrollIntoView({block:'center'}) }]
  ]) {
    const btn = makeButton($('quick'),'',() => { panel.close(); run() })
    const text = document.createElement('span')
    text.dataset.i18n = label
    text.textContent = I18n.t(label)
    btn.append(text)
    if (key) {
      const kbd = document.createElement('kbd')
      kbd.textContent = key
      btn.append(kbd)
      panel.addEventListener('keydown',e => {
        if (current === 'menu' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat && e.key.toUpperCase() === key) {
          e.preventDefault()
          btn.click()
        }
      })
    }
  }

  let clock = Camp.restore(read('focus'))
  let ticker
  for (const n of Camp.minutes) {
    const btn = makeButton($('minutes'),'',() => reset(n))
    btn.value = n
  }
  function reset(n) {
    clock = Camp.fresh(n)
    save('focus',clock)
    updateClock()
  }
  $('ignite').onclick = () => {
    clock = Camp.toggle(clock, Date.now())
    save('focus',clock)
    updateClock()
  }
  $('extinguish').onclick = () => reset(clock.size)

  function updateClock() {
    clearTimeout(ticker)
    const left = Camp.remaining(clock,Date.now())
    if (!left && clock.end) {
      clock = {...clock, end:0, left:0}
      save('focus',clock)
      if (earned.has('fire')) notify(t('done'))
      stamp('fire')
    }
    const running = !!clock.end
    $('camp').classList.toggle('burning',running)
    const fresh = left === Camp.duration(clock.size) && !running
    const time = Camp.display(left)
    const status = !left ? 'done' : running ? 'running' : fresh ? 'ready' : 'paused'
    hint('fire', fresh ? t('fireHint') : !left ? t('done') : (running ? '' : 'Ⅱ ') + time)
    $('countdown').textContent = time
    $('burn').max = Camp.duration(clock.size)
    $('burn').value = $('burn').max - left
    if ($('camp-state').textContent !== t(status)) $('camp-state').textContent = t(status)
    $('ignite').textContent = running ? I18n.t('game.pause') : t(!left || fresh ? 'start' : 'resume')
    $('extinguish').disabled = fresh
    for (const btn of $('minutes').children) {
      btn.disabled = running
      btn.setAttribute('aria-pressed',String(clock.size === Number(btn.value)))
    }
    document.title = (running ? time + ' · ' : !left ? '✓ ' : '') + I18n.t('page.title')
    if (running) ticker = setTimeout(updateClock,left % 1000 + 20)
  }

  window.addEventListener('storage',event => {
    if (event.key === 'jh.focus') {
      clock = Camp.restore(read('focus'))
      updateClock()
    }
  })
  document.addEventListener('visibilitychange',() => {
    if (!document.hidden) updateClock()
    else if (current === 'trail' && phase === 'watch') prepare()
  })

  function drawScene(canvas,weather,day) {
    const scene = Art.landscape(canvas.width,canvas.height,{immersive:true,day,weather})
    const ctx = canvas.getContext('2d')
    ctx.drawImage(scene.layer,0,0)
    Art.animate(ctx,scene,3.2)
  }

  const picture = Art.makeLayer(348,198)
  let sky, sunlight
  function postcard() {
    sky = Scene.mode
    sunlight = document.documentElement.dataset.theme === 'day'
    $('export-result').textContent = ''
    renderSky()
  }

  function renderSky() {
    drawScene(picture,sky,sunlight)
    $('light').textContent = I18n.t(sunlight ? 'theme.night' : 'theme.day')
    for (const btn of $('inks').children) {
      const mode = btn.value
      const name = sunlight && mode === 'clear' ? 'sunrise' : sunlight && mode === 'aurora' ? 'rainbow' : mode
      btn.textContent = I18n.t('scene.' + name)
      btn.setAttribute('aria-pressed',String(mode === sky))
    }
    compose()
  }
  function compose() {
    $('export-result').textContent = ''
    const ctx = $('print').getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#fff3db'
    ctx.fillRect(0,0,1440,960)
    ctx.drawImage(picture,24,24,1392,792)
    const caption = $('caption').value.trim() || t('greeting')
    ctx.fillStyle = '#322337'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 48px "JetBrains Mono", sans-serif'
    ctx.fillText(caption,48,889,1152)
    ctx.save()
    ctx.translate(1324,888)
    ctx.rotate(-.12)
    ctx.strokeStyle = '#bc5745'
    ctx.setLineDash([10,6])
    ctx.lineWidth = 4
    ctx.strokeRect(-81,-48,162,96)
    ctx.fillStyle = ctx.strokeStyle
    ctx.font = 'bold 24px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText('STAR LAKE',0,-15)
    ctx.font = '20px "JetBrains Mono", monospace'
    ctx.fillText(new Date().toISOString().slice(0,10),0,17)
    ctx.restore()
  }
  for (const mode of Weather.modes) {
    makeButton($('inks'),'',() => { sky = mode; renderSky() }).value = mode
  }
  $('caption').oninput = compose
  $('light').onclick = () => { sunlight = !sunlight; renderSky() }
  $('export').onclick = () => {
    const file = 'star-lake-' + sky + '.png'
    $('print').toBlob(blob => {
      if (!blob) {
        $('export-result').textContent = t('error')
        return
      }
      const a = document.createElement('a')
      a.download = file
      a.href = URL.createObjectURL(blob)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href),30000)
      stamp('card')
      $('export-result').textContent = '✓ ' + file
    },'image/png')
  }

  const points = [[40,65],[92,32],[151,69],[220,32],[260,88],[114,119]]
  const skyBox = $('night-sky')
  const stars = points.map(([x,y],i) => {
    const btn = makeButton(skyBox,String(i+1),() => pick(i))
    btn.style.left = x / 3 + '%'
    btn.style.top = y / 1.6 + '%'
    return btn
  })
  const maxLevel = 5
  let best = read('trailBest')
  if (!Number.isInteger(best) || best < 0 || best > maxLevel) best = 0
  let level = 1, path = [], attempt = [], phase, playback
  function stopPlayback() {
    clearTimeout(playback)
    for (const star of stars) star.classList.remove('lit')
  }
  function trace(sequence) {
    $('trace').setAttribute('points',sequence.map(n => points[n].join(',')).join(' '))
  }
  function state(next) {
    phase = next
    $('level').textContent = t('level',{n:level,max:maxLevel})
    $('trail-best').textContent = t('best',{n:best})
    $('cue').textContent = t(next) + (next === 'repeat' ? ' · ' + attempt.length + '/' + path.length : '')
    $('watch').textContent = t(next === 'won' ? 'next' : next === 'intro' || next === 'complete' ? 'start' : 'replay')
    $('watch').disabled = next === 'watch'
    $('retry').disabled = next === 'intro'
    stars.forEach(star => star.setAttribute('aria-disabled',String(next !== 'repeat')))
  }

  function prepare() {
    stopPlayback()
    trace([])
    attempt = []
    if (phase === 'complete') level = 1
    else if (phase === 'won') level++
    state('intro')
  }

  function showTrail() {
    stopPlayback()
    if (phase === 'won') level++
    if (phase === 'complete') level = 1
    if (['intro','won','complete'].includes(phase)) path = Camp.route(level+2)
    attempt = []
    trace([])
    state('watch')
    let index = 0
    function flash() {
      if (index === path.length) {
        trace([])
        state('repeat')
        stars[0].focus({preventScroll:true})
        return
      }
      const star = stars[path[index++]]
      star.classList.add('lit')
      trace(path.slice(0,index))
      $('cue').textContent = t('watch') + ' · ' + star.textContent
      playback = setTimeout(() => {
        star.classList.remove('lit')
        playback = setTimeout(flash,180)
      },reduced.matches ? 1050 : 720)
    }
    playback = setTimeout(flash,380)
  }

  function pick(n) {
    if (phase !== 'repeat') return
    if (n !== path[attempt.length]) {
      stopPlayback()
      state('miss')
      $('watch').focus({preventScroll:true})
      return
    }
    stopPlayback()
    stars[n].classList.add('lit')
    attempt.push(n)
    trace(attempt)
    if (attempt.length < path.length) return state('repeat')
    best = Math.max(best,level)
    save('trailBest',best)
    stamp('trail')
    state(level === maxLevel ? 'complete' : 'won')
    $('watch').focus({preventScroll:true})
  }

  $('watch').onclick = showTrail
  $('retry').onclick = () => { level = 1; phase = 'intro'; prepare() }
  panel.addEventListener('keydown',event => {
    if (current === 'trail' && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && /^[1-6]$/.test(event.key)) {
      event.preventDefault()
      pick(Number(event.key)-1)
    }
  })

  function labels() {
    hint('trail',t('trailHint'))
    hint('card',t('cardHint'))
    for (const btn of $('minutes').children) btn.textContent = t('min',{n:Number(btn.value)})
    updateClock()
    book()
  }
  drawScene(skyBox.querySelector('canvas'),'aurora',false)
  drawScene($('camp').querySelector('canvas'),'clear',false)
  const flame = badge('fire')
  flame.id = 'flame'
  $('camp').prepend(flame)
  visit()
  if (list('saved.' + Hub.login).length) stamp('repo',false)
  labels()
  document.addEventListener('localechange',labels)
})()
