(() => {
  I18n.start()
  Scene.start()
  const { t, number, clock, day, ago } = I18n
  const compactLabels = matchMedia('(max-width: 540px), (min-width: 761px) and (max-width: 1120px)')
  const $ = id => document.getElementById(id)
  const create = (tag, text, cls) => {
    const el = document.createElement(tag)
    if (text != null) el.textContent = text
    if (cls) el.className = cls
    return el
  }
  const icon = name => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const use = document.createElementNS(svg.namespaceURI, 'use')
    svg.setAttribute('class', 'icon')
    svg.setAttribute('aria-hidden', 'true')
    use.setAttribute('href', '#' + name)
    svg.append(use)
    return svg
  }
  const link = (url, text) => {
    const el = create('a', text)
    el.href = url
    el.target = '_blank'
    el.rel = 'noopener noreferrer'
    return el
  }
  const action = (label, handle) => {
    const btn = create('button', label)
    btn.type = 'button'
    btn.addEventListener('click', handle)
    return btn
  }
  const colors = new Map(Object.entries({
    JavaScript:'#f1df59', TypeScript:'#3798ef', Python:'#589dd6', Kotlin:'#b28bfa', 'C++':'#f071a3',
    HTML:'#f16b42', CSS:'#a683db', Rust:'#e7ae8f', Lua:'#647de3', Go:'#34c3dc', C:'#999fb2', Swift:'#ff8465',
    Java:'#dc9342', Shell:'#89d369', Ruby:'#ed665d', PHP:'#8994ce', Vue:'#43bd8a', Dart:'#4cc8bc'
  }))

  const tiles = {
    window: [
      '................',
      '..111111111111..',
      '.12222222222221.',
      '.12232232222221.',
      '.13333333333331.',
      '.1............1.',
      '.1..2.........1.',
      '.1...2........1.',
      '.1....2.......1.',
      '.1...2........1.',
      '.1..2...2222..1.',
      '.1............1.',
      '.13333333333331.',
      '..111111111111..'
    ],
    cube: [
      '.......11.......',
      '.....112211.....',
      '...1112222111...',
      '.11122222222111.',
      '.12212222221231.',
      '.12221122113331.',
      '.12222111133331.',
      '.12222211333331.',
      '.12222211333331.',
      '.12222211333331.',
      '.12222211333331.',
      '..112221133311..',
      '....11111311....',
      '......1111......'
    ],
    gem: [
      '.......11.......',
      '......1221......',
      '.....122231.....',
      '....12222331....',
      '...1222223331...',
      '..122222233331..',
      '.12222222333331.',
      '.11333333111111.',
      '..122333311111..',
      '...1223331111...',
      '....12333111....',
      '.....123311.....',
      '......1231......',
      '.......11.......'
    ],
    bolt: [
      '........11111...',
      '.......12221....',
      '......12221.....',
      '.....12221......',
      '....12221.......',
      '...12222111111..',
      '..12222222231...',
      '..1111112231....',
      '......12231.....',
      '.....12231......',
      '.....1231.......',
      '....1231........',
      '...131..........',
      '...1............'
    ],
    pad: [
      '...111....111...',
      '..122211112221..',
      '..122222222221..',
      '.12223222223221.',
      '.12233322222221.',
      '.12223222232221.',
      '1222222222222221',
      '1222223333222221',
      '1222331111332221',
      '12231......13221',
      '1331........1331',
      '.11..........11.'
    ],
    chip: [
      '....1..1..1.....',
      '.1111111111111..',
      '.12222222222231.',
      '1121111111112311',
      '.121.......1231.',
      '.121.1...1.1231.',
      '1121.......12311',
      '.121..111..1231.',
      '.121.......1231.',
      '1121111111112311',
      '.13222222222231.',
      '..111111111111..',
      '....1..1..1.....'
    ],
    folder: [
      '..11111.........',
      '.1222221........',
      '.12222221111111.',
      '.13333333333331.',
      '.13333333333331.',
      '.11111111111111.',
      '1222222222222221',
      '1222222222222221',
      '.12222222222221.',
      '.12222222222221.',
      '.13222222222231.',
      '..111111111111..'
    ]
  }
  const variants = new Map()
  function tile(repo) {
    const el = create('canvas', '', 'pixel-icon')
    el.width = el.height = 16
    el.setAttribute('aria-hidden', 'true')
    const lang = repo.language
    const types = {
      'C++': ['cube','#92caff','#5194df','#3261bc'],
      Kotlin: ['gem','#e1a1fc','#bd74ea','#813dc3'],
      Python: ['chip','#9ee5cc','#61c396','#318374'],
      JavaScript: [['pad','bolt','cube'][variants.get(repo.name) % 3],'#ffed93','#ffc946','#d18b2b'],
      TypeScript: ['window','#8dccff','#498fd8','#2c5999']
    }
    const [key, bright, mid, shade] = Object.hasOwn(types, lang) ? types[lang] : [lang ? 'folder' : 'window','#ffb08b','#ff825b','#a34b3c']
    const rows = tiles[key]
    Art.sprite(el.getContext('2d'), rows, {1:bright,2:mid,3:shade}, 0, Math.floor((16 - rows.length) / 2))
    return el
  }

  let user, repos, syncResults, lastSync = 0, busy = false, limit = 10
  const search = $('search')
  const language = $('language')
  const order = $('sort')
  const count = $('repo-count')
  const list = $('repos')
  const consolePanel = $('terminal-panel')
  const expanded = new Set()
  const saved = new Set()
  const savedKey = 'jh.saved.' + Hub.login
  let onlySaved = false
  try {
    const names = JSON.parse(localStorage.getItem(savedKey))
    if (Array.isArray(names)) for (const name of names) if (typeof name === 'string') saved.add(name)
  } catch {}

  function updateSaved() {
    const total = repos?.filter(repo => saved.has(repo.name)).length
    $('saved').setAttribute('aria-pressed',String(onlySaved))
    $('saved-count').textContent = total ? number(total) : ''
  }

  function savedButton(repo, btn) {
    const active = saved.has(repo.name)
    btn.setAttribute('aria-pressed',String(active))
    btn.title = t(active ? 'repos.unsave' : 'repos.save',{name:repo.name})
    btn.setAttribute('aria-label', btn.title)
  }

  function toggleSaved(repo, btn) {
    if (saved.has(repo.name)) saved.delete(repo.name)
    else {
      saved.add(repo.name)
      document.dispatchEvent(new Event('reposaved'))
    }
    try { localStorage.setItem(savedKey, JSON.stringify([...saved])) } catch {}
    if (onlySaved) {
      const index = [...list.querySelectorAll('.save-repo')].indexOf(btn)
      filter(false)
      const buttons = list.querySelectorAll('.save-repo')
      const next = buttons[index] || buttons[index-1] || $('saved')
      next.focus({ preventScroll:true })
    } else {
      updateSaved()
      savedButton(repo,btn)
    }
  }

  function repoDetails(repo, box) {
    const facts = create('div',null,'repo-facts')
    if (repo.default_branch) {
      const branch = create('span')
      branch.title = t('repos.branch')
      branch.append(icon('branch'),create('span',t('repos.branch') + ' ','sr-only'),repo.default_branch)
      facts.append(branch)
    }
    if (repo.license && repo.license !== 'NOASSERTION') facts.append(create('span',t('repos.license') + ' · ' + repo.license))
    if (repo.fork) facts.append(create('span',t('repos.forked')))
    if (repo.archived) facts.append(create('span',t('repos.archived')))
    if (repo.updated_at) facts.append(create('span',t('repos.updatedAt',{date:day(repo.updated_at),time:clock(repo.updated_at)})))
    if (facts.childElementCount) box.append(facts)
    if (repo.topics.length) {
      const topics = create('div',null,'repo-topics')
      for (const topic of repo.topics) {
        const btn = action('#' + topic, () => {
          search.value = topic
          filter()
          search.focus()
        })
        btn.title = t('repos.topic',{topic})
        topics.append(btn)
      }
      box.append(topics)
    }
    const clone = create('div',null,'clone')
    const command = create('input')
    command.value = 'git clone ' + repo.html_url + '.git'
    command.readOnly = true
    command.setAttribute('aria-label',t('repos.clone',{name:repo.name}))
    command.addEventListener('click',() => command.select())
    const status = create('span',null,'sr-only')
    status.setAttribute('role','status')
    let reset
    const copy = action(null,async () => {
      clearTimeout(reset)
      try {
        await navigator.clipboard.writeText(command.value)
        copy.replaceChildren(icon('check'),t('repos.copied'))
        status.className = 'sr-only'
        status.textContent = t('repos.copied')
        reset = setTimeout(() => {
          copy.replaceChildren(icon('copy'),t('repos.copy'))
          status.textContent = ''
        },1800)
      } catch {
        copy.replaceChildren(icon('copy'),t('repos.copy'))
        command.focus()
        command.select()
        status.className = 'manual'
        status.textContent = t('repos.manual')
      }
    })
    copy.append(icon('copy'),t('repos.copy'))
    clone.append(command,copy)
    box.append(clone,status)
  }

  function showProfile(data) {
    const details = $('details')
    details.replaceChildren()
    $('bio').hidden = !data?.bio.trim()
    $('bio').textContent = data?.bio || ''
    $('display-name').textContent = data?.name || Hub.login
    function fact(name, text, href) {
      const element = href ? link(href) : create('span')
      element.append(icon(name), text)
      details.append(element)
    }
    if (data?.location) fact('pin', data.location)
    if (data?.created_at) fact('calendar', t('profile.joinedYear', {year:data.created_at.slice(0, 4)}))
    if (data) fact('people', t('profile.followers', {count:data.followers}), Hub.url + '?tab=followers')
    else fact('github', '@' + Hub.login, Hub.url)
  }

  function repoRow(repo) {
    const li = create('li')
    li.dataset.name = repo.name
    const row = link(repo.html_url)
    row.className = 'repo'
    const main = create('div', null, 'repo-main')
    const desc = create('div')
    desc.append(create('h3', repo.name))
    if (repo.description) desc.append(create('p', repo.description))
    main.append(tile(repo), desc)
    const lang = create('span', null, 'lang')
    const dot = create('i')
    dot.style.background = colors.get(repo.language) || '#9096a5'
    lang.title = repo.language || t('repos.unlabeled')
    lang.append(dot, create('span', lang.title))
    const measure = (name, value, key) => {
      const span = create('span', null, 'metric')
      const label = t(key, {count:value})
      span.append(icon(name), number(value))
      span.setAttribute('aria-label', label)
      span.title = label
      return span
    }
    const time = create('time', ago(repo.updated_at, compactLabels.matches))
    if (repo.updated_at) {
      time.dateTime = repo.updated_at
      time.title = t('repos.updatedAt', {date:day(repo.updated_at), time:clock(repo.updated_at)})
    }
    row.append(main, lang, measure('star', repo.stargazers_count, 'repos.starCount'), measure('fork', repo.forks_count, 'repos.forkCount'), time)
    const line = create('div',null,'repo-line')
    const bookmark = action(null,() => toggleSaved(repo,bookmark))
    bookmark.className = 'icon-btn save-repo'
    bookmark.append(icon('bookmark'))
    savedButton(repo,bookmark)
    const box = create('div',null,'repo-details')
    box.id = 'details-' + repo.name
    const toggle = action(null,() => {
      if (expanded.has(repo.name)) expanded.delete(repo.name)
      else expanded.add(repo.name)
      display()
    })
    toggle.className = 'icon-btn show-repo'
    toggle.setAttribute('aria-controls',box.id)
    toggle.append(icon('down'))
    function display() {
      const open = expanded.has(repo.name)
      toggle.setAttribute('aria-expanded',String(open))
      toggle.title = t(open ? 'repos.collapse' : 'repos.details',{name:repo.name})
      toggle.setAttribute('aria-label',toggle.title)
      box.hidden = !open
      if (open && !box.childElementCount) repoDetails(repo,box)
    }
    display()
    line.append(row,bookmark,toggle)
    li.append(line,box)
    return li
  }

  function filter(reset = true) {
    if (reset) limit = 10
    $('language-label').textContent = compactLabels.matches && !language.value ? t('repos.allShort') : language.selectedOptions[0].textContent
    $('sort-label').textContent = compactLabels.matches && order.value === 'updated' ? t('repos.updatedShort') : order.selectedOptions[0].textContent
    updateSaved()
    if (!repos) return
    const results = Hub.select(repos, search.value, language.value, order.value, onlySaved ? saved : null)
    count.textContent = number(results.length)
    $('filter-result').textContent = t('repos.found', {count:results.length})
    $('more').hidden = limit >= results.length
    const items = results.slice(0, limit).map(repoRow)
    if (items.length === 0) {
      const unsaved = onlySaved && !repos.some(repo => saved.has(repo.name))
      const empty = create('li', t(!repos.length ? 'repos.empty' : unsaved ? 'repos.savedEmpty' : 'repos.noMatches'), 'empty')
      if (repos.length) empty.append(action(t('repos.clear'), () => {
        onlySaved = false
        search.value = language.value = ''
        filter()
        search.focus()
      }))
      items.push(empty)
    }
    const focus = document.activeElement
    const parent = focus.closest('#repos li[data-name]')
    const index = parent ? [...parent.querySelectorAll('button,a,input')].indexOf(focus) : -1
    list.replaceChildren(...items)
    if (index !== -1) items.find(item => item.dataset.name === parent.dataset.name)?.querySelectorAll('button,a,input')[index]?.focus({preventScroll:true})
  }
  function showRepos(data) {
    list.ariaBusy = String(busy)
    if (!data) {
      const empty = create('li', t('repos.unavailable'), 'empty')
      empty.append(link(Hub.url + '?tab=repositories', t('repos.viewAll')))
      list.replaceChildren(empty)
      $('more').hidden = true
      count.textContent = ''
      return
    }
    const picked = language.value
    variants.clear()
    for (const item of Hub.select(data, '', 'JavaScript', 'name')) variants.set(item.name, variants.size)
    language.replaceChildren(new Option(t('repos.all'), ''))
    for (const [lang] of Hub.languages(data)) language.add(new Option(lang, lang))
    if (data.some(repo => !repo.language)) language.add(new Option(t('repos.unlabeled'),'-'))
    if ([...language.options].some(option => option.value === picked)) language.value = picked
    filter(false)
  }
  function syncStatus() {
    const status = $('network')
    $('sync').disabled = busy
    list.ariaBusy = String(busy)
    if (busy) {
      if (!status.hidden) status.textContent = t('sync.retrying')
      $('freshness').textContent = t('sync.active')
      return
    }
    const errors = syncResults.filter(item => item.error)
    status.hidden = errors.length === 0
    status.replaceChildren()
    $('freshness').textContent = status.hidden ? t('sync.synced', {time:clock(lastSync)}) : t('sync.incomplete')
    if (status.hidden) return
    const limited = errors.find(item => item.error.message === 'limited')
    const messages = [t(limited ? 'sync.rate' : 'sync.offline')]
    if (limited?.error.reset > lastSync) messages.push(t('sync.reset', {time:clock(limited.error.reset)}))
    for (const [index, result] of syncResults.entries()) {
      if (!result.error) continue
      if (result.data) {
        messages.push(t(index === 0 ? 'sync.profileCache' : 'sync.repoCache', {date:day(result.at), time:clock(result.at)}))
      } else {
        messages.push(t(index === 0 ? 'sync.profileMissing' : 'sync.repoMissing'))
      }
    }
    status.append(messages.join(' '), action(t('sync.retry'), sync))
  }

  async function sync() {
    if (busy) return
    busy = true
    syncStatus()
    syncResults = await Promise.all([
      Hub.load('profile').then(result => {
        user = result.data
        showProfile(user)
        return result
      }),
      Hub.load('repos').then(result => {
        repos = result.data
        showRepos(repos)
        return result
      })
    ])
    lastSync = Date.now()
    busy = false
    syncStatus()
    if (consolePanel.open && initialView) renderAbout()
  }

  $('year').textContent = new Date().getFullYear()
  $('saved').addEventListener('click', () => {
    onlySaved = !onlySaved
    filter()
  })
  $('sync').addEventListener('click', sync)
  $('more').addEventListener('click', () => {
    const start = limit
    limit += 10
    filter(false)
    list.children[start]?.firstElementChild?.focus({preventScroll:true})
  })
  search.addEventListener('input', () => filter())
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !search.value) search.blur()
  })
  language.addEventListener('change', () => filter())
  order.addEventListener('change', () => filter())
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - lastSync > 300000) sync()
  })
  window.addEventListener('online', sync)
  setInterval(() => {
    if (!document.hidden && !document.querySelector('dialog[open]') && Date.now() - lastSync > 600000) sync()
  }, 60000)
  function searchHint() {
    search.placeholder = t(compactLabels.matches ? 'repos.searchShort' : 'repos.search')
  }
  compactLabels.addEventListener('change', () => {
    searchHint()
    filter(false)
  })
  searchHint()
  user = Hub.cached('profile').data || undefined
  repos = Hub.cached('repos').data || undefined
  if (user) showProfile(user)
  if (repos) showRepos(repos)
  else filter(false)
  sync()

  function theme(toggle = false) {
    const root = document.documentElement
    const day = (root.dataset.theme === 'day') !== toggle
    root.dataset.theme = day ? 'day' : 'night'
    const label = t(day ? 'theme.night' : 'theme.day')
    $('theme').replaceChildren(icon(day ? 'moon' : 'sun'))
    $('theme').setAttribute('aria-label', label)
    $('theme').title = label
    document.querySelector('meta[name=theme-color]').content = day ? '#fffaf2' : '#101114'
    if (toggle) {
      try { localStorage.setItem('jh.theme', root.dataset.theme) } catch {}
    }
  }
  theme()
  $('theme').addEventListener('click', () => theme(true))
  const home = document.querySelector('nav a[href="#home"]')
  const projects = document.querySelector('nav a[href="#repositories"]')
  function activeNav() {
    const viewed = $('repositories').getBoundingClientRect().top <= Math.max(100, window.innerHeight * .34) && scrollY > 12
    const [current,other] = viewed ? [projects,home] : [home,projects]
    other.removeAttribute('aria-current')
    current.setAttribute('aria-current','location')
  }
  window.addEventListener('scroll', activeNav, {passive:true})
  activeNav()

  const input = $('command')
  const output = $('terminal-output')
  const touch = matchMedia('(pointer: coarse)')
  const history = []
  let cursor = 0, initialView = false
  const commands = ['whoami', 'repos', 'find', 'saved', 'play', 'daily', 'weather', 'view', 'theme', 'menu', 'clear', 'exit', 'help']
  function write(...children) {
    const line = create('p')
    line.append(...children)
    output.append(line)
    return line
  }
  function about() {
    if (!user) {
      write(t(busy ? 'profile.loading' : 'profile.unavailable') + ' ', link(Hub.url, '@' + Hub.login))
      return
    }
    const avatar = create('img')
    avatar.alt = ''
    if (user.avatar_url) avatar.src = user.avatar_url
    avatar.addEventListener('error', () => avatar.remove(), {once:true})
    const identity = create('span', null, 'identity')
    identity.append(link(Hub.url, '@' + user.login))
    const info = create('span', null, 'profile-facts')
    if (user.location || user.company) info.append(create('span', [user.location, user.company].filter(Boolean).join(' · ')))
    if (user.created_at) info.append(create('span', t('profile.joinedDate', {date:day(user.created_at)})))
    identity.append(info)
    write(user.avatar_url ? avatar : '', identity).className = 'portrait'
    if (user.bio.trim()) write(user.bio)
    const totals = write()
    totals.className = 'profile-totals'
    for (const [name, value] of [['terminal.repoCount',user.public_repos], ['terminal.followers',user.followers], ['terminal.following',user.following]]) {
      const item = create('span',t(name) + ' ')
      item.append(create('b', number(value)))
      totals.append(item)
    }
    if (repos) {
      const stats = Hub.languages(repos)
      if (stats.length) {
        const bar = create('span', null, 'language-bar')
        bar.setAttribute('aria-hidden', 'true')
        const chips = create('span', null, 'language-counts')
        for (const [lang, n] of stats) {
          const section = create('i')
          section.style.flexGrow = n
          section.style.background = colors.get(lang) || '#9096a5'
          bar.append(section)
          const chip = create('span', lang + ' × ' + number(n))
          chip.style.setProperty('--dot', section.style.background)
          chips.append(chip)
        }
        write(create('b', t('terminal.languages')), bar, chips)
      }
      const recent = Hub.select(repos)[0]
      if (recent) write(t('terminal.latest') + '  ', link(recent.html_url, recent.name), '  ', ago(recent.updated_at, compactLabels.matches))
    }
  }
  function run(text) {
    const line = text.trim()
    input.value = ''
    if (!line) return
    initialView = false
    if (line !== history.at(-1)) history.push(line)
    if (history.length > 40) history.shift()
    cursor = history.length
    write(create('strong', '❯ '), create('b', line))
    const word = line.split(/\s/,1)[0].toLowerCase()
    const argument = line.slice(word.length).trim()
    const command = argument && !['find','weather'].includes(word) ? '' : word
    switch (command) {
      case 'help':
        write(commands.map(word => word.padEnd(9) + t('terminal.' + word)).join('\n'))
        break
      case 'whoami':
        about()
        break
      case 'find':
        if (!argument) {
          write(t('terminal.find'))
          break
        }
        consolePanel.close()
        search.value = argument
        language.value = ''
        onlySaved = false
        filter()
        search.focus({preventScroll:true})
        search.scrollIntoView({block:'center'})
        return
      case 'repos':
      case 'saved':
        if (!repos) write(t(busy ? 'repos.loading' : 'repos.unavailable'))
        else if (repos.length === 0) write(t('repos.empty'))
        else {
          const results = Hub.select(repos,'','','updated',command === 'saved' ? saved : null)
          if (!results.length) write(t('repos.savedEmpty'))
          else write(...results.flatMap(r => [link(r.html_url, r.name), '   ' + (r.language || t('repos.unlabeled')) + '\n']))
        }
        break
      case 'weather':
        if (!Scene.select(argument.toLowerCase())) write(t('terminal.weather'))
        else write(Scene.current)
        break
      case 'menu':
        consolePanel.close()
        $('lake-menu').click()
        return
      case 'view':
        consolePanel.close()
        Scene.expand()
        return
      case 'play':
      case 'daily':
        consolePanel.close()
        StarLake.open(command === 'daily' ? 'daily' : 'classic')
        return
      case 'theme':
        theme(true)
        write(t(document.documentElement.dataset.theme === 'day' ? 'theme.lightMode' : 'theme.darkMode'))
        break
      case 'clear':
        output.replaceChildren()
        break
      case 'exit':
        consolePanel.close()
        return
      default:
        write(t('terminal.unknown'))
    }
    output.scrollTop = output.scrollHeight
    input.focus({preventScroll:true})
  }

  function renderAbout() {
    output.replaceChildren()
    write(create('strong', '❯ '), create('b', 'whoami'))
    about()
    output.scrollTop = 0
  }
  function openTerminal() {
    input.autofocus = !touch.matches
    output.autofocus = touch.matches
    consolePanel.showModal()
    initialView = true
    cursor = history.length
    input.value = ''
    renderAbout()
  }
  $('open-terminal').addEventListener('click', openTerminal)
  for (const word of ['whoami','repos','saved','play','daily','view','theme','help','clear']) {
    const btn = action(word, () => run(word))
    btn.dataset.i18nTitle = 'terminal.' + word
    btn.title = t(btn.dataset.i18nTitle)
    $('shortcuts').append(btn)
  }
  $('command-form').addEventListener('submit', event => {
    event.preventDefault()
    run(input.value)
  })
  input.addEventListener('keydown', event => {
    if (event.isComposing) return
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)))
      input.value = history[cursor] || ''
    }
    if (event.key === 'Tab' && !event.shiftKey && input.value) {
      const choices = commands.filter(word => word.startsWith(input.value.toLowerCase()))
      if (choices.length === 1 && input.value !== choices[0]) {
        event.preventDefault()
        input.value = choices[0]
      }
    }
  })
  document.addEventListener('localechange', () => {
    theme()
    searchHint()
    if (user !== undefined) showProfile(user)
    if (repos !== undefined) showRepos(repos)
    if (!repos) filter(false)
    syncStatus()
    if (consolePanel.open && initialView) renderAbout()
  })
  document.querySelectorAll('dialog').forEach(panel => {
    panel.querySelector('[data-close]').addEventListener('click', () => panel.close())
    let outside = false
    function isOutside(event) {
      const {top,bottom,left,right} = panel.getBoundingClientRect()
      return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
    }
    panel.addEventListener('pointerdown', event => { outside = isOutside(event) })
    panel.addEventListener('click', event => {
      if (outside && isOutside(event) && event.target === panel && panel.id !== 'game') panel.close()
    })
  })
  for (const btn of document.querySelectorAll('[data-play]')) btn.addEventListener('click', () => StarLake.open())
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.repeat) return
    if (document.querySelector('dialog[open]') || event.target.closest('input,select,textarea,[contenteditable]')) return
    const actions = {
      m: () => $('lake-menu').click(), h: () => home.click(), r: () => projects.click(), t: openTerminal, g: () => StarLake.open(),
      '/': () => { search.focus({preventScroll:true}); search.scrollIntoView({block:'center'}) }
    }
    const key = event.key.toLowerCase()
    if (Object.hasOwn(actions,key)) {
      event.preventDefault()
      actions[key]()
    }
  })
})()
