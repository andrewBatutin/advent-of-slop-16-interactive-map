import * as T from 'three'
import { Workshop, PI, tau, sin, cos, gold, brass, iron, v, seeded } from './craft'
import { accents } from './islands'

export const floorY = 0.387,
  stageZ = 2.04

// The terraces sit just above the foremost rocks. Each has a different
// astrological pavement, engraved on the same midnight enamel.
export function terrace(index: number) {
  const group = new T.Group()
  group.position.set(0, floorY, stageZ)
  group.userData.duel = true
  const b = new Workshop()
  const light = accents[index]!
  const patina = 0x383142
  const radius = 2.255
  const depth = 1.04
  const disk = (y: number, r: number, h: number, color: number, finish: 'lit' | 'gilded' | 'matte' = 'matte') => {
    b.add(new T.CylinderGeometry(r, r * 0.982, h, 56), color, finish, v(0, y), v(radius, 1, depth))
  }
  const border = (r: number, wire: number, y: number, color: number, lit = false) => {
    const hoop = new T.TorusGeometry(r, wire, 5, 64)
    hoop.rotateX(PI / 2)
    b.add(hoop, color, lit ? 'lit' : 'gilded', v(0, y), v(radius, 1, depth))
  }
  b.add(new T.CylinderGeometry(0.96, 0.63, 0.44, 36), iron, 'matte', v(0, -0.371, -0.114), v(radius, 1, depth))
  disk(-0.212, 0.971, 0.078, brass, 'gilded')
  disk(-0.137, 0.999, 0.114, patina)
  disk(-0.081, 1.003, 0.029, brass, 'gilded')
  disk(-0.035, 1, 0.068, 0x242132)
  border(1, 0.011, -0.018, gold)
  border(0.958, 0.006, 0.005, brass)
  border(0.885, 0.004, 0.004, light, true)
  border(0.848, 0.005, 0.003, brass)
  border(0.979, 0.005, -0.17, light, true)
  const rand = seeded(index * 31 + 2)
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48
    const p = (r: number, y: number) => v(radius * r * sin(a), y, depth * r * cos(a))
    const large = j % 4 === 0
    b.rod(p(large ? 0.846 : 0.912, 0.003), p(0.956, 0.003), large ? 0.012 : 0.006, brass, 'gilded', 0.005, 4)
    if (large) {
      b.jewel(p(1, -0.151), v(0.091, 0.14, 0.07), gold, 'gilded', new T.Euler(0, a))
      b.jewel(p(1.045, -0.147), v(0.036, 0.066, 0.022), light, 'lit', new T.Euler(0, a))
      b.rod(p(0.918, -0.198), v(1.47 * sin(a), -0.702, 0.49 * cos(a) - 0.523), 0.075, brass, 'gilded', 0.036, 5)
    }
    const stone = p(0.722, -0.431)
    stone.z -= 0.31
    b.stone(
      stone,
      v(0.211, 0.149 + rand() * 0.184, 0.258),
      new T.Color(iron).multiplyScalar(0.6 + rand() * 0.53),
      new T.Euler(rand() * 0.21, a, rand() * 0.22),
    )
  }
  // An inlaid rosette with a different number of rays at each stop.
  const rays = index + 5
  const center = 0x946337
  for (let i = 0; i < rays; i++) {
    const a = (tau * i) / rays
    for (const s of [-1, 1]) {
      const p = v(0.68 * sin(a), 0.003, 0.68 * cos(a))
      const u = a + (s * tau) / rays
      b.rod(p, v(0.214 * sin(u), 0.003, 0.214 * cos(u)), 0.007, center, 'gilded', 0.007, 4)
    }
  }
  for (const r of [0.068, 0.207, 0.636, 0.679]) b.halo(v(0, 0.003), r, 0.007, center)
  for (const s of [-1, 1]) {
    for (const r of [0.145, 0.426, 0.468]) b.halo(v(1.268 * s, 0.003), r, 0.007, center)
    b.jewel(v(s * 1.277, 0.003), v(0.262, 0.008, 0.05), center)
    b.jewel(v(s * 1.277, 0.003), v(0.056, 0.008, 0.243), center)
    b.jewel(v(s * 1.886, 0.006), v(0.138, 0.019, 0.067), light, 'lit')
  }
  b.finish(group)
  return group
}
