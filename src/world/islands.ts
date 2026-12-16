import * as T from 'three'
import { Workshop, brass, gold, light, iron, basalt, seeded, polar, v, PI, cos, sin, tau } from './craft'
import type { Engine } from './engine'

export const accents = [0x74e7ff, 0xff9c40, 0xc596ff, 0x5cfbbb, 0xff4b29, 0xff582c, 0xffcc43, 0x77ccff, 0xff7438]

export function spire(
  b: Workshop,
  base: T.Vector3,
  height: number,
  radius: number,
  color: number,
  windows = false,
) {
  const p = (h: number) => v(base.x, base.y + height * h, base.z)
  b.pillar(p(0.28), radius, radius * 0.72, height * 0.56, color, 'matte', 8)
  b.pillar(p(0.53), radius * 0.74, radius * 0.9, height * 0.06, color, 'matte', 8)
  b.pillar(p(0.745), radius * 0.83, radius * 0.07, height * 0.4, iron, 'matte', 8)
  b.pillar(p(0.925), radius * 0.23, 0, height * 0.15, brass, 'gilded', 6)
  if (!windows) {
    b.pillar(p(0.56), radius * 0.94, radius * 0.94, height * 0.019, brass, 'gilded', 8)
    b.jewel(p(0.95), v(0.034, 0.061, 0.034), light, 'lit')
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + PI / 8
      const w = polar(a, radius * 0.73, 0).add(p(0.423))
      b.box(w, v(radius * 0.2, height * 0.123, 0.035), 0xffb24d, 'lit', new T.Euler(0, a, 0))
      b.jewel(
        w.clone().add(v(0, 0.057 * height, 0)),
        v(0.126 * radius, height * 0.033, 0.126 * radius),
        0xffb24d,
        'lit',
      )
    }
  }
}

function arch(b: Workshop, x: number, width: number, height: number, z: number, colored: number) {
  const shoulder = height * 0.56
  for (const s of [-1, 1]) {
    const column = x + s * width
    b.pillar(v(column, shoulder / 2, z), 0.094, 0.072, shoulder, basalt, 'matte', 8)
    b.pillar(v(column, 0.23, z), 0.154, 0.148, 0.46, iron, 'matte', 8)
    b.pillar(v(column, shoulder, z), 0.125, 0.14, 0.16, brass, 'gilded', 8)
    b.pillar(v(column, shoulder + 0.222, z), 0.089, 0, 0.54, brass, 'gilded', 6)
    for (const offset of [0, 0.081]) {
      const curve = [
        v(column - s * offset, shoulder, z),
        v(column - s * offset - width * 0.17 * s, height * 0.79 - offset, z),
        v(x, height - offset, z),
      ]
      b.tube(curve, offset ? 0.019 : 0.067, offset ? colored : brass, offset ? 'lit' : 'gilded', 16)
    }
  }
  b.jewel(v(x, height, z), v(0.081, 0.168, 0.091), light)
}

export function rock(engine: Engine, index: number) {
  const b = new Workshop()
  const group = new T.Group()
  const rand = seeded(369 + index)
  const tint = accents[index]!
  const color = [0x777585, 0xc0783a, 0x574674, 0x395c60, 0x76505a, 0x694041, 0x8b5f46, 0x507090, 0x694044][index]!
  b.add(engine.crag(index, color), 0xffffff)
  const center = index === 8
  // Ancient paving, brass inlay and small breaks along the edge.
  b.pillar(v(0, 0.054), 1.49, 1.49, 0.13, iron, 'matte', 48)
  b.pillar(v(0, 0.137), 1.36, 1.35, 0.065, new T.Color(color).multiplyScalar(0.7), 'matte', 48)
  b.halo(v(0, 0.16), 1.353, 0.025, brass)
  b.halo(v(0, 0.17), 1.247, 0.012, tint, 'lit')
  b.halo(v(0, 0.186), 0.99, 0.021, gold)
  b.halo(v(0, -0.37), 1.91, 0.014, brass)
  b.halo(v(0, -0.436), 1.91, 0.009, tint, 'lit')
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    b.box(
      polar(a, 1.125, 0.175),
      v(0.022, 0.009, i % 3 === 0 ? 0.17 : 0.062),
      gold,
      'gilded',
      new T.Euler(0, a, 0),
    )
    const r = 1.59 + rand() * 0.16
    const p = polar(a, r, 0.051)
    const h = 0.06 + rand() ** 2 * 0.25
    b.stone(
      p,
      v(0.12 + rand() * 0.17, h, 0.19 + rand() * 0.06),
      new T.Color(color).multiplyScalar(0.55 + rand() * 0.45),
      new T.Euler(rand(), a, rand() * 0.45),
    )
    if (i % 3 === 0) {
      const base = polar(a, 1.55, -0.4)
      const w = 0.18 + rand() * 0.23
      b.stone(
        base,
        v(w, 0.42 + rand() * 0.57, w * 0.8),
        new T.Color(color).multiplyScalar(0.35 + rand() * 0.23),
        new T.Euler(-0.22 * cos(a), 0, 0.22 * sin(a)),
      )
    }
    if (i % 6 === 0) {
      const end = polar(a, 1.89, -0.54)
      b.jewel(end, v(0.05, 0.19, 0.05), brass)
      b.jewel(polar(a, 1.922, -0.47), v(0.031, 0.067, 0.031), tint, 'lit')
    }
  }

  // Individual cliff fragments and hanging, illuminated finials.
  for (let i = 0; i < 17; i++) {
    const a = rand() * tau
    const s = 0.028 + rand() * 0.08
    b.stone(polar(a, 1.45 + rand() * 0.6, -0.5 - rand() * 1.3), v(s, s * 1.6, s), color, new T.Euler(rand(), a))
  }
  b.pillar(v(0, -2.31), 0.08, 0.56, 0.84, iron, 'matte', 8)
  b.pillar(v(0, -2.64), 0.02, 0.25, 0.57, brass, 'gilded', 8)
  b.jewel(v(0, -2.89), v(0.073, 0.24, 0.073), tint, 'lit')
  b.glow(v(0, -2.91), tint, 1.15, 0.65)

  if (index === 0 || index === 2 || index === 7) {
    arch(b, 0, 1.02, 3.15, -0.76, tint)
    for (const s of [-1, 1]) {
      spire(b, v(s * 1.246, 0, -0.68), 2.15, 0.198, basalt)
      spire(b, v(s * 1.448, 0, -0.265), 1.49, 0.149, iron)
    }
  }
  if (index === 4) {
    for (const s of [-1, 1]) {
      spire(b, v(s * 0.914, 0, -0.96), 2.44, 0.221, 0x5f5051)
      arch(b, s * 0.586, 0.5, 1.96, -1.02, tint)
    }
  }
  if (center || index === 3 || index === 6) {
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + PI / 8
      spire(b, polar(a, 1.5, 0), cos(a) > 0.5 ? 0.65 : 1.31, 0.145, iron)
    }
  }
  if (index !== 1 && index !== 5) {
    // Tiered reliquary. Candles are clustered unevenly on the pavement.
    b.pillar(v(0, 0.24), 0.872, 0.774, 0.14, iron)
    b.pillar(v(0, 0.31), 0.785, 0.785, 0.044, brass, 'gilded')
    b.pillar(v(0, 0.379), 0.67, 0.55, 0.116, basalt)
    b.pillar(v(0, 0.449), 0.58, 0.59, 0.036, brass, 'gilded')
    b.halo(v(0, 0.47), 0.48, 0.015, tint, 'lit')
    b.glow(v(0, 0.51, 0), tint, 2.7, 0.63)
    for (let i = 0; i < 19; i++) {
      const a = (i % 2 === 0 ? 1 : -1) * (0.43 + rand() * 1.21)
      const p = polar(a, 0.95 + rand() * 0.443, 0.175)
      const h = 0.07 + rand() * 0.264
      const r = 0.021 + 0.021 * rand()
      b.pillar(p.clone().add(v(0, h / 2)), r, r * 0.92, h, 0xf4c783, 'matte', 6)
      const tip = p.clone().add(v(0, h + 0.05))
      b.jewel(tip, v(0.021, 0.067, 0.021), 0xffebbb, 'lit')
      b.glow(tip, 0xff7924, 0.52, 0.92)
    }
  }
  b.finish(group)
  return group
}
