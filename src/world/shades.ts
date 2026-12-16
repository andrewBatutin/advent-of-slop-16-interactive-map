import * as T from 'three'
import { encounters } from '../encounters'
import { Workshop, v, gold, brass, tau, PI, cos, sin } from './craft'
import { Rig, type Joint, fang, tilt, voidInk, leaf, silver } from './rig'
import { keeper } from './keepers'

const bone = 0xeee2c7,
  soot = 0x231934,
  violet = 0x6c4a98
const sides = [-1, 1]

export function shade(index: number) {
  if (index === 2) return keeper(2, true)
  const rig = new Rig(index * 2 + 1)
  const { dark, ember } = encounters[index]!
  const body = rig.joint(rig.skeleton)
  const b = body.art
  const eye = (art: Workshop, at: T.Vector3, s: number) => {
    const scale = v(s, s * 0.74, s * 0.66)
    art.orb(at, scale.clone().multiplyScalar(1.45), voidInk, 'matte', tilt(-0.28))
    art.orb(at.clone().add(v(s * 0.34, 0, Math.sign(at.z) * s * 0.38)), scale, ember, 'lit', tilt(-0.28))
    art.jewel(
      at.clone().add(v(s * 0.79, 0.024 * s, Math.sign(at.z) * s * 0.81)),
      v(0.19 * s, 0.58 * s, 0.19 * s),
      voidInk,
    )
  }

  if (index === 0) {
    // A raven trails ink and a broken chain of memories.
    b.orb(v(), v(0.287, 0.334, 0.223), dark, 'gilded', tilt(-0.45))
    for (let i = -2; i <= 2; i++) {
      leaf(b, v(-0.05, -0.09, i * 0.028), v(-0.699, -0.36 + 0.061 * i, 0.118 * i), 0.09, i % 2 ? voidInk : violet)
    }
    const skull = rig.joint(body, 0.143, 0.21)
    const h = skull.art
    h.orb(v(), v(0.241, 0.218, 0.212), dark)
    h.orb(v(-0.044, 0.063), v(0.21, 0.186, 0.19), soot)
    fang(h, v(0.155, 0.012), v(0.495, -0.054), 0.119, brass)
    const jaw = rig.joint(skull, 0.132, -0.065)
    fang(jaw.art, v(), v(0.321, -0.02), 0.075, gold)
    for (const side of sides) {
      eye(h, v(0.151, 0.056, 0.159 * side), 0.063)
      fang(h, v(0.146, 0.119, 0.147 * side), v(-0.205, 0.316, 0.198 * side), 0.072, violet)
      fang(h, v(0.062, 0.127, 0.147 * side), v(-0.361, 0.179, 0.196 * side), 0.063, soot)
      b.rod(v(0.015, -0.1, 0.098 * side), v(-0.021, -0.338, 0.138 * side), 0.044, brass)
      for (let j = -1; j <= 1; j++)
        fang(b, v(-0.026, -0.329, 0.139 * side), v(0.154, -0.46, 0.143 * side + 0.046 * j), 0.034, gold)
    }
    b.ring(v(0.229, 0.026, 0.099), 0.072, 0.014, brass)
    b.ring(v(0.25, -0.068, 0.094), 0.056, 0.014, gold)
    b.jewel(v(0.227, -0.19, 0.11), v(0.046, 0.104, 0.052), ember, 'lit')
    const wings = sides.map((s) => {
      const wing = rig.joint(body, 0, 0.056, s * 0.142)
      for (let i = 0; i < 8; i++) {
        const a = i * 0.178 - 0.62
        const tip = v(-0.74 * cos(a), 0.77 * sin(a), s * (0.46 + 0.15 * cos(a)))
        leaf(wing.art, v(0.097, 0), tip, 0.096, i % 2 ? dark : 0x53406e)
        leaf(wing.art, v(0.085, 0, 0.035 * s), tip.clone().multiplyScalar(0.68), 0.089, voidInk)
        wing.art.jewel(tip, v(0.027, 0.041, 0.027), ember, 'lit')
      }
      return wing
    })
    rig.animate = (p) => {
      body.position.set(
        0.074 * p.reach,
        0.681 + 0.068 * p.breathe + 0.16 * p.wind + 0.124 * p.cast - 0.162 * p.reach,
        0,
      )
      body.rotation.z = 0.17 * p.cast - 0.35 * p.reach
      skull.rotation.z = 0.35 * p.wind - 0.35 * p.reach + 0.187 * p.cast
      jaw.rotation.z = -0.07 - 0.48 * (p.reach + p.cast + p.win)
      wings.forEach(
        (w, i) => (w.rotation.x = (i ? 1 : -1) * (0.55 * sin(9 * p.time) - 0.62 * p.wind - 0.3 * p.guard)),
      )
    }
  }

  if (index === 1 || index === 7) {
    // A low, blue glass scorpion and a high, many-eyed crystal spider.
    const spider = index === 7
    const shell = spider ? 0x7b426a : 0x3587a0
    b.orb(v(-0.119, 0.048), v(0.344, 0.249, 0.27), dark)
    b.orb(v(0.181, 0), v(0.241, 0.195, 0.233), shell)
    if (spider) {
      b.orb(v(-0.204, 0.169), v(0.283, 0.289, 0.26), dark)
      for (let i = 0; i < 9; i++) {
        const a = (i * tau) / 9
        const tip = v(-0.206 - 0.32 * sin(a), 0.355 + 0.355 * cos(a), 0.212 * sin(2 * a))
        leaf(b, v(-0.158, 0.096), tip, 0.103, i % 2 ? shell : 0xb46ca5)
        b.jewel(tip, v(0.021, 0.07, 0.03), ember, 'lit')
      }
    } else {
      for (let i = 0; i < 4; i++) {
        b.orb(v(-0.32 + 0.127 * i, 0.136), v(0.112, 0.18, 0.281), i % 2 ? shell : dark)
        b.jewel(v(-0.32 + 0.127 * i, 0.326, 0), v(0.064, 0.133, 0.074), ember, 'lit')
      }
    }
    const claws: Joint[] = []
    for (const s of sides) {
      eye(b, v(0.328, 0.085, s * 0.144), 0.074)
      if (spider) {
        eye(b, v(0.275, 0.046, 0.208 * s), 0.039)
        eye(b, v(0.323, 0.152, 0.071 * s), 0.038)
      }
      const claw = rig.joint(body, 0.185, 0.014, s * (spider ? 0.112 : 0.227))
      claws.push(claw)
      const a = claw.art
      if (spider) {
        fang(a, v(0.104, 0), v(0.27, -0.086), 0.068, bone, 0.033)
        fang(a, v(0.27, -0.086), v(0.221, -0.25), 0.036, bone)
      } else {
        a.rod(v(), v(0.186, 0, 0.159 * s), 0.065, shell, 'gilded', 0.108)
        a.orb(v(0.292, 0, 0.196 * s), v(0.179, 0.145, 0.134), dark)
        for (const y of sides) {
          fang(a, v(0.346, 0.065 * y, 0.186 * s), v(0.574, 0.051 * y, 0.157 * s), 0.093, shell)
          fang(a, v(0.341, 0.031 * y, 0.196 * s), v(0.534, 0.032 * y, 0.157 * s), 0.034, ember)
        }
      }
    }
    const legs: Joint[] = []
    for (let i = 0; i < (spider ? 4 : 3); i++)
      for (const s of sides) {
        const x = i - (spider ? 1.5 : 1)
        const leg = rig.joint(body, 0.103 * x - 0.075, -0.046, s * 0.149)
        legs.push(leg)
        const knee = v(0.175 * x, spider ? 0.193 : 0.106, 0.284 * s)
        const toe = v(0.302 * x, spider ? -0.348 : -0.262, s * 0.413)
        fang(leg.art, v(), knee, 0.044, dark, 0.069)
        fang(leg.art, knee, toe, 0.077, shell)
        leg.art.jewel(knee, v(0.071, 0.083, 0.078), spider ? ember : gold, spider ? 'lit' : 'gilded')
      }
    const tail = rig.joint(body, -0.346, 0.056)
    if (!spider) {
      const chain = [v(), v(-0.199, 0.138), v(-0.279, 0.344), v(-0.226, 0.58), v(-0.064, 0.711), v(0.112, 0.737)]
      for (let i = 1; i < chain.length; i++) {
        const tip = chain[i]!
        tail.art.rod(chain[i - 1]!, tip, 0.097, dark, 'gilded', 0.066)
        tail.art.orb(tip, v(0.104, 0.11, 0.105), shell)
        tail.art.jewel(tip.clone().add(v(0, 0, 0.1)), v(0.034, 0.044, 0.02), gold)
      }
      leaf(tail.art, v(0.088, 0.743), v(0.451, 0.622), 0.137, gold)
      fang(tail.art, v(0.391, 0.662), v(0.469, 0.422), 0.067, ember)
    }
    rig.animate = (p) => {
      body.position.y = (spider ? 0.407 : 0.311) + 0.023 * p.breathe + 0.082 * p.wind - 0.05 * p.reach
      body.rotation.z = 0.086 * p.wind - 0.076 * p.reach
      legs.forEach((leg, i) => {
        leg.rotation.z = (0.071 * sin(p.time * 9 + i * 1.63) + 0.28 * p.stride) * (i % 2 ? 1 : -1)
        leg.rotation.x = (i % 2 ? 1 : -1) * (0.079 * sin(p.time * 8.14 + i) + 0.51 * p.leap)
      })
      claws.forEach(
        (c, i) =>
          (c.rotation.y =
            (i ? 1 : -1) * (-0.41 * p.wind + 0.59 * p.reach + 0.76 * p.guard + 0.11 * sin(p.time * 7))),
      )
      tail.rotation.z = 0.15 * sin(p.time * 5.1) + 0.31 * p.wind - 0.74 * p.reach - 0.38 * p.cast
    }
  }

  if (index === 3) {
    // Three heads share the coil, with staggered neck and jaw motion.
    for (let j = 0; j < 3; j++) {
      const r = 0.347 - 0.063 * j
      b.add(
        new T.TorusGeometry(r, 0.096, 7, 22),
        j % 2 ? dark : 0xa84763,
        'gilded',
        v(-0.085 * j, 0.098 + 0.12 * j),
        v(1, 1, 1),
        new T.Euler(PI / 2, 0, 0.068 * j),
      )
    }
    const necks: Joint[] = [],
      skulls: Joint[] = []
    for (let j = -1; j <= 1; j++) {
      const trunk = rig.joint(body, -0.101, 0.226, j * 0.122)
      necks.push(trunk)
      const tip = v(0.234 - j * 0.157, j === 0 ? 0.826 : 0.523, j * 0.218)
      const turn = v(-0.212, tip.y * 0.528, tip.z * 0.714)
      trunk.art.tube([v(), turn, tip], 0.098, dark, 'gilded', 13, 8)
      trunk.art.tube(
        [v(0.074, 0), turn.clone().add(v(0.081, 0)), tip.clone().add(v(0.061, -0.103))],
        0.047,
        0xe59763,
        'gilded',
        10,
        5,
      )
      for (let k = 0; k < 3; k++)
        fang(
          trunk.art,
          turn.clone().add(v(-0.047, -0.104 + 0.115 * k)),
          turn.clone().add(v(-0.219, 0.124 * k)),
          0.046,
          brass,
        )
      const head = rig.joint(trunk, tip.x, tip.y, tip.z)
      skulls.push(head)
      head.art.orb(v(0.06, 0), v(0.221, 0.139, 0.151), 0xa04460)
      head.art.orb(v(0.105, -0.055), v(0.194, 0.057, 0.134), voidInk)
      head.art.orb(v(0.104, -0.117), v(0.181, 0.034, 0.087), brass)
      for (const side of sides) {
        eye(head.art, v(0.14, 0.063, 0.104 * side), 0.048)
        fang(head.art, v(0.217, -0.034, 0.074 * side), v(0.239, -0.148, 0.079 * side), 0.027, bone)
        fang(head.art, v(-0.021, 0.083, 0.082 * side), v(-0.19, 0.233, 0.1 * side), 0.052, gold)
      }
      head.art.jewel(v(0.28, -0.058), v(0.174, 0.013, 0.023), ember, 'lit')
    }
    rig.animate = (p) =>
      necks.forEach((neck, i) => {
        neck.rotation.z =
          sin(p.time * 4 + i * 1.8) * 0.197 + 0.221 * p.wind - p.reach * (i === 1 ? 0.795 : 0.488) + 0.24 * p.guard
        neck.rotation.x = 0.14 * cos(p.time * 3 + i * 1.1)
        skulls[i]!.rotation.z = -0.72 * neck.rotation.z + 0.312 * p.cast
      })
  }

  if (index === 4 || index === 8) {
    // A shrouded skull and the two faces of a single split crown.
    const split = index === 8
    const sash = split ? 0x832952 : 0x246071
    b.orb(v(), v(0.259, 0.246, 0.205), dark)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      const tip = v(-0.13 + 0.275 * cos(a), -0.493 + 0.146 * sin(3 * a), 0.253 * sin(a))
      fang(b, v(0.13 * cos(a), 0, 0.118 * sin(a)), tip, 0.127, i % 3 === 0 ? sash : soot)
      b.jewel(tip, v(0.019, 0.043, 0.022), ember, 'lit')
    }
    const masks: Joint[] = []
    for (const s of split ? sides : [0]) {
      const skull = rig.joint(body, 0.122 - s * 0.141, 0.302, s * 0.171)
      masks.push(skull)
      const h = skull.art
      const enamel = s > 0 ? 0xddad77 : split ? 0x725793 : bone
      h.orb(v(-0.071, 0.031), v(0.248, 0.278, 0.236), soot, 'matte')
      h.orb(v(0.091, 0.025), v(0.19, 0.189, 0.198), enamel)
      h.orb(v(0.202, -0.033), v(0.106, 0.165, 0.126), enamel)
      if (!split) {
        fang(h, v(-0.115, 0.169), v(-0.341, 0.355), 0.157, dark)
        for (let i = -2; i <= 2; i++) h.box(v(0.273, -0.141, i * 0.031), v(0.044, 0.076, 0.025), bone)
        h.jewel(v(0.296, -0.084), v(0.017, 0.043, 0.035), voidInk)
      } else {
        h.pillar(v(0, 0.181), 0.226, 0.236, 0.102, brass, 'gilded', 8)
        for (let j = 0; j < 6; j++) {
          const a = (j * PI) / 3
          fang(
            h,
            v(0.176 * cos(a), 0.201, 0.173 * sin(a)),
            v(0.265 * cos(a), 0.441 + 0.061 * sin(5 * a), 0.26 * sin(a)),
            0.062,
            s > 0 ? gold : violet,
          )
        }
        h.box(v(0.282, -0.119), v(0.024, 0.013, 0.131), voidInk)
      }
      for (const side of sides) {
        eye(h, v(0.219, 0.016, 0.123 * side), 0.069)
        if (!split) leaf(h, v(0, 0.204, 0.124 * side), v(-0.035, -0.341, 0.32 * side), 0.167, dark)
      }
    }
    b.jewel(v(0.218, 0.03), v(0.092, 0.151, 0.115), ember, 'lit')
    const arms = sides.map((s) => {
      const arm = rig.joint(body, -0.029, 0.083, s * 0.174)
      const a = arm.art
      a.rod(v(), v(0.273, -0.089, s * 0.179), 0.117, soot, 'matte', 0.157)
      a.orb(v(0, -0.038), v(0.166, 0.143, 0.163), sash)
      fang(a, v(-0.021, 0.025), v(-0.238, 0.194, s * 0.186), 0.08, split ? brass : dark)
      a.orb(v(0.298, -0.062, s * 0.185), v(0.09, 0.112, 0.086), split ? gold : bone)
      for (let j = -1; j <= 1; j++) {
        const base = v(0.34, -0.051 + 0.05 * j, s * 0.186)
        const end = v(0.54 + 0.03 * j, 0.011 + 0.095 * j, s * 0.208)
        fang(a, base, end, 0.038, split ? gold : bone)
      }
      if (split) {
        const orb = v(0.415, 0.201, 0.156 * s)
        a.ring(orb, 0.115, 0.016, s > 0 ? gold : silver)
        a.jewel(orb, v(0.077, 0.173, 0.064), s > 0 ? ember : 0x9e8bff, 'lit')
      }
      return arm
    })
    rig.animate = (p) => {
      body.position.y = 0.632 + 0.065 * p.breathe + 0.084 * p.wind - 0.148 * p.reach
      body.rotation.z = 0.063 * p.breathe + 0.25 * p.wind - 0.14 * p.reach
      masks.forEach((skull, i) => {
        skull.rotation.y = split ? (i ? 1 : -1) * (-0.362 + 0.106 * sin(p.time * 3)) : 0
        skull.position.y = 0.296 + 0.052 * sin(3.8 * p.time + PI * i) + (split && i === 0 ? 0.037 : 0)
        skull.rotation.z = -0.15 + 0.21 * p.cast + 0.132 * p.win
      })
      arms.forEach(
        (arm, i) =>
          (arm.rotation.z =
            -0.156 +
            0.188 * sin(3 * p.time + i * 2) +
            0.991 * p.wind +
            0.46 * p.cast -
            0.21 * p.reach +
            0.77 * p.guard),
      )
    }
  }
  if (index === 5) {
    // Thorn-backed hound. Its body crouches while the forelegs gather.
    const wood = 0x805147
    b.orb(v(), v(0.444, 0.226, 0.222), dark, 'matte')
    for (let i = 0; i < 8; i++) {
      const x = -0.37 + 0.102 * i
      const tip = v(x - 0.164, 0.35 + 0.143 * cos(i * 2))
      fang(b, v(x, 0.103), tip, 0.081, wood)
      leaf(
        b,
        tip.clone().add(v(0.028, -0.06)),
        tip.clone().add(v(-0.167, 0.066)),
        0.047,
        i % 2 ? 0x728449 : ember,
        i % 2 === 0,
      )
    }
    const head = rig.joint(body, 0.311, 0.177)
    const h = head.art
    h.orb(v(), v(0.252, 0.234, 0.238), wood)
    h.orb(v(0.173, -0.031), v(0.228, 0.121, 0.161), dark)
    h.orb(v(0.347, 0.011), v(0.081, 0.053, 0.104), voidInk)
    const jaw = rig.joint(head, 0.073, -0.108)
    jaw.art.rod(v(), v(0.251, -0.043), 0.086, wood, 'matte', 0.056)
    for (const s of sides) {
      fang(h, v(0, 0.067, 0.129 * s), v(-0.144, 0.429, 0.25 * s), 0.127, dark)
      eye(h, v(0.146, 0.043, s * 0.173), 0.078)
      fang(h, v(0.269, -0.072, 0.087 * s), v(0.297, -0.21, 0.079 * s), 0.039, bone)
      for (let j = 0; j < 4; j++) {
        const p = v(-0.073 - j * 0.068, 0.152 - j * 0.046, s * 0.167)
        leaf(h, p, p.clone().add(v(-0.209, -0.227, s * 0.124)), 0.077, j % 2 ? wood : brass)
      }
    }
    const tail = rig.joint(body, -0.287, 0.009)
    tail.art.tube([v(), v(-0.19, 0.071), v(-0.309, 0.318), v(-0.397, 0.451)], 0.059, wood, 'matte', 11, 6)
    for (const s of sides) leaf(tail.art, v(-0.314, 0.303), v(-0.37 + 0.099 * s, 0.568), 0.061, 0x879642)
    const legs: Joint[] = []
    for (const s of sides)
      for (const j of sides) {
        const leg = rig.joint(body, j * 0.254, -0.021, s * 0.145)
        legs.push(leg)
        const knee = v(0.121 * j, -0.187)
        const foot = v(0.049 * j, -0.388)
        fang(leg.art, v(), knee, 0.122, wood, 0.073)
        fang(leg.art, knee, foot, 0.078, dark, 0.041)
        leg.art.orb(foot, v(0.123, 0.076, 0.081), wood)
        for (let n = -1; n <= 1; n++)
          fang(
            leg.art,
            foot.clone().add(v(0.021, 0, n * 0.025)),
            foot.clone().add(v(0.175, -0.05, n * 0.044)),
            0.028,
            bone,
          )
      }
    rig.animate = (p) => {
      body.position.y = 0.471 + 0.021 * p.breathe - 0.092 * p.wind + 0.092 * p.reach
      body.rotation.z = 0.176 * p.cast + 0.126 * p.reach
      tail.rotation.z = sin(6 * p.time) * 0.261 - 0.491 * p.leap
      head.rotation.z = -0.094 + 0.089 * p.breathe + 0.631 * p.cast + 0.22 * p.wind
      jaw.rotation.z = -0.126 - 0.527 * (p.wind + p.cast + p.reach)
      legs.forEach((l, i) => (l.rotation.z = [1, -1, -1, 1][i]! * p.stride * 0.48 + 0.337 * p.reach))
    }
  }
  if (index === 6) {
    // A flying eclipse. Membranes and ribs share the same wing joints.
    b.orb(v(), v(0.294, 0.318, 0.302), soot)
    b.ring(v(), 0.343, 0.026, ember, 'lit')
    b.ring(v(), 0.396, 0.012, gold)
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14
      fang(b, v(0.321 * cos(a), 0.321 * sin(a)), v(0.469 * cos(a), 0.469 * sin(a)), 0.037, dark)
    }
    b.orb(v(0.212, 0.026), v(0.135, 0.162, 0.244), ember, 'lit')
    b.orb(v(0.289, 0.033), v(0.069, 0.135, 0.121), voidInk)
    b.jewel(v(0.35, 0.036), v(0.031, 0.095, 0.038), 0xffcaff, 'lit')
    for (const s of sides) {
      fang(b, v(0.141, 0.143, s * 0.159), v(0.057, 0.414, s * 0.178), 0.097, dark)
      fang(b, v(0.219, -0.1, s * 0.114), v(0.269, -0.262, s * 0.094), 0.053, bone)
    }
    const wings = sides.map((s) => {
      const wing = rig.joint(body, -0.088, 0.024, s * 0.187)
      const top = v(-0.371, 0.427, s * 0.441)
      const points = [
        v(-0.843, 0.138, s * 0.774),
        v(-0.679, -0.203, 0.651 * s),
        v(-0.416, -0.389, 0.509 * s),
        v(-0.198, -0.332, 0.305 * s),
        v(),
      ]
      const geo = new T.BufferGeometry()
      const positions: number[] = []
      for (let i = 0; i < 4; i++) {
        const start = points[i]!,
          end = points[i + 1]!
        const mid = start.clone().lerp(end, 0.5).lerp(top, 0.21)
        positions.push(
          ...top.toArray(),
          ...start.toArray(),
          ...mid.toArray(),
          ...top.toArray(),
          ...mid.toArray(),
          ...end.toArray(),
        )
        fang(wing.art, top, start, 0.046, violet)
        wing.art.jewel(start, v(0.033, 0.062, 0.035), ember, 'lit')
      }
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geo.computeVertexNormals()
      wing.art.add(geo, dark, 'matte')
      wing.art.rod(v(), top, 0.061, violet)
      fang(wing.art, top, top.clone().add(v(0.059, 0.17)), 0.061, gold)
      return wing
    })
    rig.animate = (p) => {
      body.position.set(0.147 * p.reach, 0.675 + 0.095 * sin(6.9 * p.time) + 0.13 * p.cast - 0.184 * p.reach, 0)
      body.rotation.z = 0.24 * p.wind - 0.382 * p.reach + 0.086 * p.breathe
      wings.forEach((w, i) => {
        w.rotation.x = (i ? 1 : -1) * (0.529 * sin(6.9 * p.time) - 0.13 - 0.29 * p.cast)
        w.rotation.y = (i ? 1 : -1) * (0.474 * p.guard - 0.321 * p.wind)
      })
    }
  }
  rig.finish(ember)
  return rig
}
