import * as T from 'three'
import { Pilot } from './flight'
import { entries } from '../entries'
import { createEngine, type Engine } from './engine'
import { PI, cos, sin, v, pixels, clock, surfaceReady } from './craft'
import { rock } from './islands'
import { Duels, type BattleActions } from './duels'
import { stageZ, floorY } from './terrace'
import { self, sun, soul, shadow } from './relics'
import { tree, death, desert, serpent, egg, loadBone } from './figures'
import { setSky, horizon, dust, pathways, astrolabe, skyReady } from './heavens'

type Actions = BattleActions & { select: (index: number) => void; fallback: () => void }
type Touch = { x: number; y: number }
const clamp = T.MathUtils.clamp
const full = PI * 2
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const wrap = (n: number) => Math.atan2(sin(n), cos(n))

export async function buildWorld(host: HTMLElement, context: WebGL2RenderingContext, actions: Actions) {
  const canvas = context.canvas as HTMLCanvasElement
  const [engine, bone] = await Promise.all([createEngine(), loadBone(), surfaceReady, skyReady])
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  return new Atlas(host, actions, renderer, engine, bone)
}

export class Atlas {
  private scene = new T.Scene()
  private lens = new T.PerspectiveCamera(22.5, 1, 0.08, 400)
  private islands: T.Group[] = []
  private sculptures: T.Group[] = []
  private labels: HTMLButtonElement[] = []
  private updates: ((t: number) => void)[] = []
  private pointer = new T.Vector2()
  private ray = new T.Raycaster()
  private paths: ReturnType<typeof pathways>
  private width = 0
  private height = 0
  private distance = 56
  private focusBlend = 0
  private pitch = 0
  private yaw = 0
  private zoom = 1
  private pivot = v()
  private pan = v()
  private offsetX = 0
  private offsetY = 0
  private transition = false
  private moving = true
  private frame = 0
  private previous = -1
  private paused = false
  private last = 0
  private active = false
  private selected = -1
  private expanded = false
  private duels: Duels
  private watching = false
  private cutToStage = false
  private fighting = !reduced.matches
  private veil = new T.Fog(0x080b19, 500, 600)
  private pilot: Pilot
  private lifetime = new AbortController()

  constructor(
    private host: HTMLElement,
    private actions: Actions,
    private renderer: T.WebGLRenderer,
    private engine: Engine,
    bone: T.BufferGeometry,
  ) {
    this.pilot = new Pilot(engine, () => this.request(), this.lifetime.signal)
    const { scene, lens } = this
    this.duels = new Duels(engine, actions)
    scene.fog = this.veil
    const sky = setSky(scene)
    const stardust = dust()
    this.paths = pathways(engine)
    this.updates.push((t) => {
      sky.position.copy(lens.position)
      stardust.rotation.y = t * 0.012
      stardust.position.y = 0.22 * sin(t * 0.234)
      engine.kernel.illuminate(t)
      this.paths.particles.geometry.getAttribute('position').needsUpdate = true
    })
    scene.add(horizon(), stardust, this.paths.group, astrolabe())
    const builders: ((g: T.Group) => void | ((t: number) => void))[] = [
      soul,
      desert,
      shadow,
      serpent,
      (group: T.Group) => death(group, bone),
      tree,
      sun,
      egg,
      self,
    ]
    for (const [i, build] of builders.entries()) {
      const island = new T.Group()
      const sculpture = rock(engine, i)
      this.sculptures.push(sculpture)
      island.add(sculpture)
      const update = build(sculpture)
      if (update) this.updates.push(update)
      this.duels.install(i, island)
      island.userData.entry = i
      scene.add(island)
      this.islands.push(island)
      const label = document.createElement('button')
      label.className = 'site-label'
      label.textContent = entries[i]!.name
      label.dataset.landmark = entries[i]!.id
      label.onclick = (e) => {
        if (e.detail === 0) this.actions.select(i)
      }
      this.labels.push(label)
    }
    host.replaceChildren(renderer.domElement, ...this.labels)
    this.setAngle(0)
    this.bindInput()
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.actions.fallback()
      this.lifetime.abort()
      renderer.dispose()
    })
  }

  setAngle(degrees: number) {
    const { kernel, nodes } = this.engine
    kernel.layout(degrees)
    this.islands.forEach((item, i) => {
      item.position.fromArray(nodes, i * 4)
      item.scale.setScalar(i === 8 ? 1.26 : nodes[4 * i + 3]!)
    })
    this.host.classList.toggle('turned', degrees % 360 !== 0)
    this.paths.threads.geometry.getAttribute('position').needsUpdate = true
    this.request()
  }

  visible(show: boolean) {
    this.active = show
    this.host.hidden = !show
    if (show) {
      this.resize()
      this.last = 0
      this.step(-1)
      this.request()
    } else {
      cancelAnimationFrame(this.frame)
      this.frame = 0
    }
  }

  private resize() {
    if (!this.active) return
    this.width = this.host.clientWidth
    this.height = this.host.clientHeight
    const dpr = Math.min(devicePixelRatio, 1.8, Math.sqrt(2550000 / (this.width * this.height)))
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(this.width, this.height)
    pixels.value = this.height * dpr * 0.5
    this.lens.aspect = this.width / this.height
    this.lens.fov = this.pilot.active ? this.flightFov : this.mapFov
    this.lens.updateProjectionMatrix()
    this.request()
  }

  private get flightFov() {
    return this.width < this.height ? 80 : 62
  }
  private get mapFov() {
    return clamp(22.5 / Math.min(1, this.lens.aspect), 22.5, 38)
  }

  startFlight() {
    this.yaw -= wrap(this.yaw)
    this.yaw += 0.611
    this.pitch = 0.146
    this.lens.fov = this.flightFov
    this.lens.clearViewOffset()
    this.offsetX = this.offsetY = 0
    this.pilot.start()
  }
  pause(paused: boolean) {
    this.paused = paused
    this.last = 0
    if (paused) this.pilot.clear()
    else this.request()
  }

  // Frame the scene in the area left by the reading panel. The optical
  // center can move independently of the point the camera orbits.
  private pose(dt: number) {
    const aspect = this.width / this.height
    const portrait = this.width <= 700 && this.height >= this.width
    const focus = this.selected >= 0
    const target = focus ? this.islands[this.selected]! : undefined
    const sidebar = this.expanded && focus
    const padRight = sidebar && !portrait ? Math.min(414, this.width * 0.39) + 34 : 0
    const padBottom = sidebar && portrait ? this.height * 0.474 + 19 : 0
    const scale = target ? (this.selected === 8 ? 1.26 : this.engine.nodes[this.selected * 4 + 3]!) : 1
    const visibleWidth = this.width - padRight
    const visibleHeight = this.height - padBottom
    const field = 2 * Math.tan((this.lens.fov * PI) / 360)
    const framing = Math.max(23.85, 16.6 + 5680 / this.height, 30.9 / aspect)
    this.distance =
      (focus
        ? (this.watching
            ? Math.max(3.26, 4.95 / aspect)
            : Math.max((6.84 * this.height) / visibleHeight, (5.92 * this.height) / visibleWidth)) * scale
        : framing) / field
    this.pivot.copy(target?.position ?? v()).add(this.pan)
    this.pivot.y += focus ? (this.watching ? floorY + 0.715 : 1.12) * scale : 0.445
    if (this.watching) this.pivot.z += stageZ * scale
    const response = this.transition ? 4.9 : 15
    const speed = dt < 0 || reduced.matches ? 1 : 1 - Math.exp(-response * dt)
    const desiredX = padRight / 2
    const offset = aspect < 0.91 ? 0.004 : clamp(0.033 + (aspect - 1.06) * 0.22, 0.03, 0.087)
    const desiredY = this.watching ? -0.043 * this.height : focus ? padBottom / 2 - 10 : offset * this.height
    this.focusBlend += ((focus ? 1 : 0) - this.focusBlend) * speed
    // Fade the other landmarks out of the inspection volume by shrinking
    // them into their anchors. Otherwise a nearer island can occlude the visit.
    this.islands.forEach((island, i) => {
      const amount = i === this.selected || (!focus && i === this.previous) ? 1 : 1 - this.focusBlend
      island.visible = amount > 0.035
      island.scale.setScalar((i === 8 ? 1.26 : this.engine.nodes[4 * i + 3]!) * amount)
    })
    this.paths.group.visible = this.focusBlend < 0.88
    this.offsetX += (desiredX - this.offsetX) * speed
    this.offsetY += (desiredY - this.offsetY) * speed
    this.lens.setViewOffset(this.width, this.height, this.offsetX, this.offsetY, this.width, this.height)
    const { kernel, camera } = this.engine
    // When stepping between duels, establish the new island in a wider
    // shot, then ease in. Crossing the whole map at stage height would
    // send the camera through the intervening sculptures.
    if (this.cutToStage) {
      kernel.orbit(
        this.yaw,
        this.basePitch + 0.108,
        this.distance * 1.32,
        this.pivot.x,
        this.pivot.y,
        this.pivot.z,
        -1,
        response,
      )
      this.cutToStage = false
    }
    this.moving =
      !!kernel.orbit(
        this.yaw,
        this.pitch + this.basePitch,
        this.distance / this.zoom,
        this.pivot.x,
        this.pivot.y,
        this.pivot.z,
        reduced.matches ? -1 : dt,
        response,
      ) ||
      Math.abs(this.offsetX - desiredX) > 0.1 ||
      Math.abs(this.offsetY - desiredY) > 0.1
    if (!this.moving) this.transition = false
    this.host.classList.toggle(
      'tilted',
      !focus &&
        (Math.abs(wrap(this.yaw)) > 0.06 ||
          this.zoom > 1.025 ||
          Math.abs(this.pitch) > 0.03 ||
          this.pan.lengthSq() > 0.02),
    )
    // Sink the backdrop out of the sightline when circling behind the
    // fighters. Keep their names on the same side as their figures.
    const heading = cos(camera[6]!)
    this.host.classList.toggle('reverse', this.watching && heading < 0)
    this.sculptures.forEach((item, i) => {
      const size = this.watching && i === this.selected ? T.MathUtils.smoothstep(heading, -0.81, -0.08) : 1
      item.visible = size > 0.016
      item.scale.setScalar(size)
    })
    this.veil.near = this.watching ? camera[8]! + 0.42 * scale : 500
    this.veil.far = this.watching ? camera[8]! + 2.68 * scale : 600
    this.lens.position.fromArray(camera)
    this.lens.lookAt(camera[3]!, camera[4]!, camera[5]!)
    this.lens.updateMatrixWorld()
  }

  private positionLabels() {
    if (this.selected >= 0) return
    const p = v()
    const w = this.width,
      h = this.height
    const small = w < 620
    const eye = this.lens.position
    const direction = v(),
      delta = v()
    const taken: { x: number; y: number; width: number }[] = []
    // Nearer labels take priority. Reject an anchor when a closer
    // sculpture blocks its sightline, including when flying at eye level.
    const order = this.islands
      .map((island, i) => ({ island, i, range: eye.distanceToSquared(island.position) }))
      .sort((a, b) => a.range - b.range)
    for (const { i, island, range } of order) {
      const label = this.labels[i]!
      p.copy(island.position)
      const pitch = this.pilot.active ? 0.43 : this.engine.camera[7]!
      p.y -= island.scale.y * 0.119
      p.z += island.scale.y * 2.105 * Math.max(0, cos(this.yaw))
      if (pitch < 0) p.y -= island.scale.y * 0.37
      direction.copy(p).sub(eye).normalize()
      p.project(this.lens)
      const width = entries[i]!.name.length * (small ? 6.3 : 8.5) + 16
      // Nudge the outermost names away from neighboring figures.
      const edge = Math.max(0, Math.abs(island.position.x) - 9.25)
      const indent =
        !this.pilot.active && !small && Math.abs(wrap(this.yaw)) < 0.1 ? Math.sign(p.x) * edge * 18 : 0
      const x = clamp((p.x + 1) * w * 0.5 + indent, width / 2 + 10, w - width / 2 - 10)
      const y = (1 - p.y) * h * 0.5 + 1
      const intersects = taken.some((r) => Math.abs(x - r.x) < (width + r.width) / 2 && Math.abs(y - r.y) < 24)
      const occluded = order.some((other) => {
        if (other.range >= range) return false
        const radius = other.island.scale.x
        for (const rise of [0, 1.59]) {
          delta.copy(other.island.position).sub(eye)
          delta.y += rise * radius
          const d = direction.dot(delta)
          if (d > 0 && delta.lengthSq() - d * d < (1.39 * radius) ** 2) return true
        }
        return false
      })
      const controls = this.pilot.active && y > h * 0.72 && (x < 148 || x > w - 121)
      label.hidden = controls || occluded || Math.abs(p.x) > 1.02 || p.z > 1 || y < 40 || y > h - 58 || intersects
      if (label.hidden) continue
      taken.push({ x, y, width })
      label.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translateX(-50%)'
    }
  }

  private get basePitch() {
    return this.watching ? 0.237 : this.selected >= 0 ? 0.307 : this.width / this.height < 0.91 ? 0.851 : 0.595
  }

  setFighting(enabled: boolean) {
    this.fighting = enabled
    this.last = 0
    this.request()
  }

  private request() {
    if (this.active && !this.paused && !this.frame) this.frame = requestAnimationFrame(this.draw)
  }
  private draw = (now: number) => {
    this.frame = 0
    if (!this.active || this.paused) return
    const elapsed = this.last ? now - this.last : 32
    if (elapsed < 30 && !this.moving) {
      this.request()
      return
    }
    this.last = now
    this.step(Math.min(0.1, elapsed * 0.001))
    if (!reduced.matches || this.fighting || this.moving) this.request()
  }
  private step(dt: number) {
    if (this.pilot.active) {
      this.veil.near = 500
      this.veil.far = 600
      this.moving = this.pilot.step(this.yaw, this.pitch, Math.max(dt, 0))
      const camera = this.engine.camera
      this.lens.position.fromArray(camera)
      this.lens.lookAt(camera[3]!, camera[4]!, camera[5]!)
      this.lens.updateMatrixWorld()
    } else this.pose(dt)
    if (!reduced.matches) clock.value += Math.max(0, dt)
    for (const update of this.updates) update(clock.value)
    this.duels.advance(this.fighting ? Math.max(0, dt) : 0, this.lens, this.selected, this.watching)
    this.positionLabels()
    this.renderer.render(this.scene, this.lens)
  }

  focus(index: number, expanded = true, watching = false) {
    this.cutToStage = watching && this.watching && this.selected !== index
    this.watching = watching
    this.transition = true
    this.pilot.active = false
    this.lens.fov = this.mapFov
    this.previous = this.selected
    this.selected = index
    this.expanded = index >= 0 && expanded
    this.host.classList.toggle('inspecting', index >= 0)
    this.pan.set(0, 0, 0)
    this.zoom = 1
    this.yaw -= wrap(this.yaw)
    this.pitch = 0
    if (this.active && !this.paused && (reduced.matches || this.cutToStage)) this.step(reduced.matches ? -1 : 0)
    this.request()
  }
  panel(show: boolean) {
    this.expanded = show
    if (show && this.watching) this.focus(this.selected)
    this.transition = true
    this.request()
  }
  reset() {
    this.transition = true
    this.pan.set(0, 0, 0)
    this.yaw -= wrap(this.yaw)
    this.pitch = 0
    this.zoom = 1
    this.request()
  }
  magnify(factor: number) {
    if (this.pilot.active) return this.pilot.scroll(factor)
    this.transition = false
    this.zoom = clamp(this.zoom * factor, 0.67, this.selected < 0 ? 7 : 2.17)
    this.request()
  }
  private drag(dx: number, dy: number, pan: boolean) {
    this.transition = false
    if (this.pilot.active) {
      this.yaw -= (dx * 3.37) / Math.max(550, this.width)
      this.pitch = clamp(this.pitch + (dy * 2.56) / this.height, -1.5, 1.5)
    } else if (pan) {
      const unit = (2 * Math.tan((this.lens.fov * PI) / 360) * this.distance) / this.zoom / this.height
      const pitch = this.engine.camera[7]!
      this.pan.addScaledVector(v(cos(this.yaw), 0, -sin(this.yaw)), -dx * unit)
      this.pan.addScaledVector(v(-sin(this.yaw) * sin(pitch), cos(pitch), -cos(this.yaw) * sin(pitch)), dy * unit)
      this.pan.clampLength(0, this.selected < 0 ? 13 : 2)
    } else {
      this.yaw -= (dx * full) / Math.max(590, this.width)
      const start = this.basePitch
      this.pitch = clamp(
        this.pitch + (dy * 3.12) / this.height,
        (this.watching ? 0.03 : -0.19) - start,
        1.53 - start,
      )
    }
    this.request()
  }

  private pick(e: PointerEvent): number {
    const label = (e.target as HTMLElement).closest<HTMLButtonElement>('.site-label')
    if (label) return this.labels.indexOf(label)
    this.pointer.set((2 * e.clientX) / this.width - 1, 1 - (2 * e.clientY) / this.height)
    this.ray.setFromCamera(this.pointer, this.lens)
    this.ray.params.Points.threshold = 0
    const hit = this.ray
      .intersectObjects(
        this.islands.filter((item) => item.visible),
        true,
      )
      .find((hit) => hit.object instanceof T.Mesh)
    let target = hit?.object
    let duel = false
    while (target && target.userData.entry === undefined) {
      if (target.userData.duel) duel = true
      target = target.parent ?? undefined
    }
    if (!target) return -1
    return target.userData.entry + (duel ? entries.length : 0)
  }

  private bindInput() {
    const { host } = this
    window.addEventListener('resize', () => this.resize(), { signal: this.lifetime.signal })
    host.onwheel = (e) => {
      if (e.ctrlKey && !e.deltaY) return
      e.preventDefault()
      this.magnify(Math.exp(clamp(-e.deltaY * (e.deltaMode === 1 ? 0.035 : 0.0016), -0.35, 0.35)))
    }
    host.oncontextmenu = (e) => e.preventDefault()
    const fingers = new Map<number, Touch>()
    let moved = false,
      hit = -1,
      pan = false
    host.onpointerdown = (e) => {
      if (!fingers.size) {
        moved = false
        hit = this.watching ? -1 : this.pick(e)
        pan = e.button !== 0 || e.shiftKey
      } else moved = true
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      host.setPointerCapture(e.pointerId)
    }
    host.onpointermove = (e) => {
      const last = fingers.get(e.pointerId)
      if (!last) {
        if (e.pointerType === 'mouse' && !this.watching) {
          const target = this.pick(e)
          this.labels.forEach((button, i) => button.classList.toggle('hover', target % entries.length === i))
          host.classList.toggle('pointed', target >= 0)
        }
        return
      }
      const dx = e.clientX - last.x,
        dy = e.clientY - last.y
      if (!moved && Math.hypot(dx, dy) < 4) return
      moved = true
      if (fingers.size === 2) {
        const other = Array.from(fingers.values()).find((p) => p !== last)!
        const before = Math.hypot(last.x - other.x, last.y - other.y)
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
        if (before && after) this.magnify(after / before)
        this.drag(dx * 0.5, dy * 0.5, true)
      } else this.drag(dx, dy, pan)
      last.x = e.clientX
      last.y = e.clientY
    }
    host.onpointerup = (e) => {
      fingers.delete(e.pointerId)
      if (!moved && hit >= 0 && e.button === 0 && !this.watching) {
        if (hit >= entries.length) this.actions.watch(hit - entries.length)
        else this.actions.select(hit)
      }
    }
    host.onpointercancel = (e) => {
      fingers.delete(e.pointerId)
      moved = true
    }
    window.addEventListener(
      'keydown',
      (e) => {
        if (
          !this.active ||
          !this.host.offsetWidth ||
          document.querySelector('dialog[open]') ||
          e.target instanceof HTMLInputElement ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey
        )
          return
        const step = e.shiftKey ? 32 : 20
        if (e.key === 'ArrowLeft') this.drag(step, 0, e.shiftKey)
        else if (e.key === 'ArrowRight') this.drag(-step, 0, e.shiftKey)
        else if (e.key === 'ArrowUp') this.drag(0, step, e.shiftKey)
        else if (e.key === 'ArrowDown') this.drag(0, -step, e.shiftKey)
        else if (e.key === '+' || e.key === '=') this.magnify(1.21)
        else if (e.key === '-') this.magnify(1 / 1.21)
        else return
        e.preventDefault()
      },
      { signal: this.lifetime.signal },
    )
  }
}
