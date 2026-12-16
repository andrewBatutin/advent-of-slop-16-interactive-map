import * as T from 'three'
import type { Engine } from './engine'
import { glows, Workshop, seeded, v, polar, tau, PI, brass } from './craft'
import { spire } from './islands'
import skyUrl from './firmament.webp'

const stars = new T.Texture()
export const skyReady = new T.TextureLoader().loadAsync(skyUrl).then((map) => {
  stars.copy(map)
  stars.colorSpace = T.SRGBColorSpace
  stars.needsUpdate = true
})
export function setSky(scene: T.Scene) {
  scene.background = new T.Color(0x0a0f22)
  const sky = new T.Mesh(
    new T.SphereGeometry(230, 72, 48),
    new T.MeshBasicMaterial({
      map: stars,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  )
  sky.renderOrder = -10
  scene.add(sky)
  const fill = new T.HemisphereLight(0xe2dcff, 0x684779, 1.27)
  const key = new T.DirectionalLight(0xffdda5, 2.26)
  key.position.set(-4, 7, 5)
  const edge = new T.DirectionalLight(0x92bbff, 2.55)
  edge.position.set(3, 2, -6)
  const rim = new T.DirectionalLight(0xff794c, 0.81)
  rim.position.set(-6, -1.5, -3)
  scene.add(fill, key, edge, rim)
  return sky
}

export function horizon() {
  const group = new T.Group()
  const b = new Workshop()
  const rand = seeded(45632)
  // The ruins stand far below the astrolabe.
  for (let i = 0; i < 39; i++) {
    const a = tau * rand()
    const r = 22 + rand() * 19
    const p = polar(a, r, -28)
    const h = 13 + rand() * 7.5
    const stone = 0x222136
    const glow = rand() > 0.6
    const size = rand() + 0.99
    spire(b, p, h, size, stone, glow)
    for (let j = 0; j < 5; j++) {
      const q = p.clone().add(polar((j * tau) / 5, size * 0.968, 0))
      spire(b, q, h * (0.57 + rand() * 0.29), 0.38 + rand() * 0.44, stone)
    }
    if (glow) b.glow(p.clone().add(v(0, 0.46 * h, size)), 0xda6541, 6, 0.4)
  }
  b.finish(group)
  // Distant spires dissolve below the haze.
  group.traverse((part) => {
    if (!(part instanceof T.Mesh)) return
    part.material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying float shade;
        varying float visibility;
        void main(){
          shade = .5+.5*dot(normal,normalize(vec3(.4,0.,-.7)));
          visibility=smoothstep(-23.,-8.,position.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying float visibility;
        varying float shade;
        void main(){
          gl_FragColor=vec4(vec3(.05,.055,.105)+shade*vec3(.04,.048,.07),.46*visibility);
        }
      `,
    })
    part.renderOrder = -5
  })
  return group
}

export function dust() {
  const xyz = [],
    rgb = [],
    sizes = []
  const rand = seeded(47994)
  for (let i = 0; i < 1400; i++) {
    const p = polar(rand() * tau, Math.sqrt(rand()) * 33, rand() * 17 - 8)
    const warm = rand() > 0.23
    xyz.push(...p.toArray())
    rgb.push(...(warm ? [1, 0.65, 0.3] : [0.54, 0.72, 1]))
    sizes.push(0.027 + 0.17 * rand() ** 2)
  }
  return glows(xyz, rgb, sizes)
}

export function pathways(engine: Engine) {
  const { segments, paths, lights } = engine
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(paths, 3))
  const indices: number[] = []
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < segments; j++) {
      const k = i * (segments + 1) + j
      indices.push(k, k + 1)
    }
  }
  g.setIndex(indices)
  g.addGroup(0, segments * 2 * 8, 0)
  g.addGroup(segments * 2 * 8, segments * 2 * 8, 1)
  g.addGroup(segments * 2 * 16, segments * 2 * 16, 2)
  const material = (color: number, opacity: number) =>
    new T.LineBasicMaterial({
      color,
      opacity,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  const threads = new T.LineSegments(g, [
    material(0xffb241, 0.89),
    material(0xffce75, 0.84),
    material(0xf79753, 0.36),
  ])
  threads.frustumCulled = false
  const sizes = [],
    rgb = []
  for (let i = 0; i < 128; i++) {
    sizes.push(i < 64 ? 0.28 : 0.16)
    rgb.push(1.7, 1.36, 0.68)
  }
  const particles = glows(lights, rgb, sizes)
  particles.frustumCulled = false
  const group = new T.Group()
  group.add(threads, particles)
  return { group, threads, particles }
}

export function astrolabe() {
  const b = new Workshop()
  const g = new T.Group()
  // Celestial instrument below the islands, with graduated gold scales.
  for (const r of [4, 4.16, 7.74, 12.96, 13.44, 13.6]) b.halo(v(0, -3.6), r, 0.018, brass)
  for (let i = 0; i < 240; i++) {
    const a = (tau * i) / 240
    const major = i % 10 === 0
    b.box(
      polar(a, 13.23, -3.6),
      v(major ? 0.048 : 0.017, 0.02, major ? 0.397 : i % 5 === 0 ? 0.27 : 0.134),
      major ? 0xffc760 : 0xa9794b,
      'lit',
      new T.Euler(0, a),
    )
    if (i % 30 === 0) {
      b.jewel(polar(a, 12.55, -3.6), v(0.167, 0.073, 0.667), brass, 'gilded', new T.Euler(0, a))
      b.jewel(polar(a, 12.55, -3.527), v(0.077, 0.054, 0.29), 0xffb136, 'lit', new T.Euler(0, a))
    }
    if (i % 2 === 0)
      b.box(polar(a, 4.31, -3.6), v(0.027, 0.023, i % 10 === 0 ? 0.49 : 0.16), brass, 'gilded', new T.Euler(0, a))
  }
  b.finish(g)
  return g
}
