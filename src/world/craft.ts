import * as T from 'three'
import patinaUrl from './patina.webp'

export const { PI, cos, sin } = Math
export const tau = PI * 2
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const polar = (a: number, r: number, y: number) => v(r * sin(a), y, r * cos(a))
export const brass = 0xc78939,
  gold = 0xf9be54,
  light = 0xffdc87,
  iron = 0x302a3c,
  basalt = 0x45394a
export function seeded(value: number) {
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0
    return value / 4294967296
  }
}

const texture = new T.TextureLoader()
export const surfaceReady = texture.loadAsync(patinaUrl).then((map) => {
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 2
  for (const material of Object.values(materials)) {
    material.map = map
    if (material instanceof T.MeshPhongMaterial) material.bumpMap = map
  }
})
const materials = {
  matte: new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 8,
    specular: 0x151320,
    bumpScale: 0.011,
    side: T.DoubleSide,
  }),
  gilded: new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 36,
    specular: 0xc7a06a,
    bumpScale: 0.0035,
    side: T.DoubleSide,
  }),
  lit: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
}
type Finish = keyof typeof materials
type VertexData = { uv: number[]; positions: number[]; normals: number[]; colors: number[]; indices: number[] }
type Point = T.Vector3
type Tone = number | T.Color
const box = new T.BoxGeometry()
const ball = new T.SphereGeometry(1, 20, 14)
const bead = new T.SphereGeometry(1, 10, 7)
const gem = new T.OctahedronGeometry(1)
const chunk = new T.DodecahedronGeometry(1)
const yAxis = v(0, 1, 0)

export const pixels = { value: 1 }
export const clock = { value: 0 }
// Soft local lights share one point draw per island. Use eye-space depth
// so a flame stays the right size at any zoom level.
const lights = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  uniforms: { pixels, clock },
  vertexShader: `
    attribute vec3 tint;
    attribute float size;
    varying vec3 radiance;
    uniform float pixels, clock;
    void main() {
      vec4 eye = modelViewMatrix * vec4(position,1.);
      float flicker = 1. + .085*sin(5.*clock+29.*position.x) + .04*sin(11.*clock+position.z*79.);
      radiance = tint*flicker;
      gl_Position = projectionMatrix*eye;
      gl_PointSize = min(450.,size*pixels*projectionMatrix[1][1]/max(.01,-eye.z)*length(modelMatrix[0].xyz));
    }
  `,
  fragmentShader: `
    varying vec3 radiance;
    void main() {
      float d = 2.*length(gl_PointCoord-.5);
      float intensity = max(0.,exp(-d*4.)-.0184)+.3*max(0.,1.-d*9.);
      gl_FragColor = vec4(radiance,intensity);
    }
  `,
})

export function glows(xyz: number[] | Float32Array, rgb: number[], sizes: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(xyz instanceof Float32Array ? xyz : new Float32Array(xyz), 3))
  g.setAttribute('tint', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  const mesh = new T.Points(g, lights)
  mesh.renderOrder = 3
  return mesh
}

// Bake each rigid sculpture into indexed meshes, one draw per finish.
// This avoids submitting thousands of separate bricks, leaves and jewels.
export class Workshop {
  constructor(private miniature = false) {}

  // A jointed miniature packs all finishes into one vertex buffer.
  parts() {
    return this.surfaces.entries()
  }

  private surfaces = new Map<Finish, VertexData>()
  private xyz: number[] = []
  private rgb: number[] = []
  private sizes: number[] = []

  add(
    geo: T.BufferGeometry,
    color: Tone,
    style: Finish = 'matte',
    at = v(),
    scale = v(1, 1, 1),
    rotation?: T.Quaternion | T.Euler,
  ) {
    let data = this.surfaces.get(style)
    if (!data) {
      data = { uv: [], positions: [], normals: [], colors: [], indices: [] }
      this.surfaces.set(style, data)
    }
    const q = rotation instanceof T.Euler ? new T.Quaternion().setFromEuler(rotation) : rotation
    const matrix = new T.Matrix4().compose(at, q ?? new T.Quaternion(), scale)
    const normalMatrix = new T.Matrix3().getNormalMatrix(matrix)
    const pos = geo.getAttribute('position'),
      normal = geo.getAttribute('normal'),
      colors = geo.getAttribute('color')
    const start = data.positions.length / 3
    const tint = new T.Color(color)
    const p = v()
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(matrix)
      data.positions.push(p.x, p.y, p.z)
      data.uv.push((p.x + p.z * 0.48) * 0.66, (p.y - p.z * 0.75) * 0.66)
      p.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix)
      data.normals.push(p.x, p.y, p.z)
      if (colors) data.colors.push(tint.r * colors.getX(i), tint.g * colors.getY(i), tint.b * colors.getZ(i))
      else data.colors.push(tint.r, tint.g, tint.b)
    }
    const indices = geo.getIndex()
    const count = indices ? indices.count : pos.count
    for (let i = 0; i < count; i++) data.indices.push(start + (indices ? indices.getX(i) : i))
  }

  glow(at: Point, color: Tone, size: number, brightness = 1) {
    const tone = new T.Color(color).convertLinearToSRGB().multiplyScalar(brightness)
    this.xyz.push(at.x, at.y, at.z)
    this.rgb.push(tone.r, tone.g, tone.b)
    this.sizes.push(size)
  }

  box(at: Point, dimensions: Point, color: Tone, style: Finish = 'matte', rot?: T.Euler) {
    this.add(box, color, style, at, dimensions, rot)
  }

  orb(at: Point, size: Point, color: Tone, style: Finish = 'gilded', rot?: T.Euler) {
    this.add(this.miniature ? bead : ball, color, style, at, size, rot)
  }

  jewel(at: Point, size: Point, color: Tone, style: Finish = 'gilded', rot?: T.Euler) {
    this.add(gem, color, style, at, size, rot)
  }

  stone(at: Point, size: Point, color: Tone, rot?: T.Euler) {
    this.add(chunk, color, 'matte', at, size, rot)
  }

  pillar(
    at: Point,
    bottom: number,
    top: number,
    height: number,
    color: Tone,
    style: Finish = 'matte',
    sides = 24,
  ) {
    this.add(new T.CylinderGeometry(top, bottom, height, sides), color, style, at)
  }

  rod(from: Point, to: Point, radius: number, color: Tone, style: Finish = 'gilded', end = radius, sides = 7) {
    const direction = to.clone().sub(from)
    const mid = direction.clone().multiplyScalar(0.5).add(from)
    const length = direction.length()
    this.add(
      new T.CylinderGeometry(end, radius, length, sides),
      color,
      style,
      mid,
      v(1, 1, 1),
      new T.Quaternion().setFromUnitVectors(yAxis, direction.normalize()),
    )
  }

  tube(points: Point[], r: number, color: Tone, style: Finish = 'gilded', steps = 24, sides = 6) {
    const curve = new T.CatmullRomCurve3(points)
    this.add(new T.TubeGeometry(curve, steps, r, sides), color, style)
  }

  ring(at: Point, r: number, wire: number, color: Tone, style: Finish = 'gilded', rot = new T.Euler()) {
    this.add(
      new T.TorusGeometry(r, wire, this.miniature ? 4 : 6, this.miniature ? 24 : 64),
      color,
      style,
      at,
      v(1, 1, 1),
      rot,
    )
  }

  halo(at: Point, r: number, wire: number, color: Tone, style: Finish = 'gilded') {
    this.ring(at, r, wire, color, style, new T.Euler(PI / 2))
  }

  finish(parent: T.Group) {
    for (const [style, data] of this.surfaces) {
      const geo = new T.BufferGeometry()
      geo.setIndex(data.indices)
      geo.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2))
      geo.setAttribute('position', new T.Float32BufferAttribute(data.positions, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(data.normals, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(data.colors, 3))
      parent.add(new T.Mesh(geo, materials[style]))
    }
    if (this.sizes.length) parent.add(glows(this.xyz, this.rgb, this.sizes))
    this.surfaces.clear()
  }
}
