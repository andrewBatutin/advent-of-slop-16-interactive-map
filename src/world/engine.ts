import init from './atlas.wasm?init'
import { Actor, EventField } from '../duel-types'
import * as THREE from 'three'

type Kernel = {
  memory: WebAssembly.Memory
  startDuels(): void
  duelBuffer(): number
  cueBuffer(): number
  cueCapacity(): number
  duelStep(dt: number): number
  nodeBuffer(): number
  pathBuffer(): number
  pathSegments(): number
  cameraBuffer(): number
  lightBuffer(): number
  rockBuffer(): number
  rockWedges(): number
  rockLayers(): number
  crag(id: number): void
  layout(angle: number): void
  illuminate(seconds: number): void
  launch(): void
  fly(yaw: number, pitch: number, right: number, climb: number, forward: number, dt: number): number
  orbit(
    yaw: number,
    pitch: number,
    radius: number,
    x: number,
    y: number,
    z: number,
    dt: number,
    response: number,
  ): number
}

export async function createEngine() {
  const { exports } = await init({
    env: {
      abort() {
        throw new Error('Atlas geometry error')
      },
    },
  })
  const kernel = exports as unknown as Kernel
  kernel.startDuels()
  const array = (pointer: number, count: number) => new Float32Array(kernel.memory.buffer, pointer, count)
  const actors = array(kernel.duelBuffer(), 18 * Actor.Stride)
  const cues = array(kernel.cueBuffer(), kernel.cueCapacity() * EventField.Stride)
  const segments = kernel.pathSegments()
  const wedges = kernel.rockWedges(),
    layers = kernel.rockLayers()
  const cliff = array(kernel.rockBuffer(), wedges * layers * 4)
  const paths = array(kernel.pathBuffer(), 32 * (segments + 1) * 3)
  const lights = array(kernel.lightBuffer(), 32 * 4 * 3)
  const nodes = array(kernel.nodeBuffer(), 9 * 4)
  const camera = array(kernel.cameraBuffer(), 9)

  function crag(index: number, tone: number) {
    kernel.crag(index)
    const geo = new THREE.BufferGeometry()
    const positions = [],
      colors = [],
      indices = []
    for (let i = 0; i < layers * wedges; i++) {
      const offset = i * 4
      positions.push(cliff[offset]!, cliff[offset + 1]!, cliff[offset + 2]!)
      const unlit = new THREE.Color(0x0e1022)
      const color = new THREE.Color(tone).multiplyScalar(cliff[offset + 3]!).add(unlit)
      colors.push(color.r, color.g, color.b)
      if (i >= wedges) {
        const next = i % wedges === wedges - 1 ? i - wedges + 1 : i + 1
        indices.push(i - wedges, next - wedges, i, next - wedges, next, i)
      }
    }
    geo.setIndex(indices)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    const faceted = geo.toNonIndexed()
    faceted.computeVertexNormals()
    return faceted
  }

  return { kernel, nodes, camera, paths, lights, segments, crag, actors, cues }
}

export type Engine = Awaited<ReturnType<typeof createEngine>>
