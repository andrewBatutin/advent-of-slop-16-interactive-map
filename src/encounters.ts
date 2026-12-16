// Original allegories paired with the readings in entries.ts. Each keeper's
// colors belong to the metal, cloth and magic of its miniature respectively.
export interface Encounter {
  keeper: string
  shade: string
  armor: number
  cloth: number
  light: number
  dark: number
  ember: number
  regalia: string
  spell: string
  counter: string
  tension: string
}

export const encounters: Encounter[] = [
  {
    keeper: 'Moth Pilgrim',
    shade: 'Oblivion',
    armor: 0xd6f9ff,
    cloth: 0x097a99,
    light: 0x69faff,
    dark: 0x302341,
    ember: 0xff5498,
    regalia: 'Silk mail · Lantern staff',
    spell: 'Beacon',
    counter: 'Black rain',
    tension:
      'The moth carries a single memory. Each time the raven swallows it, a light stirs under its feathers.',
  },
  {
    keeper: 'Dune Walker',
    shade: 'Mirage',
    armor: 0xf1b04a,
    cloth: 0xb23e24,
    light: 0xffce5d,
    dark: 0x17476b,
    ember: 0x62ecff,
    regalia: 'Bronze scales · Sand crescent',
    spell: 'Still air',
    counter: 'Glass storm',
    tension:
      'In the quiet, the traveller hears a city. A scorpion of blue glass carries its noise across the sand.',
  },
  {
    keeper: 'Mirror Knight',
    shade: 'The Double',
    armor: 0xbdc3ff,
    cloth: 0x6946aa,
    light: 0xe0acff,
    dark: 0x382463,
    ember: 0xff4979,
    regalia: 'Mirror plate · Moon shard',
    spell: 'Recognition',
    counter: 'Projection',
    tension: 'The knight raises a bright hand. Across the mirror, the hand that answers wears the very same ring.',
  },
  {
    keeper: 'Jade Dancer',
    shade: 'Old Coil',
    armor: 0x42d297,
    cloth: 0x086054,
    light: 0x56ffd0,
    dark: 0x753155,
    ember: 0xff9857,
    regalia: 'Jade lamellae · Spiral fork',
    spell: 'New skin',
    counter: 'Recurrence',
    tension:
      'A serpent with three mouths speaks one familiar sentence. The dancer tries to find a different ending.',
  },
  {
    keeper: 'Bell Keeper',
    shade: 'Denial',
    armor: 0xe7d6ab,
    cloth: 0x703045,
    light: 0xffe7a3,
    dark: 0x343150,
    ember: 0x57eddf,
    regalia: 'Ivory vestments · Vesper bell',
    spell: 'Last toll',
    counter: 'Nevermore',
    tension: 'The keeper counts the hours by the bell. A figure in a shroud tries to hold the last note forever.',
  },
  {
    keeper: 'Briar Warden',
    shade: 'The Blight',
    armor: 0xb9cb66,
    cloth: 0x9e2530,
    light: 0xff9160,
    dark: 0x492d46,
    ember: 0xcdff58,
    regalia: 'Leaf mantle · Thorn bloom',
    spell: 'Regrowth',
    counter: 'Root rot',
    tension: 'The warden protects a new bud from a beast of dead wood. Its fallen branches will feed the roots.',
  },
  {
    keeper: 'Dawn Herald',
    shade: 'Eclipse',
    armor: 0xffce66,
    cloth: 0xd84c29,
    light: 0xffe567,
    dark: 0x35225a,
    ember: 0xcd7bff,
    regalia: 'Sunburst cuirass · Ray of dawn',
    spell: 'Radiance',
    counter: 'Star hunger',
    tension: 'The herald gives away the sun a ray at a time. A winged mouth opens where its warmth has gone.',
  },
  {
    keeper: 'Pearl Guard',
    shade: 'Doubt',
    armor: 0xaadfff,
    cloth: 0x245697,
    light: 0x84e7ff,
    dark: 0x43284d,
    ember: 0xff6291,
    regalia: 'Porcelain shell · Prism mace',
    spell: 'Incubation',
    counter: 'Fracture',
    tension:
      'A spider of broken crystal tests the shell for cracks. The guard listens for the first knock from within.',
  },
  {
    keeper: 'The Witness',
    shade: 'Division',
    armor: 0xffc55a,
    cloth: 0xa41930,
    light: 0x85ffff,
    dark: 0x513063,
    ember: 0xff495c,
    regalia: 'Gilded eye plate · Mandala scepter',
    spell: 'Conjunction',
    counter: 'Discord',
    tension: 'The witness meets a crown split in two. Both halves insist that only one can be the rightful ruler.',
  },
]
