// The renderer reads fixed-size arrays directly from linear memory. No
// allocation is needed when advancing the simulation or orbiting the camera.
const pi = Math.PI
const nodes = new StaticArray<f32>(9 * 4)
const view = new StaticArray<f32>(9)
const segments = 32
const pathCount = 32
const links = new StaticArray<f32>(pathCount * (segments + 1) * 3)
const motes = new StaticArray<f32>(pathCount * 4 * 3)
const wedges = 48
const layers = 7
const rock = new StaticArray<f32>(wedges * layers * 4)
export function nodeBuffer(): usize {
  return changetype<usize>(nodes)
}
export function cameraBuffer(): usize {
  return changetype<usize>(view)
}
export function pathBuffer(): usize {
  return changetype<usize>(links)
}
export function lightBuffer(): usize {
  return changetype<usize>(motes)
}
export function rockBuffer(): usize {
  return changetype<usize>(rock)
}
export function pathSegments(): i32 {
  return segments
}
export function rockWedges(): i32 {
  return wedges
}
export function rockLayers(): i32 {
  return layers
}

// Four mutually orthogonal vectors in R⁴, then their negatives. The two
// perpendicular planes turn at different rates before W perspective.
// Compress vertical distance for an oblique view of all eight vertices.
export function layout(degrees: f64): void {
  const t = (degrees * pi) / 180
  for (let i = 0; i < 8; ++i) {
    const a = (f64(i) * pi) / 4 - pi / 2
    const s = 1.0 / (1.0 + 0.056 * Math.cos(3 * a - 2 * t))
    const j = 4 * i
    nodes[j] = f32(10.5 * Math.cos(a + t) * s)
    nodes[j + 1] = f32(1.12 * Math.sin(3 * a - 2 * t) * s)
    nodes[j + 2] = f32(10.5 * Math.sin(a + t) * s)
    nodes[j + 3] = f32(s)
  }
  nodes[35] = 1
  // First eight paths meet at the Self. The other 24 are the edges
  // of the 16-cell. Arch them below the islands for legibility.
  for (let k = 0; k < pathCount; k++) {
    const start = k % 8
    const a = 4 * start
    const b = k < 8 ? 32 : 4 * ((start + k / 8) % 8)
    const drop = k < 8 ? 0.95 : 1.1 + 0.62 * f64(k / 8)
    for (let j = 0; j <= segments; ++j) {
      const t = f64(j) / segments
      const base = (k * (segments + 1) + j) * 3
      for (let axis = 0; axis < 3; ++axis) {
        let pos = nodes[a + axis] * (1.0 - t) + nodes[b + axis] * t
        if (axis == 1) pos -= 0.32 + 4 * drop * t * (1.0 - t)
        links[base + axis] = f32(pos)
      }
    }
  }
}

// Interpolate traversing lights along the very same 3D polylines.
export function illuminate(seconds: f64): void {
  for (let k = 0; k < pathCount; ++k) {
    const dir = k % 2 == 0 ? 1.0 : -1.0
    const speed = 0.038 + 0.0023 * f64(k % 11)
    for (let i = 0; i < 4; ++i) {
      const phase = k * 0.5326 + i * 0.25 + dir * speed * seconds
      const f = (phase - Math.floor(phase)) * segments
      const j = i32(f)
      const mix = f32(f - j)
      const base = (k * (segments + 1) + j) * 3
      for (let a = 0; a < 3; ++a) {
        motes[(k * 4 + i) * 3 + a] = links[base + a] * (1 - mix) + links[base + 3 + a] * mix
      }
    }
  }
}

let yaw: f64 = 0
let pitch: f64 = 0
let distance: f64 = 0
let x: f64 = 0
let y: f64 = 0
let z: f64 = 0
function approach(from: f64, to: f64, alpha: f64): f64 {
  return Math.abs(to - from) < 0.0001 ? to : from + (to - from) * alpha
}

// Camera integrator. Smoothly moves the eye and its pivot in world units.
// dt < 0 snaps to a pose (initial layout and reduced motion).
export function orbit(
  azimuth: f64,
  elevation: f64,
  radius: f64,
  tx: f64,
  ty: f64,
  tz: f64,
  dt: f64,
  response: f64,
): bool {
  const alpha = dt < 0 ? 1.0 : 1 - Math.exp(-dt * response)
  yaw = approach(yaw, azimuth, alpha)
  pitch = approach(pitch, elevation, alpha)
  distance = approach(distance, radius, alpha)
  x = approach(x, tx, alpha)
  y = approach(y, ty, alpha)
  z = approach(z, tz, alpha)
  const span = distance * Math.cos(pitch)
  view[0] = f32(x + span * Math.sin(yaw))
  view[1] = f32(y + distance * Math.sin(pitch))
  view[2] = f32(z + span * Math.cos(yaw))
  view[3] = f32(x)
  view[4] = f32(y)
  view[5] = f32(z)
  view[6] = f32(yaw)
  view[7] = f32(pitch)
  view[8] = f32(distance)
  return yaw != azimuth || pitch != elevation || distance != radius || x != tx || y != ty || z != tz
}

let seed: u32 = 0
function random(): f64 {
  seed = seed * 1664525 + 1013904223
  return f64(seed) / 4294967296.0
}

// Irregular, radially tessellated cliffs. Reuse each fracture through
// several strata to keep a single geological silhouette. W holds occlusion.
export function crag(island: i32): void {
  seed = 1237 + island * 991
  for (let j = 0; j < wedges; ++j) {
    const angle = ((j + random() * 0.42) * 2 * pi) / wedges
    const shard = random()
    const radius = 1.61 + 0.26 * shard + 0.13 * Math.cos(angle * 5 + island)
    const fracture = 0.25 + 0.75 * random()
    for (let l = 0; l < layers; ++l) {
      let r = radius + 0.13 * random()
      let h = 0.0
      let shade = 0.5
      switch (l) {
        case 0:
          r = 0
          break
        case 1:
          r *= 0.86
          h = 0.05 * random()
          shade = 0.97
          break
        case 2:
          h = -0.12 * random()
          shade = 0.65
          break
        case 3:
          r *= 1.01
          h = -0.3 - 0.18 * fracture
          break
        case 4:
          r *= 0.79
          h = -0.7 - 0.39 * fracture
          shade = 0.35
          break
        case 5:
          r *= 0.38 + 0.22 * fracture
          h = -1.03 - 1.33 * fracture
          shade = 0.21
          break
        case 6:
          r = 0
          h = -2.95
          shade = 0.09
          break
      }
      const offset = (l * wedges + j) * 4
      rock[offset] = f32(Math.cos(angle) * r)
      rock[offset + 1] = f32(h)
      rock[offset + 2] = f32(Math.sin(angle) * r)
      rock[offset + 3] = f32(shade * (0.7 + 0.4 * random()))
    }
  }
}

// Local right/forward/vertical flight controls. Integrate a damped velocity
// in world coordinates and keep the viewer outside each rocky platform.
let px: f64 = 0,
  py: f64 = 0,
  pz: f64 = 0
let vx: f64 = 0,
  vy: f64 = 0,
  vz: f64 = 0
export function launch(): void {
  px = 4.2
  py = 3.35
  pz = 6
  vx = 0
  vy = 0
  vz = 0
}

function clamp(value: f64, low: f64, high: f64): f64 {
  return Math.min(high, Math.max(low, value))
}

export function fly(azimuth: f64, elevation: f64, right: f64, climb: f64, forward: f64, dt: f64): bool {
  const dx = Math.sin(azimuth) * Math.cos(elevation)
  const dy = Math.sin(elevation)
  const dz = Math.cos(azimuth) * Math.cos(elevation)
  const gain = 6.4 / Math.max(1, Math.sqrt(right * right + climb * climb + forward * forward))
  const ease = 1 - Math.exp(-dt * 8)
  vx = approach(vx, gain * (Math.cos(azimuth) * right - dx * forward), ease)
  vy = approach(vy, gain * (climb - dy * forward), ease)
  vz = approach(vz, gain * (-Math.sin(azimuth) * right - dz * forward), ease)
  px += vx * dt
  py += vy * dt
  pz += vz * dt
  py = clamp(py, -5.1, 14)
  const border = Math.sqrt(px * px + pz * pz)
  if (border > 23) {
    px *= 23 / border
    pz *= 23 / border
  }
  for (let i = 0; i < 9; i++) {
    const ox = nodes[i * 4],
      oy = nodes[i * 4 + 1],
      oz = nodes[i * 4 + 2]
    const size: f64 = i == 8 ? 1.26 : nodes[i * 4 + 3]
    // Rounded bounds around the narrow projecting terrace. Keep flight
    // at eye level clear of the figures and the overhanging floor.
    const edgeX = px - clamp(px, ox - size * 1.23, ox + size * 1.23)
    const edgeY = py - clamp(py, oy + 0.045 * size, oy + 0.97 * size)
    const edgeZ = pz - oz - size * 2.04
    const edge = Math.sqrt(edgeX * edgeX + edgeY * edgeY + edgeZ * edgeZ)
    if (edge < 1.17 * size && edge > 0) {
      const push = (1.17 * size) / edge - 1
      px += edgeX * push
      py += edgeY * push
      pz += edgeZ * push
    }
    const h = clamp(py, oy - 0.62 * size, oy + 1.66 * size)
    const ax = px - ox,
      ay = py - h,
      az = pz - oz
    const r = Math.sqrt(ax * ax + ay * ay + az * az)
    if (r < 2.18 * size && r > 0) {
      const push = (2.18 * size) / r - 1
      px += ax * push
      py += ay * push
      pz += az * push
    }
  }
  const moving = orbit(azimuth, elevation, 1, px - dx, py - dy, pz - dz, dt, 24)
  return moving || Math.abs(vx) + Math.abs(vy) + Math.abs(vz) > 0.0002
}

export { startDuels, duelBuffer, cueBuffer, cueCapacity, duelStep } from './duels'
