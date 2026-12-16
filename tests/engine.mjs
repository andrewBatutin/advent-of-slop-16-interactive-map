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
