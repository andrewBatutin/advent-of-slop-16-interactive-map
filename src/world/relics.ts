import * as T from 'three'
import { Workshop, brass, gold, light, iron, PI, cos, sin, tau, v, polar } from './craft'

function corona(parent: T.Group, count: number, radius: number) {
  const b = new Workshop()
  const rays = new T.Group()
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count
    const ray = (r: number, z = 0) => v(sin(a) * r, cos(a) * r, z)
    const length = i % 2 === 0 ? 0.34 : 0.115
    b.jewel(
      ray(radius + length * 0.61),
      v(0.072, length, 0.042),
      i % 2 ? brass : gold,
      'gilded',
      new T.Euler(0, 0, -a),
    )
    b.rod(ray(radius, 0.03), ray(radius + length * 1.7, 0.03), 0.014, light, 'lit', 0, 4)
    if (i % 4 === 0) b.jewel(ray(radius + length * 1.75), v(0.037, 0.038, 0.037), light, 'lit')
  }
  b.ring(v(), radius, 0.046, brass)
  b.ring(v(), radius - 0.042, 0.013, light, 'lit')
  b.ring(v(), radius + 0.12, 0.014, gold)
  b.finish(rays)
  parent.add(rays)
  return rays
}

export function self(group: T.Group) {
  const b = new Workshop()
  const eye = new T.Group()
  eye.position.y = 1.72
  eye.rotation.x = -0.44
  group.add(eye)
  const rays = corona(eye, 48, 0.986)
  b.orb(v(), v(0.98, 0.98, 0.232), 0xba1f0e)
  b.ring(v(0, 0, 0.085), 0.9, 0.036, brass)
  b.ring(v(0, 0, 0.085), 0.85, 0.009, light, 'lit')
  for (let i = 0; i < 84; i++) {
    const a = (i * tau) / 84
    const line = (r: number, z: number) => v(r * cos(a), r * sin(a), z)
    b.rod(
      line(0.84, 0.124),
      line(0.4, 0.218),
      0.007,
      i % 3 === 0 ? light : brass,
      i % 3 === 0 ? 'lit' : 'gilded',
      0.002,
      4,
    )
  }

  // Rounded almond-shaped cornea, bordered by a pair of raised eyelids.
  const slices = 48
  const pos: number[] = [],
    indices: number[] = []
  function surface(u: number, t: number) {
    return v(u * 0.885, t * 0.415 * (1 - u * u), 0.214 + 0.225 * (1 - u * u) * (1 - t * t))
  }
  for (let i = 0; i <= slices; i++) {
    for (let j = 0; j <= 16; j++) {
      pos.push(...surface((i / slices) * 2 - 1, j / 8 - 1).toArray())
      const k = i * 17 + j
      if (i && j) indices.push(k - 18, k - 1, k, k - 18, k, k - 17)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  b.add(geo, 0xffebbd, 'lit')
  for (const side of [-1, 1]) {
    for (const offset of [0, 0.101]) {
      const path = Array.from({ length: 21 }, (_, i) => surface(i / 10 - 1, side * (1 + offset * 3)))
      b.tube(path, offset ? 0.024 : 0.049, offset ? gold : 0x1d1418, offset ? 'gilded' : 'matte')
    }
  }
  b.orb(v(0, 0, 0.398), v(0.384, 0.384, 0.128), 0x12222a)
  b.ring(v(0, 0, 0.45), 0.336, 0.016, gold)
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72
    b.rod(
      v(0.321 * cos(a), 0.321 * sin(a), 0.464),
      v(0.135 * cos(a), 0.135 * sin(a), 0.534),
      0.012,
      [0x198689, 0xf3b14b, 0x6acfc0][i % 3]!,
      'lit',
      0.004,
      4,
    )
  }
  b.orb(v(0, 0, 0.506), v(0.18, 0.18, 0.076), 0x03040a, 'lit')
  b.orb(v(0.087, 0.09, 0.57), v(0.041, 0.041, 0.022), 0xfffee9, 'lit')
  b.glow(v(0.094, 0.1, 0.594), 0xffcf70, 0.32, 0.61)
  b.glow(v(0, 0, -0.35), 0xff6213, 6, 1.15)
  b.finish(eye)

  const armillary: T.Group[] = []
  for (let i = 0; i < 3; i++) {
    const hoop = new T.Group()
    const r = 1.57 + i * 0.118
    const frame = new Workshop()
    frame.ring(v(), r, 0.025, brass)
    frame.ring(v(), r - 0.046, 0.007, light, 'lit')
    for (let j = 0; j < 64; j++) {
      const a = (tau * j) / 64
      const mark = (d: number) => v(d * cos(a), d * sin(a), 0)
      frame.rod(mark(r), mark(r + (j % 4 === 0 ? 0.09 : 0.032)), 0.012, gold, 'gilded', 0.007, 4)
      if (j % 16 === 0) {
        frame.jewel(mark(r), v(0.077, 0.077, 0.077), 0xffc361, 'lit')
        frame.glow(mark(r), 0xffab4a, 0.68)
      }
    }
    frame.finish(hoop)
    armillary.push(hoop)
    eye.add(hoop)
  }
  return (t: number) => {
    rays.rotation.z = -t * 0.079
    armillary.forEach((hoop, i) => {
      hoop.rotation.set(
        0.18 + i * 0.51 + 0.1 * sin(0.32 * t),
        0.15 * i + 0.093 * cos(0.52 * t),
        i * 1.8 + t * (i % 2 ? 0.15 : -0.076),
        'ZXY',
      )
    })
  }
}

export function sun(group: T.Group) {
  const sun = new T.Group()
  sun.position.y = 1.69
  sun.rotation.x = -0.26
  group.add(sun)
  const b = new Workshop()
  const rays = corona(sun, 24, 0.814)
  // A repoussé mask. The relief of the eyelids, cheeks and lips is
  // sculpted into the actual surface, visible from a side view.
  const radius = 0.764
  const face = new T.SphereGeometry(radius, 112, 84)
  const positions = face.getAttribute('position')
  function relief(x: number, y: number) {
    const X = Math.abs(x)
    const form = (cx: number, cy: number, w: number, h: number) =>
      Math.exp(-(((X - cx) / w) ** 2 + ((y - cy) / h) ** 2))
    const bridge = 0.104 * form(0, 0.015, 0.075, 0.26)
    const nose = 0.135 * form(0, -0.104, 0.071, 0.059) + 0.058 * form(0.069, -0.12, 0.045, 0.037)
    const brow = 0.073 * form(0.212, 0.22, 0.195, 0.089)
    const socket = -0.093 * form(0.233, 0.094, 0.151, 0.077)
    const lid = 0.058 * form(0.233, 0.106, 0.114, 0.052)
    const cheek = 0.071 * form(0.316, -0.102, 0.162, 0.115)
    const mouth = 0.048 * form(0.05, -0.256, 0.097, 0.032) + 0.051 * form(0, -0.303, 0.125, 0.031)
    const chin = 0.058 * form(0, -0.447, 0.158, 0.104)
    return bridge + nose + brow + socket + lid + cheek + mouth + chin
  }
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i)
    if (z > 0) positions.setZ(i, z + relief(positions.getX(i), positions.getY(i)))
  }
  face.computeVertexNormals()
  b.add(face, 0xe9932a, 'gilded')
  const line = (x: number, y: number) => v(x, y, Math.sqrt(radius * radius - x * x - y * y) + relief(x, y) + 0.005)
  for (const s of [-1, 1]) {
    const contour = (l: number, r: number, f: (x: number) => number, stroke: number, ink: number) => {
      b.tube(
        Array.from({ length: 18 }, (_, i) => {
          const k = i / 17,
            x = l + (r - l) * k
          return line(x * s, f(k))
        }),
        stroke,
        ink,
        'matte',
        24,
      )
    }
    contour(0.062, 0.451, (t) => 0.179 + 0.09 * sin(PI * t) + 0.045 * t, 0.014, 0x572206)
    contour(0.104, 0.397, (t) => 0.122 - 0.069 * sin(PI * t) + 0.017 * t, 0.014, 0x321309)
    contour(0.126, 0.359, (t) => 0.121 - 0.031 * sin(PI * t), 0.009, gold)
    contour(0.067, 0.116, (t) => -0.123 - 0.014 * sin(PI * t), 0.012, 0x481809)
    contour(0, 0.162, (t) => -0.278 + 0.007 * sin(PI * t), 0.012, 0x421809)
    for (let j = 0; j < 7; j++) {
      const x = 0.167 + 0.03 * j
      const y = 0.122 - 0.069 * sin((PI * (x - 0.104)) / 0.293) + 0.013
      b.rod(line(s * x, y), line(s * (x + 0.022), y - 0.046), 0.008, 0x642700, 'matte', 0.003)
    }
    for (let j = 0; j < 5; j++)
      contour(0.27 + j * 0.023, 0.455 + j * 0.021, (t) => -0.051 - 0.08 * t - j * 0.028, 0.004, 0x8a3c0e)
  }
  b.jewel(line(0, 0.397), v(0.05, 0.102, 0.022), 0xae2711, 'gilded')
  b.glow(v(0, 0.398, 0.699), 0xffac26, 0.53, 0.7)
  b.glow(v(0, 0, -0.41), 0xff7611, 6, 1.27)
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * tau) / 12
    const path = Array.from({ length: 16 }, (_, j) => {
      const r = 0.84 + j * 0.024
      const phi = a + 0.061 * sin(j * 0.408)
      return v(r * cos(phi), r * sin(phi), 0)
    })
    b.tube(path, 0.034, gold, 'gilded', 18)
    b.jewel(path[15]!, v(0.035, 0.035, 0.035), light, 'lit')
  }
  b.finish(sun)
  return (t: number) => {
    rays.rotation.z = t * 0.127
    sun.position.y = 1.69 + 0.061 * sin(t * 0.94)
  }
}

export function soul(group: T.Group) {
  const moth = new T.Group()
  moth.position.y = 1.69
  moth.rotation.x = -0.38
  group.add(moth)
  const wings: T.Group[] = []
  const body = new Workshop()
  body.orb(v(), v(0.124, 0.544, 0.105), 0x221822)
  body.orb(v(0, 0.391, 0.053), v(0.144, 0.17, 0.154), gold)
  for (let i = 0; i < 7; i++) body.halo(v(0, -0.39 + i * 0.103), 0.087 + 0.024 * sin(i * 0.46), 0.013, gold)
  for (const sign of [-1, 1]) {
    body.tube([v(0, 0.46, 0), v(sign * 0.168, 0.768, 0), v(sign * 0.451, 0.854, 0.028)], 0.019, light)
    body.orb(v(sign * 0.451, 0.854, 0.028), v(0.033, 0.06, 0.032), 0xffb14b, 'lit')
    const wing = new T.Group()
    wing.scale.x = sign
    moth.add(wing)
    wings.push(wing)
    const b = new Workshop()
    // Curved, extruded stained-glass sections with raised leadwork.
    function glass(points: number[][], col: number, z: number) {
      const path = points.map((a) => v(a[0], a[1], z))
      const spline = new T.CatmullRomCurve3(path, true)
      const outline = spline.getPoints(40)
      const shape = new T.Shape(outline.map((p) => new T.Vector2(p.x, p.y)))
      b.add(new T.ExtrudeGeometry(shape, { depth: 0.017, bevelEnabled: false }), col, 'lit', v(0, 0, z))
      b.tube(outline, 0.021, brass, 'gilded', 42)
    }
    glass(
      [
        [0.063, 0],
        [0.86, -0.16],
        [0.88, -0.46],
        [0.589, -0.66],
        [0.408, -0.868],
        [0.21, -0.685],
      ],
      0x258591,
      0,
    )
    glass(
      [
        [0.099, 0.127],
        [0.59, 0.522],
        [1.292, 0.757],
        [1.14, 0.146],
        [0.833, -0.217],
        [0.396, -0.22],
        [0.056, -0.067],
      ],
      0x132f4a,
      0.056,
    )
    glass(
      [
        [0.136, 0.107],
        [0.561, 0.433],
        [1.204, 0.692],
        [1.03, 0.188],
        [0.82, -0.1],
        [0.455, -0.119],
      ],
      0x7dd2d1,
      0.075,
    )
    glass(
      [
        [0.176, 0.061],
        [0.645, 0.33],
        [0.969, 0.482],
        [0.761, 0.097],
        [0.521, 0.013],
      ],
      0xd96423,
      0.085,
    )
    for (let i = 0; i < 5; i++) {
      const p = v(0.32 + i * 0.155, -0.186 + (i / 4) ** 3 * 0.24, 0.115)
      b.rod(v(0.051, 0, 0.118), p, 0.012, brass)
      b.orb(p, v(0.024, 0.024, 0.024), light, 'lit')
    }
    for (const p of [v(0.736, 0.27, 0.132), v(0.538, -0.418, 0.061)]) {
      b.orb(p, v(0.142, 0.138, 0.038), 0x170e20)
      b.ring(p, 0.137, 0.022, light, 'lit')
      b.orb(p.clone().add(v(0.009, 0.019, 0.032)), v(0.061, 0.061, 0.013), 0x4cedfa, 'lit')
    }
    b.finish(wing)
  }
  body.glow(v(0, 0, -0.235), 0x45bcff, 4.6)
  body.finish(moth)
  return (t: number) => {
    wings.forEach((wing, i) => {
      wing.rotation.y = (i ? 1 : -1) * (0.19 + 0.32 * sin(2.12 * t))
    })
    moth.position.y = 1.69 + 0.076 * sin(t)
  }
}

export function shadow(group: T.Group) {
  const b = new Workshop()
  const moon = new T.Group()
  moon.position.y = 1.628
  moon.rotation.set(-0.31, 0, -0.34)
  group.add(moon)
  const radius = 0.98,
    cut = 0.905,
    shift = 0.433
  const x = (radius * radius - cut * cut + shift * shift) / (2 * shift)
  const angle = Math.acos(x / radius)
  const innerAngle = Math.acos((x - shift) / cut)
  const outline = new T.Shape()
  outline.absarc(0, 0, radius, angle, tau - angle, false)
  outline.absarc(shift, 0, cut, -innerAngle, innerAngle, true)
  const geo = new T.ExtrudeGeometry(outline, {
    depth: 0.104,
    bevelSize: 0.026,
    bevelThickness: 0.037,
    bevelSegments: 3,
    curveSegments: 32,
  })
  b.add(geo, 0xffdfae, 'gilded')
  const path = outline.getPoints(32).map((point) => v(point.x, point.y, 0.14))
  b.tube(path, 0.016, 0xffe0a3, 'lit', 88)
  b.orb(v(0.09, 0.036, -0.212), v(0.873, 0.873, 0.444), 0x110f22)
  b.ring(v(0, 0, -0.32), 1.1, 0.015, brass)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    b.jewel(v(1.1 * cos(a), 1.1 * sin(a), -0.32), v(0.043, 0.066, 0.043), light, 'lit')
  }
  b.jewel(v(0.133, 0.07, 0.321), v(0.099, 0.44, 0.094), 0xe8caff, 'lit')
  b.jewel(v(0.133, 0.07, 0.321), v(0.321, 0.087, 0.087), 0xf8eeff, 'lit')
  b.glow(v(0.133, 0.07, 0.426), 0x9f46ff, 2, 0.96)
  for (let j = 0; j < 29; j++) {
    const a = (j / 28 - 0.5) * 3.41
    const p = v(-0.772 * cos(a), 0.818 * sin(a), 0.132)
    const r = j % 4 === 2 ? 0.061 : 0.022
    b.jewel(p, v(r, r, 0.025), j % 4 === 2 ? 0x6d3598 : brass, 'gilded', new T.Euler(0, 0, -a))
  }
  b.glow(v(-0.7, 0, -0.34), 0x9d51ff, 4, 0.85)
  b.finish(moon)
  return (t: number) => {
    moon.rotation.z = -0.34 + 0.126 * sin(0.45 * t)
  }
}
