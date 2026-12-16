import * as T from 'three'
import { Actor, Cue, Move } from '../duel-types'
import { pixels, v, cos, sin, PI, tau, seeded } from './craft'
import { ramp } from './rig'
import { makeSeal } from './seals'

// A single fixed-size sprite buffer per island. Small stars, flying shards,
// casting light and radial impact flares share a procedural sprite shader.
const capacity = 156
const sparks = new T.ShaderMaterial({
  uniforms: { pixels },
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `
    attribute vec3 glow;
    attribute float diameter;
    attribute float star;
    uniform float pixels;
    varying vec3 color;
    varying float shape;
    void main(){
      color=glow;
      shape=star;
      vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(diameter*pixels*projectionMatrix[1][1]/max(.01,-eye.z)*length(modelMatrix[0].xyz),1.,500.);
    }
  `,
  fragmentShader: `
    varying vec3 color;
    varying float shape;
    void main(){
      vec2 p=abs(gl_PointCoord*2.-1.);
      float d=length(p);
      float shine=max(0.,exp(-d*4.)-.0185);
      float rays=pow(max(0.,1.-d),2.)*exp(-15.*min(p.x,p.y));
      float core=1.-smoothstep(.04,.21,d);
      gl_FragColor=vec4(color,(shine+shape*(rays+core))*.9);
    }
  `,
})
export class Sparks {
  private position = new T.BufferAttribute(new Float32Array(capacity * 3), 3)
  private glow = new T.BufferAttribute(new Float32Array(capacity * 3), 3)
  private diameter = new T.BufferAttribute(new Float32Array(capacity), 1)
  private star = new T.BufferAttribute(new Float32Array(capacity), 1)
  private geometry = new T.BufferGeometry()
  private count = 0
  private bursts = Array.from({ length: 9 }, () => ({
    time: -2,
    x: 0,
    z: 0,
    color: new T.Color(),
    cue: Cue.Sweep,
  }))
  private head = 0
  private seeds = Array.from({ length: 51 }, seeded(2891))

  constructor(parent: T.Group) {
    const g = this.geometry
    for (const [label, buffer] of Object.entries({
      position: this.position,
      glow: this.glow,
      diameter: this.diameter,
      star: this.star,
    })) {
      g.setAttribute(label, buffer.setUsage(T.DynamicDrawUsage))
    }
    const points = new T.Points(g, sparks)
    points.frustumCulled = false
    points.renderOrder = 6
    parent.add(points)
  }
  add(x: number, y: number, z: number, diameter: number, c: T.Color, gain: number, star = 1) {
    if (this.count >= capacity) return
    const i = this.count++
    this.position.setXYZ(i, x, y, z)
    this.glow.setXYZ(i, c.r * gain, c.g * gain, c.b * gain)
    this.diameter.setX(i, diameter)
    this.star.setX(i, star)
  }
  burst(time: number, cue: Cue, x: number, z: number, color: T.Color) {
    if (cue === Cue.Sweep) return
    const e = this.bursts[this.head++ % this.bursts.length]!
    e.time = time
    e.x = x
    e.z = z
    e.color.copy(color)
    e.cue = cue
  }
  draw(now: number) {
    for (const burst of this.bursts) {
      const { x, z, cue, color, time } = burst
      const big = cue === Cue.Vanish || cue === Cue.Renewal
      const age = (now - time) / (big ? 1.23 : cue === Cue.Miss ? 0.29 : 0.53)
      if (age < 0 || age >= 1) continue
      const life = 1 - age
      const hit = cue === Cue.Impact || cue === Cue.Deflect
      if (hit || big) this.add(x, 0.618, z + 0.286, (big ? 2.4 : 1.63) * life, color, 1.52 * life, 1)
      const n = big ? 35 : hit ? 20 : 10
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n
        const r = (1 - life * life) * (0.37 + this.seeds[j]! * 0.66)
        const h = 0.63 + sin(a) * r + age * (big ? 1.1 : 0.45) - age * age * (big ? 0 : 0.97)
        if (h < 0.023) continue
        const xx = cue === Cue.Renewal ? cos(a) * 1.45 * age : cos(a) * r
        this.add(
          x + xx,
          h,
          z + sin(53 * j) * r * 0.49 + 0.16,
          (big ? 0.37 : 0.232) * Math.sqrt(life),
          color,
          life * 1.75,
        )
      }
    }
    this.geometry.setDrawRange(0, this.count)
    this.position.needsUpdate = this.glow.needsUpdate = this.diameter.needsUpdate = this.star.needsUpdate = true
    this.count = 0
  }
}

const shadowGeometry = new T.PlaneGeometry(1.09, 0.757).rotateX(-PI / 2)
const shade = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `
    varying vec2 p;
    void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader: `
    varying vec2 p;
    void main(){gl_FragColor=vec4(.009,.005,.032,.92*(1.-smoothstep(.1,1.,length(p))));}
  `,
})

function stroke() {
  const indices = [],
    vertices = [],
    uv = []
  for (let i = 0; i <= 30; i++) {
    const u = i / 30
    const a = u * 2.15 - 0.46
    for (let j = 0; j < 2; j++) {
      const r = 1 - j * 0.26 * sin(PI * u)
      vertices.push(r * cos(a), r * sin(a), 0)
      uv.push(u, j)
    }
    if (i > 0) {
      const k = i * 2
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}
const crescent = stroke()
const dome = new T.SphereGeometry(1, 19, 13)
const stars = [
  new T.OctahedronGeometry(0.16),
  new T.TetrahedronGeometry(0.185),
  new T.TorusGeometry(0.113, 0.043, 5, 11),
  new T.TorusKnotGeometry(0.081, 0.032, 40, 5),
  new T.DodecahedronGeometry(0.134),
  new T.IcosahedronGeometry(0.14),
  new T.SphereGeometry(0.127, 9, 7),
  new T.OctahedronGeometry(0.176),
  new T.TorusGeometry(0.153, 0.028, 5, 18),
]
const common = `
  varying vec2 tex;
  varying vec3 n, eye;
  void main(){
    tex=uv;
    vec4 pos=modelViewMatrix*vec4(position,1.);
    eye=-pos.xyz;
    n=normalMatrix*normal;
    gl_Position=projectionMatrix*pos;
  }
`
function radiant(c: T.Color, shield = false) {
  return new T.ShaderMaterial({
    uniforms: { tone: { value: c }, amount: { value: 1 } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: common,
    fragmentShader: `
      uniform vec3 tone;
      uniform float amount;
      varying vec2 tex;
      varying vec3 n,eye;
      void main(){
        float glow=${shield ? '0.027+.52*pow(1.-abs(dot(normalize(n),normalize(eye))),2.2)' : 'pow(1.-tex.y,1.9)*1.6*sin(tex.x*3.14159)'};
        gl_FragColor=vec4(tone,glow*amount);
      }
    `,
  })
}

export class Aura {
  color: T.Color
  private shadow = new T.Mesh(shadowGeometry, shade)
  private arc: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private guard: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private seal: ReturnType<typeof makeSeal>
  private star: T.Mesh
  private side: number
  private island: number

  constructor(parent: T.Group, id: number, tint: number) {
    this.island = id >> 1
    this.side = id % 2 ? -1 : 1
    this.color = new T.Color(tint).convertLinearToSRGB()
    this.seal = makeSeal(this.island, tint)
    this.arc = new T.Mesh(crescent, radiant(this.color))
    this.guard = new T.Mesh(dome, radiant(this.color, true))
    this.star = new T.Mesh(stars[this.island], new T.MeshBasicMaterial({ color: tint }))
    for (const mesh of [this.shadow, this.arc, this.guard, this.star]) mesh.raycast = () => {}
    parent.add(this.shadow, this.arc, this.guard, this.star, this.seal)
  }
  update(row: Float32Array, particles: Sparks, time: number) {
    const move = row[Actor.Move]!,
      t = row[Actor.Phase]!
    const x = row[Actor.X]!,
      z = row[Actor.Z]!,
      sign = this.side
    const c = this.color
    this.shadow.position.set(x, 0.016, z)
    this.shadow.scale.setScalar(move === Move.Dissolve ? 1 - ramp(0.2, 0.5, t) : move === Move.Evade ? 0.73 : 1)
    this.arc.visible = move === Move.Sweep && t > 0.296 && t < 0.782
    if (this.arc.visible) {
      const arc = ramp(0.301, 0.645, t)
      this.arc.rotation.z = sign * (1.34 - 2.01 * arc)
      this.arc.position.set(x, 0.55, z + 0.313)
      const wide = 0.848 + 0.27 * arc
      this.arc.scale.set(wide * sign, 0.815, 1)
      this.arc.material.uniforms.amount!.value = sin((PI * (t - 0.296)) / 0.486)
    }
    const protectedShell = row[Actor.Blessing]! > 0
    this.guard.visible = move === Move.Ward || protectedShell
    if (this.guard.visible) {
      const alpha = protectedShell ? 0.69 : ramp(0, 0.17, t) * (1 - ramp(0.78, 1, t))
      this.guard.position.set(x, 0.594, z)
      this.guard.scale.set(0.594, 0.764, 0.562).multiplyScalar(0.788 + alpha * 0.24)
      this.guard.material.uniforms.amount!.value = alpha
      for (let j = 0; j < 10; j++) {
        const a = (j * PI) / 5 + time * 2.93
        particles.add(x + sign * 0.502, 0.593 + 0.446 * cos(a), z + 0.394 * sin(a), 0.173, c, 1.32 * alpha)
      }
    }
    const unite = move === Move.Victory || move === Move.Dissolve
    this.seal.visible = unite || move === Move.Invoke
    if (this.seal.visible) {
      const strength = unite
        ? ramp(0.16, 0.53, t) * (1 - ramp(0.86, 1, t))
        : ramp(0, 0.32, t) * (1 - ramp(0.51, 0.86, t))
      this.seal.position.set(unite ? 0 : x, unite ? 0.718 : 0.712, unite ? 0.247 : z - 0.253)
      this.seal.scale.setScalar(strength * (unite ? 0.595 : 0.778))
      this.seal.rotation.z = unite ? sign * PI * (1 - strength) : sign * 0.19 * cos(t * PI)
      this.seal.material.opacity = (unite ? 0.85 : 0.65) * strength
      if (unite) {
        // A thread from each side winds back into the common emblem.
        for (let j = 0; j < 25; j++) {
          const u = ramp(0.08, 0.78, t - j * 0.007)
          const a = u * tau * sign + time
          const r = 0.58 * sin(u * PI)
          particles.add(
            x * (1 - u) + r * sin(a),
            0.642 + r * cos(a),
            z * (1 - u) + 0.258,
            0.231 - 0.006 * j,
            c,
            (1 - u) * (0.92 - j * 0.035),
          )
        }
        particles.add(0, 0.718, 0.29, 1.54, c, 0.46 * strength)
      }
    }
    const age = row[Actor.OrbAge]!
    const gathering = move === Move.Invoke && t < 0.53
    this.star.visible = age >= 0 || gathering
    if (this.star.visible) {
      const charge = gathering ? ramp(0, 0.48, t) : 1
      const ox = gathering ? x + 0.438 * sign : row[Actor.OrbX]!
      const oy = gathering ? 0.737 + 0.51 * sin((PI * t) / 0.53) : 0.688 + 0.153 * sin(age * 6)
      const oz = gathering ? z + 0.12 : row[Actor.OrbZ]!
      this.star.scale.setScalar(charge)
      this.star.position.set(ox, oy, oz)
      this.star.rotation.set(time * 4, time * 2.9, time * 6)
      particles.add(ox, oy, oz + 0.13, 1.49 * charge, c, 1.4)
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12 + time * (3 + this.island * 0.2)
        const r = gathering ? 0.616 - 0.387 * charge : 0.137
        if (gathering) particles.add(ox + r * cos(a), oy + r * sin(a), oz + 0.08, 0.195, c, charge)
        else
          particles.add(ox - sign * j * 0.052, oy + r * sin(a), oz + r * cos(a), 0.207 - j * 0.011, c, 1 - j / 12)
      }
    }
    if (move === Move.Victory || move === Move.Return) {
      const a = sin(t * PI)
      for (let j = 0; j < 15; j++) {
        const phi = (j * tau) / 15 + time * 3
        particles.add(x + 0.51 * cos(phi), 0.064 + 1.482 * ((j / 15 + t) % 1), z + 0.33 * sin(phi), 0.24, c, a)
      }
    }
  }
}
