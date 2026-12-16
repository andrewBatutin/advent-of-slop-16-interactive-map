import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const binary = await readFile(new URL('../src/world/atlas.wasm', import.meta.url))
const { instance } = await WebAssembly.instantiate(binary, {
  env: {
    abort() {
      throw new Error('Wasm aborted')
    },
  },
})
const engine = instance.exports
function floats(addr, count) {
  return new Float32Array(engine.memory.buffer, addr, count)
}
const vertices = floats(engine.nodeBuffer(), 9 * 4)
const view = floats(engine.cameraBuffer(), 9)
const segments = engine.pathSegments()
const links = floats(engine.pathBuffer(), 32 * (segments + 1) * 3)
const lights = floats(engine.lightBuffer(), 32 * 4 * 3)
const stone = floats(engine.rockBuffer(), engine.rockWedges() * engine.rockLayers() * 4)
function near(a, b, tolerance = 1e-4) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} differs from ${b}`)
}

engine.layout(0)
const initial = vertices.slice()
for (let degrees = 0; degrees <= 360; degrees++) {
  engine.layout(degrees)
  assert.ok(vertices.every(Number.isFinite))
  for (let i = 0; i < 8; i++) {
    const [x, y, z, s] = vertices.subarray(i * 4, i * 4 + 4)
    near(Math.hypot(x, z) / s, 10.5)
    assert.ok(Math.abs(y / s) < 1.121)
    const opposite = ((i + 4) % 8) * 4
    for (let j = 0; j < 3; j++) near(vertices[opposite + j] / vertices[opposite + 3], -vertices[4 * i + j] / s)
  }
  for (let i = 0; i < 32; i++) {
    const a = i % 8
    const b = i < 8 ? 8 : (a + Math.floor(i / 8)) % 8
    for (const j of [0, 1, 2]) {
      const start = i * (segments + 1) * 3 + j
      near(links[start], vertices[a * 4 + j] - (j === 1 ? 0.32 : 0))
      near(links[start + segments * 3], vertices[b * 4 + j] - (j === 1 ? 0.32 : 0))
    }
  }
  engine.illuminate(degrees * 1000)
  assert.ok(lights.every((value) => Number.isFinite(value) && Math.abs(value) < 13))
}
initial.forEach((value, i) => near(vertices[i], value))
assert.deepEqual([...vertices.subarray(32)], [0, 0, 0, 1])
for (let i = 0; i < 9; i++) {
  engine.crag(i)
  assert.ok(stone.every(Number.isFinite))
  const before = stone.slice()
  engine.crag(i + 1)
  assert.notDeepEqual(before, stone)
  engine.crag(i)
  assert.deepEqual(before, stone)
}
engine.orbit(0, 0, 12, 2, 5, 1, -1, 10)
assert.deepEqual([...view.subarray(0, 6)], [2, 5, 13, 2, 5, 1])
for (let i = 0; i < 500; i++) engine.orbit(Math.PI / 2, 0, 3, 0, 0, 0, 1 / 60, 8)
near(view[0], 3)
near(view[2], 0)
engine.launch()
for (let i = 0; i < 1000; i++) engine.fly(0.611, 0.15, 0, 0, 1, 1 / 60)
assert.ok(view.every(Number.isFinite))
assert.ok(Math.hypot(view[0], view[2]) > 2, 'Flight entered the central platform')
for (let i = 0; i < 700; i++) engine.fly(1, 0.5, 1, 1, 0, 1 / 30)
assert.ok(Math.hypot(view[0], view[2]) < 23.001 && view[1] <= 14.01)
console.log('Wasm verified: 361 rotations, 32 paths, terrain, camera and flight bounds')

// Exercise the public float layout consumed by the WebGL rigs, including
// the transient event stream. No DOM, wall clock or rendering required.
function simulation(kernel) {
  kernel.startDuels()
  const buffer = kernel.memory.buffer
  const actors = new Float32Array(buffer, kernel.duelBuffer(), 18 * 10)
  const events = new Float32Array(buffer, kernel.cueBuffer(), kernel.cueCapacity() * 4)
  return { actors, events, buffer }
}
const { actors, events, buffer } = simulation(engine)
const twin = (
  await WebAssembly.instantiate(binary, {
    env: {
      abort() {
        assert.fail('Wasm aborted')
      },
    },
  })
).instance.exports
const replay = simulation(twin)
// Uneven rendering cadences must land on identical simulation frames.
for (let i = 0; i < 100; i++) {
  engine.duelStep(0.1)
  twin.duelStep(0.033)
  twin.duelStep(0.067)
}
assert.deepEqual(actors, replay.actors)
const moves = Array.from({ length: 18 }, () => new Set())
const signals = Array.from({ length: 9 }, () => new Set())
const lastWin = Array(9).fill(0)
const winners = Array(18).fill(0)
let hits = 0
for (let i = 0; i < 9000; i++) {
  const count = engine.duelStep(0.1)
  assert.ok(count >= 0 && count < engine.cueCapacity())
  for (let j = 0; j < count; j++) {
    const [actor, cue, x, z] = events.subarray(j * 4, j * 4 + 4)
    assert.ok(Math.abs(x) < 2 && Math.abs(z) < 0.61)
    const pair = actor >> 1
    signals[pair].add(cue)
    if (cue === 2) hits++
    if (cue === 5) {
      assert.equal(actors[(actor ^ 1) * 10 + 4], 0)
      lastWin[pair] = i
      winners[actor]++
    }
  }
  for (let k = 0; k < 18; k++) {
    const [x, z, move, phase, will, wins, orbX, orbZ, age, blessing] = actors.subarray(k * 10, k * 10 + 10)
    const distance = x * (k % 2 ? 1 : -1)
    assert.ok(distance >= 0.489 && distance < 1.561 && Math.abs(z) < 0.3)
    assert.ok(phase >= 0 && phase < 1.011 && will >= 0 && will <= 100 && blessing >= 0)
    assert.ok(wins >= winners[k] && Math.abs(orbX) < 2 && Math.abs(orbZ) < 1.6 && age <= 0.8)
    assert.ok(i - lastWin[k >> 1] < 650, 'A duel stalled')
    moves[k].add(move)
  }
}
for (const [i, set] of moves.entries()) {
  assert.ok(winners[i] > 3, 'Every combatant should be able to win')
  for (const state of [0, 1, 3, 4, 5, 6, 7, 8, 9, 10])
    assert.ok(set.has(state), 'Missing move ' + state + ' for ' + i)
}
for (const set of signals) assert.equal(set.size, 7)
assert.equal(engine.memory.buffer, buffer, 'Simulation grew its linear memory')
console.log(
  'Wasm duels verified: 18 agents,',
  hits,
  'hits,',
  winners.reduce((a, b) => a + b),
  'rounds in 15 simulated minutes',
)
