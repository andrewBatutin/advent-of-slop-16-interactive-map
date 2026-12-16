import * as T from 'three'
import { Workshop, brass, gold, light, iron, seeded, polar, v, PI, cos, sin, tau } from './craft'
import bone from './bone.bin?url'

export async function loadBone() {
  const request = await fetch(bone)
  if (!request.ok) throw new Error('The bone sculpture could not be loaded')
  const bytes = await request.arrayBuffer()
  const header = new Uint32Array(bytes, 0, 2)
  const size = header[0]!
  const data = new Int16Array(bytes, 8, size * 4)
  const pos = new Float32Array(size * 3)
  const color = new Float32Array(size * 3)
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < 3; j++) {
      pos[i * 3 + j] = data[i * 4 + j]! / 20000
      color[i * 3 + j] = data[i * 4 + 3]! / 20000
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes, 8 + size * 8, header[1]! * 3), 1))
  geometry.setAttribute('position', new T.BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.BufferAttribute(color, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function death(group: T.Group, geometry: T.BufferGeometry) {
  const skull = new T.Group()
  group.add(skull)
  const b = new Workshop()
  const m = new T.Mesh(
    geometry,
    new T.MeshPhongMaterial({
      vertexColors: true,
      color: 0xffdfa7,
      side: T.DoubleSide,
      specular: 0x604638,
      shininess: 17,
    }),
  )
  skull.add(m)
  for (const s of [-1, 1]) {
    const p = v(0.355 * s, 0, 0.565)
    b.orb(p, v(0.181, 0.159, 0.127), 0x130810, 'lit')
    b.orb(p.clone().add(v(0, 0, 0.135)), v(0.039, 0.051, 0.034), 0xff9027, 'lit')
    b.glow(p.clone().add(v(0, 0, 0.189)), 0xff2100, 0.805, 1.3)
  }
  b.glow(v(0, 0, -0.967), 0xff4811, 4.3, 1.27)
  b.finish(skull)
  skull.rotation.x = -0.45
  return (t: number) => {
    skull.rotation.y = 0.136 * sin(0.55 * t)
    skull.position.y = 1.55 + 0.056 * sin(1.31 * t)
    skull.scale.setScalar(0.874)
  }
}

export function desert(group: T.Group) {
  const b = new Workshop()
  const sand = 0xdf9547
  const random = seeded(819)
  b.pillar(v(0, 0.19), 1.42, 1.375, 0.12, sand)
  for (let i = 0; i < 66; i++) {
    const a = random() * tau
    const r = random() * 1.32
    const p = polar(a, r, 0.236)
    b.stone(
      p,
      v(0.29 + random() * 0.3, 0.041 + random() * 0.124, 0.183),
      new T.Color(sand).multiplyScalar(0.63 + random() * 0.65),
    )
  }
  function pyramid(x: number, z: number, r: number) {
    const h = r * 1.52

    for (let l = 0; l < 14; l++) {
      const t = l / 14
      const rx = r * (1 - t)
      const step = new T.CylinderGeometry(rx - r / 14, rx + 0.027 * r, h / 14, 4)
      b.add(
        step,
        l >= 11 ? gold : new T.Color(sand).multiplyScalar(0.48 + random() * 0.53),
        l >= 11 ? 'gilded' : 'matte',
        v(x, 0.28 + (t + 1 / 28) * h, z),
        v(1, 1, 1),
        new T.Euler(0, PI / 4),
      )
      // Individual horizontal courses with staggered joints.
      for (let j = 0; j < 4; j++) {
        const a = (j * tau) / 4
        const pos = v(x, 0.28 + (t + 1 / 28) * h, z).add(polar(a, (rx - 0.018 * r) * 0.707, 0))
        for (let k = -4; k < 5; k++) {
          const dx = (k + (l % 2) * 0.5) * r * 0.159
          if (Math.abs(dx) > rx * 0.66) continue
          const at = pos.clone().add(polar(a + PI / 2, dx, 0))
          b.box(at, v(0.005, h / 14, 0.005), 0x6e3a19, 'matte', new T.Euler(-0.43, a, 0, 'YXZ'))
        }
      }
    }
    for (let j = 0; j < 4; j++) {
      const end = v(x, 0.28 + h, z)
      const point = polar((PI * j) / 2 + PI / 4, r * 1.045, 0.28).add(v(x, 0, z))
      b.rod(point, end, 0.012, light, 'lit')
    }
  }
  pyramid(-0.21, -0.156, 1.16)
  pyramid(0.707, 0.548, 0.64)
  pyramid(-0.685, 0.79, 0.46)
  for (const s of [-1, 1]) {
    b.pillar(v(1.262 * s, 0.84, -0.198), 0.167, 0.1, 1.394, 0x784026, 'matte', 4)
    b.pillar(v(1.262 * s, 1.643, -0.198), 0.103, 0, 0.212, gold, 'gilded', 4)
  }
  const disk = v(0.17, 2.118, -0.782)
  b.orb(disk, v(0.642, 0.642, 0.165), 0xff5d1b, 'lit')
  b.ring(disk, 0.682, 0.022, light, 'lit')
  b.ring(disk, 0.769, 0.012, brass)
  b.glow(disk.clone().add(v(0, 0, 0.359)), 0xff9639, 3.954, 0.74)
  for (let i = 0; i < 42; i++) {
    const a = (i * tau) / 42
    const outer = i % 2 === 0 ? 1.013 : 0.897
    b.rod(
      disk.clone().add(v(0.787 * cos(a), 0.787 * sin(a))),
      disk.clone().add(v(outer * cos(a), outer * sin(a))),
      0.012,
      light,
      'lit',
      0.004,
    )
  }
  b.finish(group)
}

export function tree(group: T.Group) {
  const b = new Workshop()
  const random = seeded(2027)
  const bark = 0x7a4529
  const scarlet = [0x7b1320, 0xaa191c, 0xfb3515, 0xe04a14, 0xbf1c18, 0xff7621]
  const litter = [0xff8937, 0x913221, 0xff410b, 0xb73b16]
  // Thick roots grip the rock. Split each branch asymmetrically and
  // vary the alternation around the trunk to get a windswept crown.
  for (let j = 0; j < 11; j++) {
    const a = (tau * j) / 11
    const root = polar(a, 0.492, 0.264)
    b.rod(v(0, 0.69, 0), root, 0.141, bark, 'matte', 0.079)
    b.rod(root, polar(a + 0.22, 0.82 + random() * 0.53, 0.2), 0.077, bark, 'matte', 0.012)
  }
  function sprig(start: T.Vector3, dir: T.Vector3, width: number, depth: number) {
    const end = start.clone().add(dir)
    b.rod(start, end, width, bark, 'matte', width * 0.699)
    if (depth > 0) {
      b.stone(end, v(width * 0.819, width * 0.794, width * 0.812), bark)
      for (const sign of [-1, 1]) {
        const next = dir
          .clone()
          .applyAxisAngle(v(0, 1, 0), sign * (0.24 + random() * 0.76))
          .multiplyScalar(0.751)
        next.y += random() * 0.202 - 0.086
        sprig(end, next, width * 0.68, depth - 1)
      }
      return
    }
    const base = scarlet[Math.floor(random() * 4)]!
    b.stone(end, v(0.263, 0.128, 0.206), base, new T.Euler(random() * 0.472, random()))
    for (let i = 0; i < 14; i++) {
      const q = end.clone().add(polar(random() * tau, random() * 0.325, random() * 0.301 - 0.145))
      const color = scarlet[Math.floor(random() * scarlet.length)]!
      b.jewel(
        q,
        v(0.061, 0.112, 0.024),
        color,
        i % 6 === 0 ? 'lit' : 'matte',
        new T.Euler(random() * 3, random() * 3, random() * 3),
      )
    }
    if (random() < 0.1) b.glow(end, 0xff4411, 0.94, 0.66)
  }
  b.rod(v(0, 0.18), v(0.06, 1.149), 0.249, bark, 'matte', 0.154, 11)
  for (let i = 0; i < 10; i++) {
    const a = i * 2.399
    const dir = polar(a, 0.347 + random() * 0.24, 0.239 + i * 0.049)
    sprig(v(0.06, 0.74 + 0.062 * i, 0), dir, 0.12, 3)
  }
  for (let j = 0; j < 124; j++) {
    const q = polar(random() * tau, 0.5 + random() * 0.86, 0.198)
    b.jewel(q, v(0.061, 0.017, 0.049), litter[j % 4]!, 'matte', new T.Euler(0.1, j))
  }
  b.glow(v(0, 1.02, -0.73), 0xff4314, 4, 1)
  b.finish(group)
  const sparks = new Workshop()
  const leaves = new T.Group()
  group.add(leaves)
  for (let i = 0; i < 40; i++) {
    const center = polar(i * 2.4, 0.9 + random() * 0.65, 0.42 + random() * 1.76)
    sparks.jewel(center, v(0.026, 0.063, 0.019), litter[i % 4]!, 'lit', new T.Euler(i, random() * 3, i))
  }
  sparks.finish(leaves)
  return (t: number) => {
    leaves.rotation.y = 0.182 * t
    leaves.position.y = 0.116 * sin(t * 0.51)
  }
}

export function serpent(group: T.Group) {
  const b = new Workshop()
  const jade = 0x0b583f
  const curve = new T.CatmullRomCurve3([
    v(-1.126, 0.32, 0.543),
    v(-0.247, 0.451, 0.914),
    v(0.987, 0.67, 0.339),
    v(0.479, 0.731, -0.762),
    v(-0.716, 0.771, -0.56),
    v(-0.721, 0.84, 0.495),
    v(0.401, 1.034, 0.59),
    v(0.74, 1.45, -0.04),
    v(0.336, 1.754, -0.345),
    v(-0.487, 1.956, -0.089),
    v(-0.712, 2.426, 0.124),
    v(-0.249, 2.643, 0.413),
    v(0.364, 2.47, 0.505),
  ])
  // Parallel-transport frames keep the scales aligned as the body coils.
  const steps = 100
  const frames = curve.computeFrenetFrames(steps, false)
  const points = curve.getSpacedPoints(steps)
  let lastWidth = 0
  for (let j = 0; j <= steps; j++) {
    const t = j / steps
    const width = 0.031 + 0.152 * Math.min(1, t * 3.4) + 0.072 * sin(t * PI)
    const p = points[j]!
    if (j) b.rod(points[j - 1]!, p, lastWidth, jade, 'gilded', width, 12)
    if (j % 2 === 0) {
      const n = frames.normals[j]!,
        bit = frames.binormals[j]!
      const at = (a: number) =>
        p
          .clone()
          .addScaledVector(n, cos(a) * width)
          .addScaledVector(bit, sin(a) * width)
      for (let k = 0; k < 12; k++) {
        const a = ((k + (j % 4 ? 0.5 : 0)) * PI) / 6
        const point = at(a)
        const size = width * 0.175
        b.jewel(point, v(size, size, size), k % 6 === 0 ? gold : 0x148361, 'gilded')
      }
    }
    lastWidth = width
  }
  const head = points[steps]!
  b.orb(head, v(0.383, 0.236, 0.27), jade, 'gilded', new T.Euler(0, -0.442, -0.19))
  for (const s of [-1, 1]) {
    const eye = head.clone().add(v(0.097, 0.097, 0.211 * s))
    b.orb(eye, v(0.057, 0.067, 0.057), 0xffd939, 'lit')
    b.orb(eye.clone().add(v(0.02, 0, 0.048 * s)), v(0.013, 0.053, 0.015), 0x162413, 'lit')
    b.glow(eye, 0xff9c02, 0.43, 0.42)
    b.rod(
      head.clone().add(v(0.292, -0.087, 0.079)),
      head.clone().add(v(0.61, -0.242, 0.145 + 0.098 * s)),
      0.022,
      0xf94626,
      'lit',
      0.003,
    )
  }
  b.ring(v(0, 1.614, -0.66), 1.179, 0.042, brass)
  b.ring(v(0, 1.614, -0.66), 1.273, 0.014, 0x94ffce, 'lit')
  b.glow(v(0, 1.39, -0.39), 0x28ffc8, 3.14, 0.46)
  b.finish(group)
}

export function egg(group: T.Group) {
  const mount = new Workshop()
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7
    const p1 = polar(a, 0.345, 0.45)
    const p2 = polar(a, 0.71, 1.047)
    const p3 = polar(a, 0.85, 1.416)
    mount.rod(p1, p2, 0.094, brass, 'gilded', 0.061)
    mount.rod(p2, p3, 0.071, gold, 'gilded', 0)
    mount.jewel(p2, v(0.107, 0.161, 0.091), light, 'gilded')
  }
  mount.finish(group)
  const b = new Workshop()
  const relic = new T.Group()
  const radius = (h: number) => 0.798 * Math.sqrt(Math.max(0, 1 - h * h)) * (1 - 0.19 * h)
  const egg = Array.from({ length: 41 }, (_, i) => new T.Vector2(radius(i / 20 - 1), 1.135 * (i / 20 - 1)))
  b.add(new T.LatheGeometry(egg, 40), 0x3881ad, 'gilded')
  const random = seeded(965)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const meridian = egg.map((p) => polar(a + 0.068 * sin(p.y * 8), p.x + 0.012, p.y))
    b.tube(meridian, 0.016, brass)
    for (const side of [-1, 1]) {
      b.tube([polar(a, 0.825, 0), polar(a + 0.24, 0.732, 0.394 * side), polar(a + 0.52, 0.823, 0)], 0.025, gold)
    }
    b.jewel(polar(a, 0.825, 0), v(0.071, 0.128, 0.071), light, 'lit')
  }
  for (const y of [-0.62, 0.62]) b.halo(v(0, y * 1.135), radius(y), 0.03, gold)
  for (let j = 0; j < 8; j++) {
    let a = (j * tau) / 8
    const path: T.Vector3[] = []
    for (let i = 0; i < 8; i++) {
      a += (random() - 0.5) * 0.29
      const t = 1 - i * 0.079
      path.push(polar(a, radius(t) + 0.019, t * 1.135))
    }
    for (let i = 1; i < path.length; i++) b.rod(path[i - 1]!, path[i]!, 0.024, 0xb0faff, 'lit')
  }
  b.glow(v(0, 1.057, 0), 0x6be7ff, 2.65)
  b.glow(v(0, 0.441, -0.736), 0x186bff, 4)
  b.finish(relic)
  group.add(relic)
  return (t: number) => {
    relic.position.y = 1.717 + 0.068 * sin(1.26 * t)
    relic.rotation.y = -t * 0.196
  }
}
