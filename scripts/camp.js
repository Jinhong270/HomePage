(() => {
  const minutes = [1, 5, 15, 25, 45]
  const duration = size => size * 60000
  const fresh = (size = 25) => ({size, left:duration(size), end:0})

  function restore(value) {
    if (!minutes.includes(value?.size) || !Number.isSafeInteger(value.left) ||
        value.left < 0 || value.left > duration(value.size) ||
        !Number.isSafeInteger(value.end) || value.end < 0) return fresh()
    return value
  }

  function remaining(clock, now) {
    return clock.end ? Math.max(0, Math.min(clock.left, clock.end - now)) : clock.left
  }

  function toggle(clock, now) {
    if (clock.end) return {...clock, left:remaining(clock,now), end:0}
    const left = clock.left || duration(clock.size)
    return {size:clock.size, left, end:now + left}
  }

  function display(ms) {
    const seconds = Math.ceil(ms / 1000)
    return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2,'0')).join(':')
  }

  function route(length, random = Math.random) {
    const path = []
    while (path.length < length) {
      const choices = [0,1,2,3,4,5].filter(n => !path.slice(-2).includes(n))
      path.push(choices[Math.floor(random() * choices.length)])
    }
    return path
  }

  globalThis.Camp = {minutes, duration, fresh, restore, remaining, toggle, display, route}
})()
