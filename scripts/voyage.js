(() => {
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
  const capacity = 5
  const route = day => {
    let seed = Number(day.replaceAll('-',''))
    return () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296
  }

  class Voyage {
    constructor(width, height, rng = Math.random) {
      this.rng = rng
      this.w = width
      this.h = height
      this.reset()
    }

    reset(mode = 'classic', date = new Date()) {
      this.daily = mode === 'daily'
      this.mode = this.daily ? 'daily' : 'classic'
      this.date = date.toISOString().slice(0,10)
      this.random = this.daily ? route(this.date) : this.rng
      this.duration = this.daily ? 45 : 60
      this.x = this.w / 2
      this.vx = 0
      this.facing = -1
      this.target = null
      this.score = 0
      this.time = 0
      this.combo = 0
      this.stars = 0
      this.streak = 0
      this.waves = 0
      this.lives = 3
      this.charge = 0
      this.immune = 0
      this.wave = 0
      this.origin = this.x
      this.next = 0.25
      this.drops = []
      this.events = []
      this.state = 'ready'
      this.turn = 0
      this.meteors = 0
      this.previousX = null
    }

    get y() { return Math.round(this.h * 0.867) }
    get remaining() { return Math.ceil(Math.max(0, this.duration - this.time)) }
    get charged() { return this.charge === capacity }
    get multiplier() { return Math.min(3, 1 + Math.floor(Math.max(0, this.combo - 1) / 5)) }
    get radius() { return Math.min(19, Math.max(14, this.w * 0.057)) }
    get speed() { return Math.max(150, this.w * 0.76) }

    resize(width, height) {
      const sx = width / this.w, sy = height / this.h
      for (const item of this.drops) {
        item.x *= sx
        item.y *= sy
        item.vx *= sx
        item.vy *= sy
      }
      this.origin *= sx
      if (this.previousX !== null) this.previousX *= sx
      this.w = width
      this.h = height
      this.x = clamp(this.x * sx, 19, width - 19)
      this.target = null
      this.vx = 0
    }

    start(mode = this.mode, date) {
      this.reset(mode,date)
      this.state = 'playing'
    }

    pause() {
      if (this.state !== 'playing') return
      this.target = null
      this.vx = 0
      this.state = 'paused'
    }

    resume() {
      if (this.state === 'paused') this.state = 'playing'
    }

    signal(type, x = this.x, y = this.y, value = 0) {
      this.events.push({ type, x, y, value })
    }

    pulse() {
      if (this.state !== 'playing' || !this.charged) return false
      this.charge = 0
      this.waves++
      this.wave = 1
      this.origin = this.x
      this.immune = Math.max(1.05, this.immune)
      this.signal('pulse')
      for (const item of this.drops) {
        if (item.type === 'rock') {
          item.type = 'comet'
          this.signal('convert', item.x, item.y)
        }
      }
      return true
    }

    spawn() {
      const progress = this.time / this.duration
      const t = this.daily ? .26 + .74 * progress : progress
      const slot = ++this.turn
      const rock = slot > 4 && (t < .36 ? slot % 4 === 0 : slot % 3 === 0)
      const vy = (this.y + 8) / (2.92 - 1.43 * t + this.random() * .37)
      const vx = this.w * (this.random() - .5) * (.04 + t * .093)
      const inset = this.radius + 3
      let x = slot === 1 ? this.w * .5 : inset + this.random() * (this.w - 2 * inset)
      const previous = this.daily ? this.previousX : this.drops.at(-1)?.x
      if (previous != null && Math.abs(x - previous) < this.w * .17) {
        x = clamp(x + (x < this.w / 2 ? 1 : -1) * this.w * .26, inset, this.w - inset)
      }
      if (slot < 5) x = this.w * [.5,.5,.32,.51,.69][slot]
      this.previousX = x
      const aimed = rock && !this.daily && ++this.meteors % 4 === 1
      const type = rock ? (this.wave > 0 ? 'comet' : 'rock') : 'star'
      this.drops.push({ type, x: aimed ? this.x : x, y: -8, vx: aimed || slot < 5 ? 0 : vx, vy, seed: this.random() * 8 })
      this.next = (.92 - .46 * t + this.random() * .18) * (this.daily ? .87 : 1)
    }

    collect(item) {
      if (item.type === 'rock') {
        if (this.immune <= 0) {
          this.lives--
          this.combo = 0
          this.immune = 1.5
          this.signal('hit')
        }
        return
      }
      this.combo++
      this.stars++
      this.streak = Math.max(this.streak,this.combo)
      const points = (item.type === 'comet' ? 20 : 10) * this.multiplier
      this.score += points
      this.signal(item.type, item.x, this.y - 15, points)
      if (!this.charged && ++this.charge === capacity) this.signal('charged')
    }

    step(dt, direction = 0) {
      if (this.state !== 'playing') return
      this.time = Math.min(this.duration, this.time + dt)
      this.immune = Math.max(0, this.immune - dt)
      this.wave = Math.max(0, this.wave - dt)
      this.next -= dt
      if (this.next <= 0 && this.time < this.duration - 1.56) this.spawn()
      if (direction) this.target = null
      const desired = this.target == null
        ? clamp(direction, -1, 1) * this.speed
        : clamp((this.target - this.x) * 14, -this.speed * 1.35, this.speed * 1.35)
      this.vx += (desired - this.vx) * (1 - Math.exp(-dt * 26))
      this.x = clamp(this.x + this.vx * dt, 19, this.w - 19)
      if (Math.abs(this.vx) > 5) this.facing = Math.sign(this.vx)
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const item = this.drops[i]
        if (item.type === 'comet') {
          item.x += (this.x - item.x) * (1 - Math.exp(-dt * 9))
          item.y += Math.max(120, (this.y - item.y) * 4) * dt
        } else {
          item.x += item.vx * dt
          item.y += item.vy * dt
          if (item.x < 8 || item.x > this.w - 8) {
            item.vx *= -1
            item.x = clamp(item.x, 8, this.w - 8)
          }
        }
        const d = Math.abs(this.x - item.x)
        const dangerous = item.type === 'rock'
        const collision = item.type === 'comet' ||
          (d <= this.radius + (dangerous ? -3 : 4) && item.y >= this.y - (d < 9 ? 19 : 7))
        if (collision && item.y >= this.y - 19) {
          this.collect(item)
          this.drops.splice(i, 1)
          if (this.lives === 0) break
        } else if (item.y >= this.y + 2) {
          if (item.type === 'star') this.combo = 0
          this.signal('splash', item.x, this.y)
          this.drops.splice(i, 1)
        }
      }
      if (this.lives === 0 || this.time >= this.duration) {
        this.state = this.lives === 0 ? 'lost' : 'finished'
        this.signal(this.state)
      }
    }
  }
  globalThis.Voyage = Voyage
})()
