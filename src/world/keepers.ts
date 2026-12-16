import * as T from 'three'
import { v, Workshop, gold, brass, light, sin, cos, PI, tau } from './craft'
import { Rig, type Joint, fang, silver, tilt, voidInk, crest, leaf } from './rig'
import { encounters } from '../encounters'

// Sculpt in a common local frame with +X toward the opponent and Y up.
// The second Mirror Knight shares the first one's articulation.
export function keeper(island: number, twin = false) {
  const rig = new Rig(2 * island + (twin ? 1 : 0))
  const e = encounters[island]!
  const mail = twin ? 0x483872 : e.armor,
    cloth = twin ? 0x281733 : e.cloth
  const gem = twin ? e.ember : e.light,
    trim = twin ? 0xbc557d : gold
  const shadow = twin ? 0x19132a : 0x29243b
  const hips = rig.joint(rig.skeleton, 0, 0.345)
  const chest = hips.art
  const kilt = island === 4 || island === 0
  chest.pillar(v(0, 0.006), kilt ? 0.24 : 0.21, 0.133, kilt ? 0.4 : 0.2, cloth, 'matte', 10)
  chest.pillar(v(0, -(kilt ? 0.184 : 0.084)), kilt ? 0.244 : 0.211, kilt ? 0.24 : 0.205, 0.024, trim, 'gilded', 10)
  chest.orb(v(0, 0.17), v(0.177, 0.201, 0.16), shadow, 'matte')
  chest.orb(v(0.027, 0.2), v(0.171, 0.154, 0.171), mail)
  chest.pillar(v(0, 0.072), 0.179, 0.17, 0.056, brass, 'gilded', 10)
  chest.jewel(v(0.173, 0.073), v(0.045, 0.056, 0.044), gem, 'lit')
  chest.pillar(v(0, 0.307), 0.208, 0.152, 0.075, cloth, 'matte', 12)
  chest.jewel(v(0.185, 0.217), v(0.047, 0.107, 0.09), trim)
  chest.jewel(v(0.216, 0.22), v(0.035, 0.069, 0.035), gem, 'lit')
  const mantle = rig.joint(hips, -0.115, 0.315)
  const cape = mantle.art
  const winged = island === 0 || island === 6
  for (let k = -2; k <= 2; k++) {
    const tail = -0.48 - 0.06 * cos(k * 2)
    const end = v(-0.243, tail, 0.114 * k)
    cape.rod(v(0, 0, 0.049 * k), end, 0.052, cloth, 'matte', 0.072, 6)
    if (Math.abs(k) === 2 || k === 0) {
      cape.rod(v(-0.058, -0.03, k * 0.054), end.clone().add(v(-0.056, 0)), 0.012, trim)
      cape.jewel(end, v(0.07, 0.108, 0.065), trim)
    }
  }
  const head = rig.joint(hips, 0.043, 0.505)
  const helm = head.art
  helm.orb(v(-0.01, 0.013), v(0.227, 0.227, 0.226), mail)
  // Recessed visor, lower bevor and raised brow.
  helm.orb(v(0.101, -0.004), v(0.18, 0.145, 0.217), voidInk, 'matte')
  helm.orb(v(0.095, -0.107), v(0.172, 0.101, 0.197), island === 1 || island === 4 ? cloth : mail)
  helm.orb(v(0.046, 0.095), v(0.233, 0.087, 0.232), trim, 'gilded', tilt(-0.13))
  helm.orb(v(0.013, 0.123), v(0.226, 0.132, 0.225), mail)
  helm.jewel(v(0.24, 0.113), v(0.045, 0.097, 0.044), gem, 'lit')
  for (const side of [-1, 1]) {
    const at = (x: number, y: number, z: number) => v(x, y, z * side)
    helm.orb(at(0.226, 0.012, 0.135), v(0.062, 0.022, 0.043), gem, 'lit', tilt(-0.18))
    helm.orb(at(-0.014, -0.006, 0.196), v(0.079, 0.135, 0.043), trim)
    helm.jewel(at(-0.018, 0.009, 0.24), v(0.047, 0.067, 0.018), gem, 'lit')
    helm.rod(at(0.046, -0.1, 0.188), at(0.232, -0.08, 0.118), 0.013, trim)
    if (island === 0) {
      helm.tube([at(0, 0.18, 0.08), at(0.033, 0.348, 0.17), at(0.166, 0.431, 0.247)], 0.012, trim, 'gilded', 8, 4)
      helm.orb(at(0.166, 0.431, 0.247), v(0.03, 0.03, 0.03), gem, 'lit')
    } else if (island === 2) {
      fang(helm, at(-0.026, 0.067, 0.198), at(-0.197, 0.177, 0.295), 0.075, trim, 0.048)
      fang(helm, at(-0.197, 0.177, 0.295), at(twin ? -0.32 : -0.148, 0.404, 0.288), 0.051, mail)
    } else if (island === 3) {
      for (let n = 0; n < 3; n++)
        leaf(
          helm,
          at(0.06, -0.065 + 0.07 * n, 0.201),
          at(-0.339 + 0.061 * n, 0.04 + 0.138 * n, 0.245),
          0.083,
          mail,
        )
    } else if (island === 5) {
      const elbow = at(-0.122, 0.246, 0.239)
      fang(helm, at(-0.035, 0.034, 0.19), elbow, 0.055, brass, 0.031)
      for (let j = 0; j < 3; j++) {
        const tip = at(-0.283 + 0.135 * j, 0.397 - (j - 1) ** 2 * 0.067, 0.271)
        fang(helm, elbow, tip, 0.036, trim)
        leaf(helm, tip, tip.clone().add(v(-0.078, 0.087)), 0.032, cloth)
      }
    } else if (island === 6 || island === 8) {
      for (let j = 0; j < 4; j++)
        leaf(
          helm,
          at(0.034, 0.008, 0.204),
          at(-0.347 + 0.099 * j, 0.063 + 0.109 * j, 0.233),
          0.046,
          j % 2 ? mail : trim,
        )
    } else if (island === 7) {
      for (let j = 0; j < 3; j++)
        helm.orb(
          at(-0.087 + 0.094 * j, 0.154, 0.096),
          v(0.073, 0.144, 0.112),
          j === 1 ? 0xf6f1de : mail,
          'gilded',
          tilt(0.55 - 0.4 * j),
        )
    }
  }
  if (island === 1) {
    helm.orb(v(-0.026, 0.206), v(0.232, 0.087, 0.233), 0xffebbf, 'matte', tilt(-0.12))
    helm.orb(v(-0.017, 0.268), v(0.173, 0.064, 0.197), cloth, 'matte', tilt(0.14))
    leaf(helm, v(0.084, 0.219), v(-0.208, 0.418), 0.081, 0xfbe8ae)
    for (const s of [-1, 1]) leaf(cape, v(-0.04, 0, s * 0.09), v(-0.574, 0.07 * s, s * 0.14), 0.063, cloth)
  }
  if (island === 2) {
    helm.ring(v(-0.069, 0.246), 0.155, 0.035, trim)
    helm.jewel(v(-0.053, 0.326), v(0.042, 0.082, 0.044), gem, 'lit')
  }
  if (island === 3) {
    helm.tube([v(0.16, 0.176), v(0.038, 0.304), v(-0.25, 0.344), v(-0.391, 0.189)], 0.057, cloth, 'matte', 12)
    fang(helm, v(-0.39, 0.19), v(-0.498, 0.169), 0.054, trim)
  }
  if (island === 4) {
    helm.orb(v(-0.082, 0.064), v(0.23, 0.255, 0.25), 0xeae0c1, 'matte')
    helm.pillar(v(-0.051, 0.247), 0.2, 0.146, 0.19, mail, 'matte', 9)
    helm.pillar(v(-0.051, 0.337), 0.152, 0.15, 0.031, trim, 'gilded', 9)
    helm.ring(v(-0.239, 0.176), 0.232, 0.011, gem, 'lit', new T.Euler(0, PI / 2))
    for (const side of [-1, 1]) {
      helm.box(v(-0.101, 0.056, 0.243 * side), v(0.084, 0.022, 0.021), brass)
      helm.box(v(-0.101, 0.032, 0.243 * side), v(0.022, 0.119, 0.022), brass)
    }
  }
  if (island === 6) {
    for (let j = 0; j < 7; j++) {
      const a = 0.51 + 0.389 * j
      const pos = (r: number) => v(r * cos(a), r * sin(a))
      fang(helm, pos(0.174), pos(j % 2 ? 0.438 : 0.355), 0.051, trim)
    }
  }
  if (island === 8) {
    helm.pillar(v(0, 0.214), 0.18, 0.201, 0.087, trim, 'gilded', 8)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      fang(
        helm,
        v(0.167 * cos(a), 0.232, 0.167 * sin(a)),
        v(0.205 * cos(a), i % 2 ? 0.336 : 0.41, 0.205 * sin(a)),
        0.051,
        trim,
      )
    }
    for (const s of [-1, 1]) {
      helm.orb(v(0, 0.047, 0.233 * s), v(0.102, 0.063, 0.03), 0xfff5c7)
      helm.orb(v(0, 0.048, 0.259 * s), v(0.045, 0.053, 0.017), cloth)
      helm.orb(v(0, 0.048, 0.271 * s), v(0.024, 0.026, 0.012), voidInk)
    }
  }

  const legs: Joint[] = [],
    arms: Joint[] = [],
    wings: Joint[] = []
  for (const side of [-1, 1]) {
    const leg = rig.joint(rig.skeleton, -side * 0.078, 0.33, side * 0.108)
    legs.push(leg)
    leg.art.rod(v(), v(-side * 0.047, -0.229), 0.074, shadow, 'matte', 0.061)
    leg.art.orb(v(0.062, -0.122), v(0.07, 0.095, 0.071), trim)
    leg.art.pillar(v(0, -0.219), 0.082, 0.099, 0.119, mail, 'gilded', 8)
    leg.art.orb(v(0.049, -0.26), v(0.145, 0.077, 0.093), mail)
    leg.art.orb(v(0.132, -0.269), v(0.085, 0.06, 0.094), trim)
    const arm = rig.joint(hips, 0.012, 0.236, side * 0.188)
    arms.push(arm)
    const b = arm.art
    b.rod(v(), v(0.112, -0.156), 0.067, shadow, 'matte', 0.064)
    b.rod(v(0.112, -0.156), v(0.296, -0.116), 0.081, mail, 'gilded', 0.061)
    b.orb(v(0.32, -0.111), v(0.078, 0.077, 0.077), shadow, 'matte')
    b.orb(v(0.265, -0.126), v(0.04, 0.082, 0.084), trim)
    b.orb(v(0, -0.018), v(0.15, 0.104, 0.137), trim)
    b.orb(v(-0.01, 0.015), v(0.154, 0.112, 0.137), mail)
    b.jewel(v(-0.007, 0.015, side * 0.132), v(0.064, 0.087, 0.022), cloth)
    b.jewel(v(-0.008, 0.019, side * 0.147), v(0.028, 0.046, 0.013), gem, 'lit')
    if (island === 3 || island === 5 || island === 7) {
      for (let n = 0; n < 3; n++) {
        leaf(
          b,
          v(-0.129 + 0.087 * n, 0.069, side * 0.085),
          v(-0.175 + 0.087 * n, -0.133, side * 0.139),
          0.063,
          n % 2 ? trim : mail,
        )
      }
    }
    if (side < 0) {
      b.orb(v(0.312, -0.092), v(0.059, 0.176, 0.171), trim)
      b.orb(v(0.348, -0.092), v(0.046, 0.144, 0.144), cloth)
      b.jewel(v(0.376, -0.092), v(0.037, 0.091, 0.061), gem, 'lit')
    }
    if (winged) {
      const wing = rig.joint(hips, -0.101, 0.242, 0.143 * side)
      wings.push(wing)
      if (island === 0) {
        for (const y of [0.11, 0.296]) {
          const a = y > 0.2 ? -0.86 : 0.48
          const c = v(-0.242, y > 0.2 ? y : 0.015, 0.19 * side)
          wing.art.orb(c, v(y > 0.2 ? 0.36 : 0.23, 0.141, 0.043), trim, 'gilded', tilt(a))
          wing.art.orb(c, v(y > 0.2 ? 0.336 : 0.206, 0.116, 0.049), cloth, 'gilded', tilt(a))
          wing.art.orb(c.clone().add(v(-0.061, 0.054, 0.044 * side)), v(0.063, 0.063, 0.022), gem, 'lit')
          wing.art.rod(v(), c, 0.036, brass)
        }
      } else {
        for (let j = 0; j < 6; j++) {
          const tip = v(-0.67 + 0.05 * j, 0.472 - 0.116 * j, 0.293 * side)
          leaf(wing.art, v(0, 0), tip, 0.082, j % 2 === 0 ? mail : 0xfff0b6)
          leaf(wing.art, v(-0.005, 0.021, side * 0.031), tip.clone().multiplyScalar(0.67), 0.043, brass)
        }
      }
    }
  }
  const tool = rig.joint(arms[1]!, 0.32, -0.105)
  insignia(tool.art, island, trim, mail, gem, cloth)
  const lift = [0.14, -0.24, 0.26, -0.34, 0.14, 0.29, 0.06, 0.4, -0.17][island]!
  rig.animate = (p) => {
    const { breathe, stride, wind, reach, guard, leap, cast, hurt, win } = p
    hips.position.y = 0.349 + 0.021 * breathe - 0.061 * guard - 0.032 * wind + 0.036 * cast
    hips.rotation.set(0, -0.26 * wind + 0.35 * reach, -0.061 + 0.22 * wind - 0.14 * reach + 0.09 * win)
    head.rotation.z = 0.024 * breathe - 0.11 * guard - 0.135 * wind + 0.22 * win + 0.16 * cast
    mantle.rotation.z =
      -0.11 + 0.148 * sin(p.time * 5) + 0.35 * hurt - 0.24 * Math.abs(stride) - 0.46 * leap - 0.34 * reach
    for (let j = 0; j < 2; j++) {
      const sign = j === 0 ? -1 : 1
      legs[j]!.rotation.z = -sign * (0.17 + 0.51 * stride + 0.32 * leap + 0.21 * reach)
      arms[j]!.rotation.z =
        j === 0
          ? 0.11 + 0.42 * guard + 0.57 * cast - 0.13 * stride - 0.28 * reach
          : 0.13 +
            0.064 * breathe +
            1.048 * wind -
            0.052 * reach +
            0.61 * cast -
            0.4 * guard +
            1.056 * win -
            0.36 * hurt
      if (winged) wings[j]!.rotation.y = sign * (0.09 + 0.39 * sin(p.time * 6) + 0.39 * leap + 0.29 * cast)
    }
    // Light regalia sweep out in an arc. The heavier bells and blooms
    // lift overhead, with a deeper crouch and the cloak following through.
    arms[1]!.rotation.z += lift * wind
    arms[1]!.rotation.x = lift * (reach + cast) - 0.07 * guard
    hips.position.y -= Math.max(0, lift) * 0.192 * wind
    if (island === 1 || island === 3) hips.rotation.y += 0.46 * wind
    if (kilt) mantle.rotation.z -= 0.22 * cast
    tool.rotation.z =
      -0.756 - 0.048 * breathe - 0.536 * reach + 0.51 * guard + 0.38 * wind - 0.05 * cast - 0.1 * win
  }
  rig.finish(gem)
  return rig
}

function insignia(b: Workshop, index: number, metal: number, armor: number, gem: number, cloth: number) {
  const long = [0, 3, 4, 8].includes(index)
  const h = long ? 0.49 : 0.326
  b.rod(v(0, long ? -0.326 : -0.181), v(0, h), 0.026, metal, 'gilded', 0.022, 8)
  b.jewel(v(0, long ? -0.331 : -0.181), v(0.055, 0.073, 0.054), gem, 'lit')
  b.pillar(v(0, 0.136), 0.049, 0.041, 0.055, brass, 'gilded', 8)
  if (index === 0) {
    b.pillar(v(0, h - 0.069), 0.054, 0.121, 0.071, metal, 'gilded', 6)
    b.pillar(v(0, h + 0.173), 0.138, 0.017, 0.079, metal, 'gilded', 6)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      b.rod(v(0.095 * cos(a), h - 0.059, 0.095 * sin(a)), v(0.12 * cos(a), h + 0.136, 0.12 * sin(a)), 0.012, metal)
    }
    b.orb(v(0, h + 0.047), v(0.086, 0.121, 0.089), gem, 'lit')
    b.jewel(v(0, h + 0.218), v(0.034, 0.053, 0.034), gem, 'lit')
  }
  if (index === 1) {
    const arc = (r: number) =>
      Array.from({ length: 13 }, (_, j) => {
        const a = -1.93 + (j * 3.86) / 12
        return v(r * cos(a), 0.43 + r * sin(a))
      })
    b.tube(arc(0.218), 0.041, metal, 'gilded', 16)
    b.tube(arc(0.252), 0.019, gem, 'lit', 16)
    b.ring(v(0, 0.429), 0.105, 0.016, armor)
    b.jewel(v(0, 0.429), v(0.063, 0.092, 0.051), gem, 'lit')
  }
  if (index === 2 || index === 6) {
    for (const s of [-1, 1]) {
      const tip = v(s * 0.193, 0.215)
      leaf(b, v(0, 0.155), tip, 0.049, metal)
      b.jewel(tip, v(0.027, 0.054, 0.03), gem, 'lit')
    }
    leaf(b, v(0, 0.112), v(0, 0.81), 0.116, index === 6 ? 0xffedbc : silver)
    leaf(b, v(0, 0.16, 0.027), v(0, 0.781, 0.025), 0.058, gem, true, 0.063)
    if (index === 6)
      for (let j = 0; j < 3; j++)
        for (const s of [-1, 1])
          fang(b, v(0, 0.28 + j * 0.105), v(s * (0.175 - j * 0.028), 0.394 + j * 0.105), 0.041, metal)
    b.jewel(v(0, 0.168, 0.034), v(0.049, 0.077, 0.054), cloth)
  }
  if (index === 3) {
    for (const s of [-1, 1]) {
      const coiled = Array.from({ length: 10 }, (_, i) =>
        v(0.087 * s * sin(0.78 * i), 0.229 + 0.046 * i, 0.055 * s * cos(0.78 * i)),
      )
      b.tube(coiled, 0.026, armor, 'gilded', 18)
      fang(b, coiled[9]!, v(s * 0.144, 0.821), 0.048, metal)
    }
    leaf(b, v(0, 0.48), v(0, 0.876), 0.046, gem, true)
  }
  if (index === 4) {
    b.pillar(v(0, 0.51), 0.144, 0.089, 0.206, metal, 'gilded', 12)
    b.pillar(v(0, 0.413), 0.169, 0.14, 0.047, armor, 'gilded', 12)
    b.halo(v(0, 0.428), 0.159, 0.014, gem, 'lit')
    b.orb(v(0, 0.626), v(0.094, 0.067, 0.094), brass)
    b.ring(v(0, 0.724), 0.066, 0.019, metal)
    b.jewel(v(0, 0.373), v(0.062, 0.087, 0.062), gem, 'lit')
  }
  if (index === 5) {
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9
      leaf(
        b,
        v(0, 0.46),
        v(0.204 * cos(a), 0.478 + 0.22 * sin(a), 0.14 * sin(a * 3)),
        0.076,
        j % 2 ? armor : cloth,
      )
    }
    b.orb(v(0, 0.48, 0.068), v(0.115, 0.123, 0.076), gem, 'lit')
    b.ring(v(0, 0.48, 0.099), 0.113, 0.016, metal)
  }
  if (index === 7) {
    b.jewel(v(0, 0.492), v(0.181, 0.243, 0.18), gem, 'lit')
    for (let i = 0; i < 4; i++)
      b.ring(
        v(0, 0.489),
        0.185,
        0.015,
        i % 2 ? armor : metal,
        'gilded',
        new T.Euler(i === 1 ? PI / 2 : 0, (i * PI) / 4),
      )
    b.jewel(v(0, 0.491, 0.165), v(0.055, 0.089, 0.062), armor)
  }
  if (index === 8) {
    crest(b, v(0, 0.546), 0.163, metal, gem, 12)
    b.ring(v(0, 0.546), 0.097, 0.012, gem, 'lit')
    b.orb(v(0, 0.546, 0.057), v(0.111, 0.061, 0.038), 0xfff6da)
    b.orb(v(0, 0.546, 0.09), v(0.041, 0.049, 0.017), voidInk)
    b.jewel(v(0.008, 0.555, 0.108), v(0.019, 0.027, 0.01), light, 'lit')
  }
}
