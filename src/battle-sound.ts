import { Cue } from './duel-types'

// A small, gesture-unlocked instrument. Each island has a pitch in the
// same minor scale. The adversary answers in a lower register.
const notes = [440, 293.66, 349.23, 220, 146.83, 261.63, 329.63, 392, 293.66]
export class BattleSound {
  private context?: AudioContext
  private output?: GainNode
  private room?: ConvolverNode
  private hiss?: AudioBuffer
  private last = -1
  private level = 0.61
  enabled = false
  get volume() {
    return this.level
  }
  set volume(value: number) {
    this.level = value
    this.mix()
  }
  private mix() {
    if (!this.context || !this.output) return
    this.output.gain.setTargetAtTime(this.enabled ? this.level : 0, this.context.currentTime, 0.018)
  }
  async enable(on: boolean) {
    if (on && !this.context) this.setup()
    this.enabled = on
    this.mix()
    if (on && this.context?.state !== 'running') await this.context?.resume()
  }
  private setup() {
    const ctx = (this.context = new AudioContext())
    const master = (this.output = ctx.createGain())
    master.gain.value = 0
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 15
    limiter.ratio.value = 6
    master.connect(limiter).connect(ctx.destination)
    this.hiss = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.98), ctx.sampleRate)
    const noise = this.hiss.getChannelData(0)
    for (let j = 0; j < noise.length; j++) noise[j] = Math.random() * 2 - 1
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.17), ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c)
      for (let i = 0; i < data.length; i++) data[i] = (2 * Math.random() - 1) * (1 - i / data.length) ** 3.4
    }
    const echo = (this.room = ctx.createConvolver())
    echo.buffer = impulse
    const wet = ctx.createGain()
    wet.gain.value = 0.53
    echo.connect(wet).connect(master)
  }
  play(source: number, cue: Cue, pan: number, gain: number) {
    const ctx = this.context
    if (!this.enabled || !this.level || !ctx || ctx.state !== 'running' || document.hidden) return
    // From afar only the more resonant sounds carry. Limit overlapping
    // tails when nine battles are visible at once.
    const now = ctx.currentTime
    const distant = gain < 0.95
    if (distant && (cue === Cue.Sweep || cue === Cue.Miss || now - this.last < 0.36)) return
    if (cue === Cue.Miss) return
    this.last = now
    const send = ctx.createStereoPanner()
    send.pan.value = pan * 0.86
    send.connect(this.output!)
    send.connect(this.room!)
    const island = source >> 1
    const hero = source % 2 === 0
    const f = notes[island]! * (hero ? 1 : 0.5)
    const lift = 0.94 + Math.random() * 0.12
    const metal = [1.21, 0.79, 1.34, 1.12, 1.52, 0.72, 1.43, 1.7, 1.28][island]!
    const pitch = f * lift * metal
    function envelope(power: number, rise: number, length: number, delay = 0) {
      const amp = ctx!.createGain()
      const start = now + delay
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(gain * power, start + rise)
      amp.gain.exponentialRampToValueAtTime(gain * power * 0.135, start + rise + 0.35 * (length - rise))
      amp.gain.exponentialRampToValueAtTime(0.00001, start + length)
      amp.connect(send)
      return amp
    }
    function tone(
      hz: number,
      end: number,
      power: number,
      length: number,
      delay = 0,
      attack = 0.008,
      bend = length * 0.73,
    ) {
      const osc = ctx!.createOscillator()
      const start = now + delay
      osc.frequency.setValueAtTime(hz, start)
      osc.frequency.exponentialRampToValueAtTime(end, start + bend)
      osc.connect(envelope(power, attack, length, delay))
      osc.start(start)
      osc.stop(start + length + 0.012)
    }
    const breath = (low: number, high: number, power: number, length: number, rise: number) => {
      const noise = ctx.createBufferSource()
      noise.buffer = this.hiss!
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.94
      filter.frequency.setValueAtTime(low, now)
      filter.frequency.exponentialRampToValueAtTime(high, now + length)
      noise.connect(filter).connect(envelope(power, rise, length))
      noise.start(now, Math.random() * 0.15)
      noise.stop(now + length)
    }
    function chime(note: number, strength: number, duration: number, delay = 0) {
      // Inharmonic bell modes and a slowly beating pair at the hum pitch.
      for (const [j, ratio] of [0.5, 1, 1.004, 1.197, 1.501, 2.69, 4.13].entries()) {
        const level = [0.48, 1, 0.31, 0.18, 0.34, 0.25, 0.13][j]!
        const hz = note * ratio
        tone(hz, hz, strength * level, duration / (1 + ratio * 0.24), delay, 0.006)
      }
    }
    switch (cue) {
      case Cue.Sweep:
        breath(273 * lift, 1620 * metal, 0.42, 0.312, 0.118)
        breath(3300 * lift, 590, 0.182, 0.37, 0.147)
        tone(137 * lift, 67, 0.082, 0.32, 0, 0.149)
        break
      case Cue.Launch:
        breath(333, 3700 * metal, 0.265, 0.675, 0.119)
        tone(f * 0.49, f * 0.5, 0.109, 0.93, 0, 0.077)
        tone(f * 1.503, f * 1.5, 0.061, 0.832, 0.037, 0.086)
        chime(f * 2, 0.087, 1.37, 0.112)
        break
      case Cue.Impact:
        breath(3180 * lift, 371, 0.35, 0.287, 0.004)
        breath(770, 166, 0.33, 0.433, 0.023)
        tone(142 * lift, hero ? 61 : 48, 0.345, 0.524, 0, 0.004, 0.076)
        tone(pitch * 2.41, pitch * 2.34, 0.076, 0.34)
        tone(pitch * 4.51, pitch * 4.49, 0.052, 0.23, 0.013)
        if (hero) chime(f, 0.043, 1.56, 0.031)
        else tone(f * 0.777, f * 0.5, 0.104, 0.716, 0.055, 0.023, 0.164)
        break
      case Cue.Deflect:
        breath(4650, 955, 0.35, 0.284, 0.003)
        chime(f * 2, 0.127, 1.926)
        tone(1281 * metal, 1274 * metal, 0.067, 0.528, 0.008)
        break
      case Cue.Vanish:
        tone(183, 43, 0.22, 1.68, 0, 0.058, 0.227)
        chime(f * 0.75, 0.089, 2.43, 0.096)
        breath(2130, 120, 0.334, 0.814, 0.157)
        break
      case Cue.Renewal:
        for (const [i, k] of [1, 1.5, 2].entries()) chime(f * k, 0.091 / k, 1.98, i * 0.184)
        break
    }
  }
}
