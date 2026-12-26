(() => {
  const catalogs = new Map()
  const fallback = 'en'
  const storageKey = 'jh.locale'
  let locale = fallback
  let formats

  function register(code, messages) {
    catalogs.set(code, Object.freeze(messages))
  }

  function setLocale(code) {
    locale = catalogs.has(code) ? code : fallback
    formats = {
      number: new Intl.NumberFormat(locale),
      plural: new Intl.PluralRules(locale),
      date: new Intl.DateTimeFormat(locale, {year:'numeric', month:'short', day:'numeric'}),
      clock: new Intl.DateTimeFormat(locale, {hour:'2-digit', minute:'2-digit'}),
      relative: new Intl.RelativeTimeFormat(locale, {numeric:'always'}),
      compact: new Intl.RelativeTimeFormat(locale, {numeric:'always', style:'narrow'})
    }
  }

  function t(key, values = {}) {
    const entry = catalogs.get(locale)?.[key] ?? catalogs.get(fallback)?.[key]
    if (entry == null) throw new Error('Missing translation ' + key)
    const text = typeof entry === 'string' ? entry : entry[formats.plural.select(values.count)] ?? entry.other
    return text.replace(/\{(\w+)\}/g, (_, name) => {
      if (!Object.hasOwn(values, name)) throw new Error('Missing value ' + name + ' for ' + key)
      return typeof values[name] === 'number' ? number(values[name]) : values[name]
    })
  }

  const number = value => formats.number.format(value)
  const clock = value => formats.clock.format(new Date(value))
  const day = value => formats.date.format(new Date(value))

  function ago(value, compact = false, now = Date.now()) {
    const minutes = (now - Date.parse(value)) / 60000
    if (!Number.isFinite(minutes)) return ''
    if (minutes < 1) return t('time.now')
    const relative = compact ? formats.compact : formats.relative
    if (minutes < 60) return relative.format(-Math.floor(minutes), 'minute')
    if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), 'hour')
    const days = Math.floor(minutes / 1440)
    if (days < 30) return relative.format(-days, 'day')
    if (days < 365) return relative.format(-Math.max(1, Math.floor(days / 30.44)), 'month')
    return relative.format(-Math.floor(days / 365), 'year')
  }

  function translate(root) {
    for (const element of root.querySelectorAll('[data-i18n]')) {
      element.textContent = t(element.dataset.i18n)
    }
    for (const attribute of ['aria-label', 'title', 'placeholder', 'content']) {
      const key = 'data-i18n-' + attribute
      for (const element of root.querySelectorAll('[' + key + ']')) {
        element.setAttribute(attribute, t(element.getAttribute(key)))
      }
    }
    for (const element of root.querySelectorAll('[data-i18n-keys]')) {
      const tokens = t(element.dataset.i18nKeys).split(/\[([^\]]+)\]/g)
      element.replaceChildren(...tokens.map((part, i) => {
        if (i % 2 === 0) return part
        const key = document.createElement('kbd')
        key.textContent = part
        return key
      }))
    }
  }

  function start() {
    const picker = document.getElementById('locale')
    for (const [code, catalog] of catalogs) {
      const item = new Option(catalog['locale.name'], code)
      item.lang = code
      picker.add(item)
    }
    function apply(code) {
      setLocale(code)
      document.documentElement.lang = locale
      picker.value = locale
      translate(document)
    }
    let saved
    try { saved = localStorage.getItem(storageKey) } catch {}
    apply(saved)
    picker.addEventListener('change', () => {
      apply(picker.value)
      try { localStorage.setItem(storageKey, locale) } catch {}
      document.dispatchEvent(new Event('localechange'))
    })
  }

  globalThis.I18n = Object.freeze({ register, setLocale, start, t, number, clock, day, ago, get locale() { return locale } })
})()
