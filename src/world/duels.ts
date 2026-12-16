import * as T from 'three'
import { Actor, Cue, EventField } from '../duel-types'
import { encounters } from '../encounters'
import { keeper } from './keepers'
import { shade } from './shades'
import { Aura, Sparks } from './effects'
import { terrace } from './terrace'
import { v } from './craft'
import type { Engine } from './engine'

export type BattleActions = {
  status: (index: number, keeper: Float32Array, shade: Float32Array) => void
  sound: (source: number, cue: Cue, pan: number, gain: number) => void
  watch: (index: number) => void
}
function match(engine: Engine, index: number) {
  const stage = terrace(index)
  const sparks = new Sparks(stage)
  const e = encounters[index]!
  const figures = [keeper(index), shade(index)].map((rig, side) => {
    const start = rig.id * Actor.Stride
    const row = engine.actors.subarray(start, start + Actor.Stride)
    stage.add(rig.root)
    const aura = new Aura(stage, rig.id, side ? e.ember : e.light)
    return { rig, row, aura }
  })
  return { stage, figures, sparks }
}
export class Duels {
  private matches: ReturnType<typeof match>[] = []
  private seconds = 0
  private origin = v()
  private point = v()

  constructor(
    private engine: Engine,
    private actions: BattleActions,
  ) {}
  install(index: number, island: T.Group) {
    const battle = match(this.engine, index)
    island.add(battle.stage)
    this.matches.push(battle)
  }

  advance(dt: number, lens: T.PerspectiveCamera, selected: number, watching: boolean) {
    const { kernel, cues } = this.engine
    this.seconds += dt
    const count = kernel.duelStep(dt)
    for (let i = 0; i < count; i++) {
      const k = i * EventField.Stride
      const source = cues[k + EventField.Source]!
      const cue = cues[k + EventField.Cue]!
      const x = cues[k + EventField.X]!,
        z = cues[k + EventField.Z]!
      const index = source >> 1
      const { stage, sparks, figures } = this.matches[index]!
      const side = source % 2
      const defender = cue === Cue.Deflect || cue === Cue.Vanish
      const color = figures[defender ? 1 - side : side]!.aura.color
      sparks.burst(this.seconds, cue, x, z, color)
      if (selected !== -1 && selected !== index) continue
      this.origin.set(x, 0.52, z)
      stage.localToWorld(this.origin)
      const d = lens.position.distanceTo(this.origin)
      this.point.copy(this.origin).project(lens)
      if (this.point.z > 1 || Math.abs(this.point.x) > 1.15 || Math.abs(this.point.y) > 1.15) continue
      const gain = selected === index ? 1 : Math.min(0.91, 22 / Math.max(1, d))
      this.actions.sound(source, cue, T.MathUtils.clamp(this.point.x, -1, 1), gain)
    }
    for (const [i, { stage, figures, sparks }] of this.matches.entries()) {
      if (!stage.parent!.visible) continue
      for (let side = 0; side < 2; side++) {
        const { rig, row, aura } = figures[side]!
        rig.update(row, figures[1 - side]!.row, this.seconds)
        aura.update(row, sparks, this.seconds)
      }
      sparks.draw(this.seconds)
      if (watching && i === selected) this.actions.status(i, figures[0]!.row, figures[1]!.row)
    }
  }
}
