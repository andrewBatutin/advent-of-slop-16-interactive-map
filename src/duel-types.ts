// Shared between AssemblyScript and the renderer. Each row is one actor.
// Even rows are the keepers. Their adversaries occupy the next row.
export enum Move {
  Ready,
  Approach,
  Withdraw,
  Sweep,
  Invoke,
  Ward,
  Evade,
  Recoil,
  Dissolve,
  Victory,
  Return,
}
export enum Cue {
  Sweep,
  Launch,
  Impact,
  Deflect,
  Miss,
  Vanish,
  Renewal,
}
export enum Actor {
  X,
  Z,
  Move,
  Phase,
  Will,
  Wins,
  OrbX,
  OrbZ,
  OrbAge,
  Blessing,
  Stride,
}
export enum EventField {
  Source,
  Cue,
  X,
  Z,
  Stride,
}
