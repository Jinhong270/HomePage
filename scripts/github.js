(() => {
  const login = 'Jinhong270'
  const url = 'https://github.com/' + login
  const api = 'https://api.github.com/users/' + login
  const text = value => typeof value === 'string' ? value : ''
  const count = value => Number.isSafeInteger(value) && value > 0 ? value : 0
  const validDate = value => text(value) && Number.isFinite(Date.parse(value)) ? value : ''

  function profile(user) {
    if (text(user?.login).toLowerCase() !== login.toLowerCase()) throw new Error('profile')
    return {
      login,
      name: text(user.name).trim() || login,
      bio: text(user.bio),
      location: text(user.location),
      company: text(user.company),
      avatar_url: /^https:\/\/avatars\.githubusercontent\.com\//.test(user.avatar_url) ? user.avatar_url : '',
      created_at: validDate(user.created_at),
      followers: count(user.followers),
      following: count(user.following),
      public_repos: count(user.public_repos)
    }
  }

  function repositories(list) {
    if (!Array.isArray(list)) throw new Error('repositories')
    const unique = new Map()
    for (const item of list) {
      if (item?.private || !/^[a-zA-Z0-9._-]+$/.test(text(item?.name)) || /^\.{1,2}$/.test(item.name)) continue
      const pushed = validDate(item.pushed_at)
      const updated = validDate(item.updated_at)
      unique.set(item.name, {
        name: item.name,
        html_url: url + '/' + encodeURIComponent(item.name),
        description: text(item.description),
        language: text(item.language),
        topics: Array.isArray(item.topics) ? item.topics.map(text).filter(Boolean) : [],
        default_branch: text(item.default_branch),
        license: text(item.license?.spdx_id) || text(item.license),
        updated_at: updated || pushed || validDate(item.created_at),
        stargazers_count: count(item.stargazers_count),
        forks_count: count(item.forks_count),
        fork: !!item.fork,
        archived: !!item.archived
      })
    }
    return Array.from(unique.values())
  }

  async function request(endpoint, signal) {
    const response = await fetch(api + endpoint, {
      headers: { Accept: 'application/vnd.github+json' },
      credentials: 'omit',
      cache: 'no-cache',
      referrerPolicy: 'no-referrer',
      signal
    })
    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        const error = new Error('limited')
        error.reset = Number(response.headers.get('X-RateLimit-Reset')) * 1000
        throw error
      }
      throw new Error('network')
    }
    return response.json()
  }

  async function fetchRepos(signal) {
    const all = []
    for (let page = 1; ; page++) {
      const rows = await request('/repos?type=owner&sort=updated&direction=desc&per_page=100&page=' + page, signal)
      if (!Array.isArray(rows)) throw new Error('repositories')
      all.push(...rows)
      if (rows.length < 100) break
      if (page > 1 && rows[0]?.name === all[all.length - 200]?.name) throw new Error('pagination')
    }
    return repositories(all)
  }

  const cacheKey = kind => 'jh.github.v1.' + login + '.' + kind

  function cached(kind) {
    try {
      const previous = JSON.parse(localStorage.getItem(cacheKey(kind)))
      if (previous?.at > Date.now() - 48 * 3600000 && previous.at <= Date.now()) {
        const sanitize = kind === 'profile' ? profile : repositories
        return { at: previous.at, data: sanitize(previous.data) }
      }
    } catch {}
    return { data: null }
  }

  async function load(kind) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 14500)
    try {
      const data = kind === 'profile'
        ? profile(await request('', controller.signal))
        : await fetchRepos(controller.signal)
      const current = { at: Date.now(), data }
      try { localStorage.setItem(cacheKey(kind), JSON.stringify(current)) } catch {}
      return current
    } catch (error) {
      return { ...cached(kind), error }
    } finally {
      clearTimeout(timer)
    }
  }

  function select(list, term = '', language = '', sort = 'updated', saved = null) {
    const q = term.trim().toLowerCase()
    const results = list.filter(repo => {
      if (saved && !saved.has(repo.name)) return false
      if (language && language !== (repo.language || '-')) return false
      if (!q) return true
      return [repo.name, repo.description, repo.language, ...repo.topics].join(' ').toLowerCase().includes(q)
    })
    const alphabetical = (a,b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true })
    return results.sort((a,b) => {
      if (sort === 'name') return alphabetical(a,b)
      if (sort === 'stars' && a.stargazers_count !== b.stargazers_count) return b.stargazers_count - a.stargazers_count
      return b.updated_at.localeCompare(a.updated_at) || alphabetical(a,b)
    })
  }

  function languages(list) {
    const totals = new Map()
    for (const repo of list) {
      if (repo.language) totals.set(repo.language, (totals.get(repo.language) || 0) + 1)
    }
    return [...totals.entries()].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }

  globalThis.Hub = Object.freeze({ login, url, profile, repositories, load, cached, select, languages })
})()
