(() => {
  const $ = id => document.getElementById(id)
  const { t } = I18n
  const root = document.documentElement
  const sky = document.querySelector('.sky')
  const base = $('scene')
  const glints = $('lights')
  const fade = $('fade')
  const ctx = glints.getContext('2d')
  const spot = $('lake-cat')
  const viewer = $('viewer')
  const controls = $('scene-controls')
  const menu = $('weather-menu')
  const picker = $('weather')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const mobile = matchMedia('(max-width: 760px)')
  const modes = Weather.modes
  const options = []
  const sparks = []
  const interval = 1000 / 30
  let scene, frame, previous, hover = false, inView = true, elapsed = 0
  let weather = 'clear', paused = false, previewDay, heartUntil = 0
  try {
    const saved = localStorage.getItem('jh.weather')
    if (modes.includes(saved)) weather = saved
    paused = localStorage.getItem('jh.paused') === 'true'
  } catch {}

  const isDay = () => root.dataset.theme === 'day'
  const still = () => paused || motion.matches
  const name = mode => t('scene.' + (isDay() && mode === 'clear' ? 'sunrise' : isDay() && mode === 'aurora' ? 'rainbow' : mode))
  const active = () => !document.hidden && (viewer.open || (inView && !document.querySelector('dialog[open]')))

  function button(id, icon, label, key) {
    const el = $(id)
    el.setAttribute('aria-label', label)
    el.title = label + ' [' + key + ']'
    el.querySelector('use').setAttribute('href','#' + icon)
  }

  function update() {
    const day = isDay()
    $('weather-name').textContent = name(weather)
    picker.title = t('scene.choose') + ' [W]'
    picker.setAttribute('aria-label', t('scene.choose') + ' · ' + name(weather))
    Weather.icon($('weather-icon'), weather, day)
    button('motion',still() ? 'play' : 'pause', t(motion.matches ? 'scene.reduced' : paused ? 'scene.resume' : 'scene.pause'),'P')
    $('motion').disabled = motion.matches
    button('scene-view','expand',t('scene.view'),'V')
    $('scene-view').hidden = viewer.open
    $('save-scene').hidden = !viewer.open
    root.toggleAttribute('data-paused', still())
    for (const [i, option] of options.entries()) {
      option.setAttribute('aria-pressed',String(modes[i] === weather))
      option.lastElementChild.textContent = name(modes[i])
    }
  }

  function effects() {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const { x,y,time } = sparks[i]
      const age = elapsed - time
      if (age >= 1.5) {
        sparks.splice(i,1)
      } else if (y < scene.water) {
        Art.meteor(ctx,x,y,age,scene.h)
      } else {
        for (const lag of [0,.33]) {
          const progress = (age - lag) / 1.15
          if (progress < 0 || progress > 1) continue
          const r = Math.round(19 * Math.sqrt(progress))
          ctx.globalAlpha = (1 - progress) * .86
          for (let j = 0; j < 44; j++) {
            const angle = Math.PI * 2 * j / 44
            Art.paint(ctx,scene.shimmer,x + r * Math.cos(angle),y + .23 * r * Math.sin(angle))
          }
        }
      }
    }
    ctx.globalAlpha = 1
  }

  function draw() {
    ctx.clearRect(0,0,scene.w,scene.h)
    Art.animate(ctx,scene,elapsed,hover || elapsed < heartUntil)
    effects()
  }

  function tick(now) {
    if (!active() || still()) return
    const delta = now - previous
    if (delta >= interval - .5) {
      const offset = (delta + .5) % interval - .5
      previous = now - offset
      elapsed += Math.min(.1,(delta - offset) / 1000)
      draw()
    }
    frame = requestAnimationFrame(tick)
  }

  function resume() {
    cancelAnimationFrame(frame)
    if (!scene || !active()) return
    draw()
    if (still()) return
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function resize() {
    const width = base.clientWidth, height = base.clientHeight
    if (!width || !height) return
    const immersive = viewer.open
    const compact = immersive ? width < height : mobile.matches
    const day = isDay()
    const scale = immersive ? Math.max(1.6, height / 268, width / 780)
      : compact ? Art.clamp(width / 190,1.93,2.9) : Art.clamp(height / 204,2,3.7)
    const w = Math.max(1,Math.round(width / scale)), h = Math.max(1,Math.round(height / scale))
    if (scene?.w === w && scene.h === h && scene.day === day && scene.compact === compact && scene.weather === weather && scene.immersive === immersive) return
    const blend = scene && scene.immersive === immersive && (scene.day !== day || scene.weather !== weather) && active() && !still()
    for (const effect of fade.getAnimations()) effect.cancel()
    fade.hidden = !blend
    if (blend) {
      fade.width = scene.w
      fade.height = scene.h
      const overlay = fade.getContext('2d')
      overlay.drawImage(base,0,0)
      overlay.drawImage(glints,0,0)
      const transition = fade.animate([{ opacity:1 }, { opacity:0 }], {duration:520,easing:'ease-in-out'})
      transition.onfinish = () => { fade.hidden = true }
    }
    scene = Art.landscape(w,h,{day,compact,weather,immersive})
    base.width = glints.width = w
    base.height = glints.height = h
    base.getContext('2d').drawImage(scene.layer,0,0)
    sparks.length = 0
    if (!immersive) {
      spot.style.left = (scene.catX - 12) * width / w + 'px'
      spot.style.bottom = (h - scene.catY - 3) * height / h + 'px'
      spot.style.width = 32 * width / w + 'px'
      spot.style.height = 34 * height / h + 'px'
    }
    resume()
  }

  function hideMenu(focus = false) {
    if (menu.hidden) return
    menu.hidden = true
    picker.setAttribute('aria-expanded','false')
    if (focus) picker.focus({ preventScroll:true })
  }

  function showMenu() {
    if (previewDay !== isDay()) {
      previewDay = isDay()
      for (const [i,option] of options.entries()) {
        const canvas = option.firstChild
        const mini = Art.landscape(134,76,{day:previewDay,weather:modes[i],immersive:true})
        const preview = canvas.getContext('2d')
        preview.drawImage(mini.layer,0,0)
        Art.animate(preview,mini,2)
      }
    }
    menu.hidden = false
    picker.setAttribute('aria-expanded','true')
    options[modes.indexOf(weather)].focus({preventScroll:true})
  }

  function select(mode) {
    if (!modes.includes(mode)) return false
    weather = mode
    document.dispatchEvent(new Event('scenerychange'))
    try { localStorage.setItem('jh.weather',mode) } catch {}
    hideMenu(true)
    update()
    resize()
    return true
  }

  function togglePause() {
    if (motion.matches) return
    paused = !paused
    try { localStorage.setItem('jh.paused',String(paused)) } catch {}
    update()
    resume()
  }

  function expand() {
    hideMenu()
    hover = false
    viewer.prepend(sky)
    viewer.append(controls)
    viewer.showModal()
    update()
    resize()
  }

  function restore() {
    hideMenu()
    $('home').prepend(sky)
    document.querySelector('.scene-tools').append(controls)
    update()
    resize()
    $('scene-view').focus({ preventScroll:true })
  }

  function save() {
    const scale = Math.max(1, Math.min(8, Math.floor(Math.min(3840 / scene.w,3840 / scene.h))))
    const image = Art.makeLayer(scene.w * scale,scene.h * scale)
    const target = image.getContext('2d')
    target.imageSmoothingEnabled = false
    target.scale(scale,scale)
    target.drawImage(base,0,0)
    target.drawImage(glints,0,0)
    const link = document.createElement('a')
    link.download = 'star-lake-' + weather + (scene.day ? '-day' : '-night') + '.png'
    image.toBlob(blob => {
      if (!blob) return
      link.href = URL.createObjectURL(blob)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href),30000)
    },'image/png')
  }

  function interact(event) {
    if (still() || event.composedPath().some(node => node.matches?.('a,button,select,.intro-text,header,.scene-tools'))) return
    const rect = glints.getBoundingClientRect()
    const x = Math.round((event.clientX - rect.left) * scene.w / rect.width)
    const y = Math.round((event.clientY - rect.top) * scene.h / rect.height)
    if (x < 0 || x > scene.w || y < 0 || y > scene.h) return
    if (Math.abs(x - scene.catX) < 18 && y < scene.catY + 4 && y > scene.catY - 32) {
      heartUntil = elapsed + 1.65
      return
    }
    if (sparks.length >= 8) sparks.shift()
    sparks.push({x,y,time:elapsed})
  }

  function start() {
    for (const mode of modes) {
      const option = document.createElement('button')
      const preview = Art.makeLayer(134,76)
      preview.setAttribute('aria-hidden','true')
      option.append(preview,document.createElement('span'))
      option.addEventListener('click',() => select(mode))
      menu.append(option)
      options.push(option)
    }
    picker.addEventListener('click',() => menu.hidden ? showMenu() : hideMenu(true))
    $('motion').addEventListener('click',togglePause)
    $('scene-view').addEventListener('click',expand)
    $('save-scene').addEventListener('click',save)
    $('home').addEventListener('click',interact)
    viewer.addEventListener('click',interact)
    viewer.addEventListener('close',restore)
    viewer.addEventListener('cancel',event => {
      if (!menu.hidden) {
        event.preventDefault()
        hideMenu(true)
      }
    })
    controls.addEventListener('focusout', event => {
      if (event.relatedTarget && !controls.contains(event.relatedTarget)) hideMenu()
    })
    document.addEventListener('pointerdown',event => {
      if (!controls.contains(event.target)) hideMenu()
    })
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return
      if (document.querySelector('dialog[open]:not(#viewer)') || event.target.closest('input,select,textarea,[contenteditable]')) return
      const key = event.key.toLowerCase()
      if (key === 'escape' && !menu.hidden) {
        event.preventDefault()
        hideMenu(true)
      } else if (['arrowleft','arrowright','arrowup','arrowdown'].includes(key) && !menu.hidden) {
        event.preventDefault()
        const direction = key === 'arrowleft' || key === 'arrowup' ? -1 : 1
        options[(options.indexOf(document.activeElement) + direction + modes.length) % modes.length].focus()
      } else if (key === 'w') {
        event.preventDefault()
        select(modes[(modes.indexOf(weather) + 1) % modes.length])
        if (viewer.open) $('scene-info').textContent = name(weather)
      } else if (key === 'p') {
        event.preventDefault()
        togglePause()
      } else if (key === 'v') {
        event.preventDefault()
        if (viewer.open) viewer.close()
        else expand()
      }
    })
    update()
    resize()
    new ResizeObserver(resize).observe(base)
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .03
      resume()
    },{threshold:.03}).observe(base)
    new MutationObserver(() => { update(); resize() }).observe(root,{attributes:true,attributeFilter:['data-theme']})
    for (const panel of document.querySelectorAll('dialog')) {
      new MutationObserver(() => { hideMenu(); resume() }).observe(panel,{attributes:true,attributeFilter:['open']})
    }
    document.addEventListener('visibilitychange',resume)
    document.addEventListener('localechange',update)
    motion.addEventListener('change',() => { update(); resume() })
    mobile.addEventListener('change',resize)
    spot.addEventListener('pointerenter',() => { hover = true; if (scene) draw() })
    spot.addEventListener('pointerleave',() => { hover = false; if (scene) draw() })
  }

  window.Scene = { start, select, expand, name, get mode() { return weather }, get current() { return name(weather) } }
})()
