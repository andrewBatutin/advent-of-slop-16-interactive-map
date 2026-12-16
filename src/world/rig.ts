import * as T from 'three'
import { v, Workshop, PI, sin, cos } from './craft'
import { Actor, Move } from '../duel-types'

export class Joint extends T.Object3D {
  art = new Workshop(true)
}

// A miniature is a set of rigid pieces. Each vertex is painted and bound
// to exactly one joint, so a single draw and a short matrix palette suffice.
// The highlight and cool rim keep the silhouettes clear at map scale.
const vertexShader = `
  attribute float joint;
  attribute float surface;
  attribute vec3 pigment;
  uniform mat4 bones[18];
  varying vec3 tint, N, V;
  varying float finish;
  void main(){
    mat4 bone=bones[int(joint)];
    vec4 pos=modelViewMatrix*bone*vec4(position,1.);
    gl_Position=projectionMatrix*pos;
    V=-pos.xyz;
    N=normalMatrix*mat3(bone)*normal;
    tint=pigment;
    finish=surface;
  }
`
const fragmentShader = `
  uniform vec3 spirit;
  uniform float flash, gathering;
  varying vec3 tint, N, V;
  varying float finish;
  void main(){
    vec3 n=normalize(N);
    vec3 eye=normalize(V);
    vec3 key=normalize(vec3(-.46,.82,.54));
    vec3 back=normalize(vec3(.6,.45,-.7));
    float sheen=clamp(finish,0.,1.);
    float edge=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),2.);
    float spec=pow(max(0.,dot(n,normalize(key+eye))),mix(9.,34.,sheen));
    float rim=pow(max(0.,dot(n,normalize(back+eye))),9.);
    vec3 diffuse=vec3(.37,.36,.5)+vec3(1.25,1.12,.97)*max(0.,dot(n,key))
      +vec3(.48,.71,1.)*max(0.,dot(n,back));
    vec3 color=tint*diffuse+(.014+.7*sheen)*spec*vec3(1.,.9,.66)
      +(.04+.23*sheen)*rim+spirit*(.1+.56*gathering)*edge;
    if(finish>1.5) color=tint*1.44+vec3(.045);
    gl_FragColor=vec4(mix(color,vec3(1.,.93,.8),flash),1.);
    #include <colorspace_fragment>
  }
`

export interface Pose {
  time: number
  stride: number
  breathe: number
  wind: number
  reach: number
  cast: number
  guard: number
  leap: number
  hurt: number
  win: number
  fall: number
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export function ramp(start: number, end: number, t: number) {
  const x = clamp01((t - start) / (end - start))
  return x * x * (3 - 2 * x)
}
function pulse(t: number, start: number, peak: number, stop: number) {
  return ramp(start, peak, t) * (1 - ramp(peak, stop, t))
}

export class Rig {
  readonly root = new T.Group()
  readonly skeleton = new T.Group()
  private joints: Joint[] = []
  private flash = { value: 0 }
  private light = { value: 0 }
  private motion: Pose = {
    time: 0,
    stride: 0,
    breathe: 0,
    wind: 0,
    reach: 0,
    cast: 0,
    guard: 0,
    leap: 0,
    hurt: 0,
    win: 0,
    fall: 0,
  }
  animate: (p: Pose) => void = () => {}
  constructor(readonly id: number) {}

  joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const j = new Joint()
    this.joints.push(j)
    parent.add(j)
    j.position.set(x, y, z)
    return j
  }

  finish(color: number) {
    if (this.joints.length > 18) throw Error('Miniature exceeds shader palette')
    const vertices: number[] = [],
      normals: number[] = [],
      colors: number[] = [],
      indices: number[] = [],
      joint: number[] = [],
      surface: number[] = []
    this.joints.forEach((part, index) => {
      for (const [finish, data] of part.art.parts()) {
        const offset = vertices.length / 3
        for (const p of data.positions) vertices.push(p)
        for (const n of data.normals) normals.push(n)
        for (const c of data.colors) colors.push(c)
        for (const i of data.indices) indices.push(i + offset)
        const style = finish === 'lit' ? 2 : finish === 'gilded' ? 1 : 0
        for (let i = 0; i < data.positions.length; i += 3) {
          joint.push(index)
          surface.push(style)
        }
      }
      part.art = new Workshop(true)
    })
    const geometry = new T.BufferGeometry()
    geometry.setIndex(indices)
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geometry.setAttribute('pigment', new T.Float32BufferAttribute(colors, 3))
    geometry.setAttribute('joint', new T.Float32BufferAttribute(joint, 1))
    geometry.setAttribute('surface', new T.Float32BufferAttribute(surface, 1))
    geometry.boundingSphere = new T.Sphere(v(0, 0.62), 1.85)
    const bones = this.joints.map((j) => j.matrixWorld)
    while (bones.length < 18) bones.push(new T.Matrix4())
    const material = new T.ShaderMaterial({
      uniforms: {
        bones: { value: bones },
        spirit: { value: new T.Color(color) },
        flash: this.flash,
        gathering: this.light,
      },
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
    })
    const figure = new T.Mesh(geometry, material)
    // Vertices are in joint space on the CPU. Pick a generous body volume
    // instead of testing every triangle against the unposed mesh.
    const body = new T.Sphere(v(), 0.57)
    figure.raycast = (ray, hits) => {
      body.center.set(0, 0.58, 0).applyMatrix4(figure.matrixWorld)
      body.radius = 0.59 * figure.matrixWorld.getMaxScaleOnAxis()
      const point = ray.ray.intersectSphere(body, v())
      if (point && figure.visible) hits.push({ object: figure, point, distance: point.distanceTo(ray.ray.origin) })
    }
    this.root.add(figure)
  }

  update(row: Float32Array, rival: Float32Array, seconds: number) {
    const x = row[Actor.X]!,
      z = row[Actor.Z]!,
      move = row[Actor.Move]!,
      t = row[Actor.Phase]!
    const p = this.motion
    const phase = seconds + this.id * 1.341
    p.time = phase
    p.stride =
      sin(phase * 19) *
      ramp(0, 0.19, t) *
      (1 - ramp(0.81, 1, t)) *
      (move === Move.Approach ? 1 : move === Move.Withdraw ? -1 : 0)
    p.breathe = sin(phase * 4.2)
    p.wind = move === Move.Sweep ? pulse(t, 0, 0.31, 0.48) : 0
    p.reach = move === Move.Sweep ? pulse(t, 0.32, 0.51, 0.96) : 0
    p.cast = move === Move.Invoke ? pulse(t, 0, 0.46, 0.94) : 0
    p.guard = move === Move.Ward ? pulse(t, 0, 0.18, 1) : 0
    p.leap = move === Move.Evade ? sin(PI * t) : 0
    p.hurt = move === Move.Recoil ? sin(PI * (0.16 + 0.84 * t)) : 0
    p.win = move === Move.Victory ? pulse(t, 0, 0.29, 1) : 0
    p.fall = move === Move.Dissolve ? ramp(0, 0.42, t) : 0
    const scale = move === Move.Dissolve ? 1 - ramp(0.13, 0.56, t) : move === Move.Return ? ramp(0, 0.57, t) : 1
    const side = this.id % 2 === 0 ? 1 : -1
    this.root.visible = scale > 0.005
    this.root.scale.set(Math.max(0.005, scale) * side, Math.max(0.005, scale), Math.max(0.005, scale))
    const spring = this.id === 2 || this.id === 6 || this.id === 12 || this.id === 11
    const bound = spring && move === Move.Sweep ? 0.178 * pulse(t, 0.21, 0.412, 0.638) : 0
    this.root.position.set(x, bound + 0.29 * p.leap + 0.044 * Math.abs(p.stride) + 0.19 * p.fall, z)
    const angle = this.id % 2 && this.id !== 5 ? 0.46 : 0.197
    this.root.rotation.y = -side * (angle + 0.417 * Math.atan2(rival[Actor.Z]! - z, Math.abs(rival[Actor.X]! - x)))
    this.skeleton.rotation.z = 0.25 * p.leap + 0.4 * p.hurt - 0.14 * p.reach + p.fall * 0.98
    this.flash.value = move === Move.Recoil ? 0.76 * (1 - ramp(0, 0.58, t)) : (1 - scale) * 0.83
    this.light.value = p.cast + p.guard + 0.55 * p.win
    this.animate(p)
    this.skeleton.updateMatrixWorld()
  }
}

export const voidInk = 0x100f20,
  silver = 0xd6e0fb
export const tilt = (angle: number) => new T.Euler(0, 0, angle)
export function fang(b: Workshop, from: T.Vector3, to: T.Vector3, width: number, color: number, tip = 0.001) {
  b.rod(from, to, width, color, 'gilded', tip, 6)
}
export function leaf(
  b: Workshop,
  from: T.Vector3,
  to: T.Vector3,
  width: number,
  color: number,
  glow = false,
  depth = width * 0.44,
) {
  const span = to.clone().sub(from)
  const center = from.clone().lerp(to, 0.5)
  const q = new T.Quaternion().setFromUnitVectors(v(0, 1), span.normalize())
  b.add(
    new T.OctahedronGeometry(1),
    color,
    glow ? 'lit' : 'gilded',
    center,
    v(width, from.distanceTo(to) * 0.5, depth),
    q,
  )
}
export function crest(b: Workshop, at: T.Vector3, r: number, metal: number, gem: number, n = 7) {
  b.ring(at, r, 0.012, metal)
  for (let i = 0; i < n; i++) {
    const a = (i * PI * 2) / n
    const pos = (d: number) => at.clone().add(v(d * cos(a), d * sin(a)))
    fang(b, pos(r), pos(r * (i % 2 ? 1.32 : 1.57)), 0.017, metal)
  }
  b.jewel(at, v(r * 0.51, r * 0.78, r * 0.43), gem, 'lit')
}
