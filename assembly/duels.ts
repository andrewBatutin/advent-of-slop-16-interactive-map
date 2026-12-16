import { Move, Cue, Actor, EventField } from '../src/duel-types'

// Fifty fixed steps per second for all eighteen agents. Allocation is confined
// to setup. Emit a short list of one-shot cues for the renderer and mixer.
const tick = 0.02
const actors = new StaticArray<Fighter>(18)
const output = new StaticArray<f32>(18 * Actor.Stride)
const limit = 96
const events = new StaticArray<f32>(limit * EventField.Stride)
let count: i32 = 0
let pending: f64 = 0
let step: i32 = 0
export function duelBuffer(): usize {
  return changetype<usize>(output)
}
export function cueBuffer(): usize {
  return changetype<usize>(events)
}
export function cueCapacity(): i32 {
  return limit
}

function signal(source: i32, cue: Cue, x: f64, z: f64): void {
  if (count >= limit) return
  const at = count++ * EventField.Stride
  events[at] = f32(source)
  events[at + 1] = f32(cue)
  events[at + 2] = f32(x)
  events[at + 3] = f32(z)
}

function bound(n: f64, low: f64, high: f64): f64 {
  return Math.min(high, Math.max(low, n))
}

class Fighter {
  id: i32
  side: f64
  seed: u32
  // A temperament changes footwork, preferred distance, willingness to
  // commit, and whether a threatened agent tries to ward or evade.
  speed: f64
  magic: f64
  daring: f64
  agility: f64
  x: f64 = 0
  z: f64 = 0
  aim: f64 = 0
  shove: f64 = 0
  energy: f64 = 0
  will: f64 = 100
  wins: i32 = 0
  move: Move = Move.Ready
  time: f64 = 0
  duration: f64 = 0
  recovery: f64 = 0
  cooldown: f64 = 0
  reaction: f64 = 0
  defended: bool = false
  orbX: f64 = 0
  orbZ: f64 = 0
  orbDrift: f64 = 0
  orbAge: f64 = -1
  blessing: f64 = 0
  pressure: f64 = 0

  constructor(id: i32, speed: f64, magic: f64, daring: f64, agility: f64) {
    this.id = id
    this.side = (id & 1) == 0 ? 1 : -1
    this.seed = 271828 + id * 87517
    this.speed = speed
    this.magic = magic
    this.daring = daring
    this.agility = agility
    this.begin(true)
  }

  roll(): f64 {
    this.seed = this.seed * 1664525 + 1013904223
    return f64(this.seed) / 4294967296.0
  }

  act(move: Move, duration: f64): void {
    this.move = move
    this.duration = duration
    this.time = 0
  }

  begin(first: bool): void {
    this.x = -this.side * (1.14 + this.roll() * 0.4)
    this.z = this.roll() * 0.29 - 0.145
    this.aim = this.z
    this.shove = 0
    this.will = 100
    this.energy = 84
    this.blessing = this.pressure = 0
    this.recovery = this.reaction = 0
    this.defended = false
    this.cooldown = this.roll() * 1.8
    this.orbAge = -1
    this.act(first ? Move.Ready : Move.Return, first ? 0.1 + this.roll() * 0.77 : 0.96)
  }

  // Read the opponent's telegraph and the actual flight of an incoming
  // spell. A committed attack cannot be cancelled to defend.
  think(other: Fighter, gap: f64): void {
    const windup = other.move == Move.Sweep && other.time > 0.115 && other.time < other.duration * 0.49
    const incoming = other.orbAge >= 0 && Math.abs(other.orbX - this.x) < 1.42
    const exposed = other.move == Move.Recoil || (other.move == Move.Sweep && other.time > other.duration * 0.54)
    const danger = (windup && gap < 1.8) || incoming
    if (!danger) this.defended = false
    if (danger && !this.defended && this.reaction <= 0 && this.energy >= 14) {
      this.defended = true
      const caution = (100 - this.will) * 0.0018 + this.pressure
      if (this.roll() < 0.75 - this.daring * 0.32 + caution) {
        const slip = this.roll() < this.agility + (incoming ? 0.18 : 0) && this.energy >= 24
        this.aim = this.z > 0 ? -0.29 : 0.29
        this.energy -= slip ? 24 : 14
        this.reaction = 1.3
        this.act(slip ? Move.Evade : Move.Ward, slip ? 0.64 : 0.68)
        return
      }
    }
    if (this.time < this.duration) return

    const tired = this.energy < 20
    const casting = this.cooldown <= 0 && this.energy >= 30 && this.orbAge < 0
    const opening = exposed || other.energy < 18
    const reach = 1.49 + this.daring * 0.18
    const close = gap <= reach
    const retreat = tired || (!opening && gap < 1.27 && this.roll() > this.daring + 0.21)
    this.aim = bound(other.z + (this.roll() - 0.5) * 0.35, -0.28, 0.28)
    if (
      this.recovery <= 0 &&
      !tired &&
      casting &&
      this.roll() < this.magic + (close ? -0.25 : 0.22) + (other.move == Move.Withdraw ? 0.24 : 0)
    ) {
      this.energy -= 30
      this.cooldown = 3.9 - this.magic + 1.2 * this.roll()
      this.act(Move.Invoke, 1.15 / this.speed)
    } else if (this.recovery <= 0 && close && !tired && (!retreat || opening)) {
      this.energy -= 19
      this.act(Move.Sweep, (0.8 + 0.18 * this.roll()) / this.speed)
    } else if (retreat && Math.abs(this.x) < 1.45) {
      this.act(Move.Withdraw, 0.26 + this.roll() * 0.36)
    } else if (!tired && !close) {
      this.act(Move.Approach, Math.min(0.45, 0.13 + (gap - reach) / 1.9))
    } else {
      this.act(Move.Ready, 0.16 + this.roll() * 0.19)
    }
  }

  moveStep(other: Fighter): void {
    this.reaction -= tick
    this.cooldown -= tick
    this.recovery -= tick
    this.blessing = Math.max(0, this.blessing - tick)
    this.pressure = Math.max(0, this.pressure - tick * 0.045)
    this.time += tick
    const gap = Math.abs(this.x - other.x)
    if (this.move > Move.Withdraw && this.time >= this.duration) {
      if (this.move == Move.Sweep || this.move == Move.Invoke) this.recovery = 0.38 + this.roll() * 0.44
      this.act(Move.Ready, 0.1 + this.roll() * 0.15)
    }
    if (this.move <= Move.Withdraw) {
      this.energy = Math.min(100, this.energy + tick * 33)
      this.think(other, gap)
    } else this.energy = Math.min(100, this.energy + tick * 8)

    let velocity = 0.0
    switch (this.move) {
      case Move.Approach:
        velocity = gap > 1.08 ? 1.6 * this.speed : 0
        break
      case Move.Withdraw:
        velocity = -1.38 * this.speed
        break
      case Move.Evade:
        velocity = this.time < 0.32 ? -2.25 : 0
        break
      case Move.Sweep: {
        const p = this.time / this.duration
        if (p < 0.24) velocity = -0.38
        if (p > 0.27 && p < 0.49 && gap > 1.01) velocity = 2.6 * this.speed
        if (p > 0.64 && p < 0.92) velocity = -1.09
        break
      }
    }
    this.x += this.side * tick * (velocity - this.shove)
    this.x = -this.side * bound(-this.side * this.x, 0.49, 1.56)
    this.shove *= 0.79
    this.z += (this.aim - this.z) * (this.move == Move.Evade ? 0.23 : 0.051)
  }

  hit(other: Fighter, spell: bool): void {
    const gap = Math.abs(this.x - other.x)
    const dodge = other.move == Move.Evade && other.time < 0.51
    if (dodge || (spell ? Math.abs(this.orbZ - other.z) > 0.365 : gap > 1.46)) {
      signal(this.id, Cue.Miss, other.x, other.z)
      return
    }
    const blocked = other.move == Move.Ward || other.blessing > 0
    const meeting = other.x - this.side * (blocked ? 0.34 : 0.18)
    signal(this.id, blocked ? Cue.Deflect : Cue.Impact, meeting, other.z)
    let harm = (spell ? 17 + this.magic * 3 : 13 + this.daring * 3) + this.roll() * 4
    if (blocked) {
      harm = other.blessing > 0 ? 0 : 2
      other.blessing = 0
      other.energy = Math.min(100, other.energy + 12)
      other.recovery = 0
      this.shove = 1.8
    } else {
      // The same symbol can aid either side. Its gift is earned only
      // by landing a spell. The two forces share a source.
      if (spell) {
        switch (this.id / 2) {
          case 0:
            this.energy = 100
            break // attention
          case 1:
            other.cooldown += 2.2
            break // silence
          case 2:
            this.will += harm * 0.27
            break // reflection
          case 3:
            this.reaction = 0
            this.cooldown *= 0.48
            break
          case 4:
            if (other.will < 44) harm += 7
            break
          case 5:
            this.will += 8
            break // growth
          case 6:
            harm += this.energy * 0.13
            this.energy = 0
            break
          case 7:
            this.blessing = 3.4
            break // shell
          case 8:
            this.will += Math.max(0, other.will - this.will) * 0.18
            break
        }
        this.will = Math.min(100, this.will)
      }
      other.shove = spell ? 3.8 : 2.75
      other.pressure = Math.min(0.22, other.pressure + 0.14)
      other.act(Move.Recoil, spell ? 0.37 : 0.29)
    }
    other.will = Math.max(0, other.will - harm)
    if (other.will <= 0) {
      this.wins++
      this.act(Move.Victory, 2.2)
      other.act(Move.Dissolve, 2.2)
      this.orbAge = other.orbAge = -1
      this.blessing = other.blessing = 0
      signal(this.id, Cue.Vanish, other.x, other.z)
    }
  }

  resolve(other: Fighter): void {
    const draw = this.duration * 0.293
    if (this.move == Move.Sweep && this.time >= draw && this.time - tick < draw) {
      signal(this.id, Cue.Sweep, this.x, this.z)
    }
    const release = this.duration * (this.move == Move.Sweep ? 0.49 : 0.53)
    if (this.time >= release && this.time - tick < release) {
      if (this.move == Move.Sweep) {
        this.hit(other, false)
      } else if (this.move == Move.Invoke) {
        this.orbAge = 0
        this.orbX = this.x + this.side * 0.37
        this.orbZ = this.z
        this.orbDrift = ((other.z - this.z) * 4.2) / Math.max(0.35, Math.abs(other.x - this.orbX))
        signal(this.id, Cue.Launch, this.orbX, this.orbZ)
      }
    }
    if (this.orbAge < 0) return
    this.orbAge += tick
    this.orbX += tick * this.side * 4.2
    this.orbZ += tick * this.orbDrift
    if ((other.x - this.orbX) * this.side < 0.21) {
      this.hit(other, true)
      this.orbAge = -1
    }
  }

  write(): void {
    const i = this.id * Actor.Stride
    output[i + Actor.X] = f32(this.x)
    output[i + Actor.Z] = f32(this.z)
    output[i + Actor.Move] = f32(this.move)
    output[i + Actor.Phase] = f32(this.time / this.duration)
    output[i + Actor.Will] = f32(this.will)
    output[i + Actor.Wins] = f32(this.wins)
    output[i + Actor.OrbX] = f32(this.orbX)
    output[i + Actor.OrbZ] = f32(this.orbZ)
    output[i + Actor.OrbAge] = f32(this.orbAge)
    output[i + Actor.Blessing] = f32(this.blessing)
  }
}

export function startDuels(): void {
  //                          tempo, affinity, daring, agility
  actors[0] = new Fighter(0, 1.0, 0.85, 0.42, 0.4)
  actors[1] = new Fighter(1, 1.11, 0.24, 0.74, 0.91)
  actors[2] = new Fighter(2, 1.075, 0.36, 0.6, 0.77)
  actors[3] = new Fighter(3, 1.015, 0.78, 0.65, 0.32)
  actors[4] = new Fighter(4, 1.04, 0.38, 0.78, 0.35)
  actors[5] = new Fighter(5, 1.04, 0.38, 0.78, 0.35)
  actors[6] = new Fighter(6, 1.03, 0.58, 0.65, 0.36)
  actors[7] = new Fighter(7, 0.97, 0.65, 0.56, 0.66)
  actors[8] = new Fighter(8, 0.93, 0.83, 0.49, 0.21)
  actors[9] = new Fighter(9, 1.08, 0.52, 0.67, 0.77)
  actors[10] = new Fighter(10, 0.98, 0.65, 0.56, 0.18)
  actors[11] = new Fighter(11, 1.06, 0.32, 0.77, 0.42)
  actors[12] = new Fighter(12, 1.06, 0.69, 0.7, 0.47)
  actors[13] = new Fighter(13, 1.12, 0.5, 0.52, 0.82)
  actors[14] = new Fighter(14, 1.04, 0.57, 0.52, 0.28)
  actors[15] = new Fighter(15, 1.12, 0.29, 0.78, 0.87)
  actors[16] = new Fighter(16, 1.05, 0.55, 0.64, 0.56)
  actors[17] = new Fighter(17, 1.05, 0.65, 0.69, 0.33)
  for (let i = 0; i < 18; i++) actors[i].write()
}

function advance(a: Fighter, b: Fighter): void {
  if (a.move == Move.Dissolve || b.move == Move.Dissolve) {
    a.time += tick
    b.time += tick
    if (a.time >= a.duration) {
      a.begin(false)
      b.begin(false)
      signal(a.id & ~1, Cue.Renewal, 0, 0)
    }
    return
  }
  a.moveStep(b)
  b.moveStep(a)
  a.resolve(b)
  if (b.will > 0) b.resolve(a)
}

export function duelStep(dt: f64): i32 {
  count = 0
  pending += bound(dt, 0, 0.25)
  while (pending + 1e-9 >= tick) {
    pending -= tick
    for (let i = 0; i < 18; i += 2) {
      // Alternate priority when two attacks land on precisely the same step.
      const first = step & 1
      advance(actors[i + first], actors[i + 1 - first])
    }
    step++
  }
  for (let i = 0; i < 18; i++) actors[i].write()
  return count
}
