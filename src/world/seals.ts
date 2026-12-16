import * as T from 'three'
import { PI, cos, sin, tau } from './craft'

// The two figures on an island invoke the same seal. It is drawn in their
// own color while casting, then unites the two colors between rounds.
function seal(index: number) {
  const segments: number[] = []
  function line(x: number, y: number, a: number, b: number) {
    segments.push(x, y, 0, a, b, 0)
  }
  function curve(fx: (t: number) => number, fy: (t: number) => number, n = 40, start = 0, length = tau) {
    for (let i = 0; i < n; i++) {
      const a = start + (length * i) / n,
        b = start + (length * (i + 1)) / n
      line(fx(a), fy(a), fx(b), fy(b))
    }
  }
  function ring(r: number, x = 0, y = 0, n = 48) {
    curve(
      (t) => x + r * cos(t),
      (t) => y + r * sin(t),
      n,
    )
  }
  function ray(a: number, r: number, s: number) {
    line(cos(a) * r, sin(a) * r, cos(a) * s, sin(a) * s)
  }
  ring(0.92)
  ring(1)
  for (let i = 0; i < 36; i++) ray((i * tau) / 36, i % 3 === 0 ? 0.84 : 0.93, 0.99)
  if (index === 0) {
    // Four wings, divided by a single luminous thread.
    for (const s of [-1, 1]) {
      for (const d of [-1, 1])
        curve(
          (t) => s * (1 + cos(t)) * 0.309,
          (t) => d * (0.238 + 0.181 * (cos(t) + sin(t))),
          24,
        )
      line(0, 0.23, s * 0.147, 0.638)
    }
    line(0, -0.56, 0, 0.34)
  } else if (index === 1) {
    ring(0.21, 0, 0.439)
    for (const s of [-1, 1]) {
      line(s * 0.681, -0.377, 0, 0.523)
      line(0, -0.213, s * 0.681, -0.377)
    }
    line(-0.681, -0.377, 0.681, -0.377)
    line(0, 0.523, 0, -0.213)
  } else if (index === 2) {
    for (const s of [-1, 1])
      curve(
        (t) => s * (0.7 * cos(t) + 0.177),
        (t) => 0.69 * sin(t),
        32,
        PI * 0.56,
        0.88 * PI,
      )
    ring(0.19, 0, 0, 4)
    ray(PI / 2, 0.2, 0.64)
    ray(-PI / 2, 0.2, 0.64)
  } else if (index === 3) {
    for (const w of [0.56, 0.68])
      curve(
        (t) => w * sin(t),
        (t) => w * 0.53 * sin(2 * t),
        64,
      )
    ring(0.125, 0, 0.49, 8)
    ring(0.125, 0, -0.49, 8)
  } else if (index === 4) {
    for (const s of [-1, 1]) {
      line(-0.52, 0.586 * s, 0.52, 0.586 * s)
      line(-0.431, 0.572 * s, 0.431, -0.572 * s)
      line(-0.32, s * 0.443, 0.32, s * 0.443)
    }
    ring(0.092)
  } else if (index === 5) {
    line(0, -0.642, 0, 0.457)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        line(0, -0.371 + 0.16 * j, s * (0.619 - 0.147 * j), j * 0.187)
        ring(0.089, s * (0.619 - 0.147 * j), j * 0.187, 6)
        line(0, -0.28 - 0.114 * j, s * (0.457 - 0.092 * j), -0.541 - 0.084 * j)
      }
    }
    ring(0.126, 0, 0.591, 6)
  } else if (index === 6) {
    ring(0.311)
    ring(0.265)
    for (let i = 0; i < 24; i++) ray((i * tau) / 24, 0.371, i % 2 ? 0.513 : 0.788)
  } else if (index === 7) {
    curve(
      (t) => cos(t) * (0.493 - 0.095 * sin(t)),
      (t) => 0.711 * sin(t),
    )
    for (const s of [-1, 1]) {
      line(0, 0.58, s * 0.204, -0.071)
      line(s * 0.204, -0.071, 0, -0.453)
    }
    line(-0.489, -0.032, 0.489, -0.032)
  } else {
    ring(0.762, 0, 0, 4)
    ring(0.213)
    ring(0.103)
    for (const s of [-1, 1]) {
      curve(
        (t) => 0.66 * cos(t),
        (t) => s * 0.294 * sin(t),
        26,
        0,
        PI,
      )
      line(0, 0.322 * s, 0, 0.78 * s)
      for (const x of [-1, 1]) line(0.279 * x, 0.31 * s, 0.485 * x, 0.591 * s)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(segments, 3))
  return geometry
}
const plates = Array.from({ length: 9 }, (_, i) => seal(i))

export function makeSeal(index: number, tint: number) {
  const material = new T.LineBasicMaterial({
    color: tint,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const art = new T.LineSegments(plates[index], material)
  art.raycast = () => {}
  art.renderOrder = 4
  return art
}
