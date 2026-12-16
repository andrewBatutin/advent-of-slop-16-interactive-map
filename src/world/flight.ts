import type { Engine } from './engine'

// Keyboard and touch share a single flight input. A pointer leaving the
// virtual stick must never leave the pilot moving after it is released.
export class Pilot {
  active = false
  private held = new Set<string>()
  private stick = document.querySelector<HTMLElement>('#stick')!
  private knob = this.stick.querySelector<HTMLElement>('span')!
  private x = 0
  private y = 0
  private thrust = 0

  constructor(
    private engine: Engine,
    private wake: () => void,
    signal: AbortSignal,
  ) {
    window.addEventListener(
      'keydown',
      (e) => {
        if (!this.active || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
        if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ'].includes(e.code)) return
        this.held.add(e.code)
        this.wake()
      },
      { signal },
    )
    window.addEventListener('keyup', (e) => this.held.delete(e.code), { signal })
    window.addEventListener('blur', () => this.clear(), { signal })
    const steer = (e: PointerEvent) => {
      const r = this.stick.getBoundingClientRect()
      const x = e.clientX - r.left - r.width * 0.5
      const y = e.clientY - r.top - r.height * 0.5
      const size = Math.max(26, Math.hypot(x, y))
      this.x = x / size
      this.y = -y / size
      this.knob.style.transform = 'translate(' + this.x * 26 + 'px,' + -this.y * 26 + 'px)'
      this.wake()
    }
    this.stick.onpointerdown = (e) => {
      this.stick.setPointerCapture(e.pointerId)
      steer(e)
    }
    this.stick.onpointermove = (e) => {
      if (this.stick.hasPointerCapture(e.pointerId)) steer(e)
    }
    this.stick.onlostpointercapture = () => this.resetStick()
    for (const button of document.querySelectorAll<HTMLElement>('[data-lift]')) {
      const key = button.dataset.lift!
      button.onpointerdown = (e) => {
        button.setPointerCapture(e.pointerId)
        this.held.add(key)
        this.wake()
      }
      button.onlostpointercapture = () => this.held.delete(key)
    }
  }

  start() {
    this.clear()
    this.active = true
    this.engine.kernel.launch()
    this.wake()
  }
  scroll(factor: number) {
    this.thrust = Math.max(-1, Math.min(1, this.thrust + Math.log(factor) * 2))
    this.wake()
  }
  private resetStick() {
    this.x = this.y = 0
    this.knob.style.transform = ''
  }
  clear() {
    this.held.clear()
    this.thrust = 0
    this.resetStick()
  }
  step(yaw: number, pitch: number, dt: number) {
    const key = (code: string) => Number(this.held.has(code))
    const forward = this.y + this.thrust + key('KeyW') - key('KeyS')
    const right = this.x + key('KeyD') - key('KeyA')
    const rise = key('KeyE') - key('KeyQ')
    this.thrust *= Math.exp(-4 * dt)
    return !!this.engine.kernel.fly(yaw, pitch, right, rise, forward, dt)
  }
}
