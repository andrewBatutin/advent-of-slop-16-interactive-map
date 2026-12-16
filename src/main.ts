import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/eb-garamond/latin-400-italic.css'
import '@fontsource/eb-garamond/latin-600.css'
import '@fontsource/cinzel/latin-600.css'
import './style.css'
import './night.css'
import './duels.css'
import { encounters } from './encounters'
import { Actor, Move } from './duel-types'
import { BattleSound } from './battle-sound'
import type { Atlas } from './world'
import { entries } from './entries'
import { sky, rose, corner, dial } from './art'

const paths = {
  duel: 'M4 2L8 4L19 17L17 19L4 8ZM14 20L20 14M18 18L22 22M15 8L18 4L22 2L21 7L17 11M9 14L3 20M5 22L11 16M3 14L10 21',
  tour: 'M16 4L20 8L16 12M20 8H7A4 4 0 0 0 3 12M8 12L4 16L8 20M4 16H17A4 4 0 0 0 21 12',
  speaker: 'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
  arrow: 'M12 3V21M5 10L12 3L19 10',
  fly: 'M21 3L3 11L10 14L13 21L21 3ZM10 14L21 3',
  cube: 'M12 2L22 7.5V17L12 22L2 17V7.5ZM2 7.5L12 13L22 7.5M12 13V22M7 5L17 10',
  paper: 'M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  sound: 'M2 10v4M6 6v12M10 2v20M14 7v10M18 5v14M22 10v4',
  index: 'M3 3H9V9H3ZM15 3H21V9H15ZM3 15H9V21H3ZM15 15H21V21H15Z',
  minus: 'M5 12H19',
  plus: 'M5 12H19M12 5V19',
  reset: 'M4 4V10H10M4 10A8.2 8.2 0 1 1 5 17',
  play: 'M7 4V20L20 12Z',
  pause: 'M6 4H10V20H6ZM15 4H19V20H15Z',
  close: 'M5 5L19 19M5 19L19 5',
  left: 'M20 12H4M11 5L4 12L11 19',
  right: 'M4 12H20M13 5L20 12L13 19',
}
function icon(key: keyof typeof paths) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}" /></svg>`
}

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const art = (id: string) => `<img loading="lazy" draggable="false" src="./art/${id}.webp" alt="">`
const openers = entries
  .map(({ id, name }, i) => `<button data-entry="${i}" class="node ${id}">${art(id)}<span>${name}</span></button>`)
  .join('')

get('#app').innerHTML = `
  <section id="world" aria-label="3D map, use the arrow keys to orbit" hidden></section>
  <div id="loading" role="status">${rose} Opening the atlas…</div>
  <div id="notice" role="status" hidden></div>
  <div class="landscape">${sky()}<div class="west"></div><div class="east"></div></div>
  <div class="frame">${corner.repeat(4)}</div>
  <header>
    <div class="rubric">${rose} Liber Novus</div>
    <h1>Atlas <em>of the</em> Soul</h1>
    <p>A four-dimensional map of meaning<br> after C. G. Jung’s <em>The Red Book</em></p>
  </header>
  <nav aria-label="About the map">
    <button id="mode" disabled>${icon('paper')} 2D map</button>
    <button id="guide">${icon('book')} Guide</button>
    <button id="sound" aria-pressed="false">${icon('sound')} Sound off</button>
  </nav>
  <section id="field" aria-label="Four-dimensional map of the soul">
    <div class="map">${dial}
      <svg class="edges" viewBox="-500 -500 1000 1000" aria-hidden="true">
        <path/><path/><path/>
      </svg>
      ${openers}
    </div>
  </section>
  <section id="duel-controls" aria-label="Duels">
    <button id="duels">${icon('duel')} Watch duels</button>
    <button id="pause-duels"></button>
    <button id="effects" aria-pressed="false"></button>
    <button id="tour" aria-label="Auto tour, change islands after each round" aria-pressed="false">${icon('tour')}<span>Auto tour</span></button>
  </section>
  <section id="scoreboard" aria-label="Current duel" hidden>
    <div class="fighter" id="keeper">
      <h2></h2><div class="will" role="meter" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <span></span><small></small>
    </div>
    <div class="round"><span>Round</span><strong></strong>${rose}</div>
    <div class="fighter" id="shade">
      <h2></h2><div class="will" role="meter" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      <span></span><small></small>
    </div>
  </section>
  <div class="hints">Drag to orbit <i>✧</i> Scroll to zoom <i>✧</i> Select a symbol</div>
  <button id="home">${icon('left')} Back to map</button>
  <aside id="reading" aria-label="Symbol reading" hidden>
    <button id="fold" aria-label="Hide reading">${icon('close')}</button>
    <div class="text"></div>
  </aside>
  <footer>
    <button id="index">${icon('index')} Symbol index</button>
    <button id="fly">${icon('fly')} Free flight</button>
    <div class="dimension">
      <label for="turn">Fourth dimension</label>
      <div class="axis">
        <button id="play" aria-label="Play rotation">${icon('play')}</button>
        <input type="range" min="0" max="360" value="0" id="turn" aria-label="Fourth dimension rotation">
        <output for="turn">0°</output>
      </div>
    </div>
    <div class="travel">
      <button id="prev" aria-label="Previous landmark">${icon('left')}</button>
      <button id="expand" aria-label="Toggle reading"></button>
      <button id="next" aria-label="Next landmark">${icon('right')}</button>
    </div>
    <div class="tools">
      <button id="minus" aria-label="Zoom out">${icon('minus')}</button>
      <button id="plus" aria-label="Zoom in">${icon('plus')}</button>
      <button id="reset" aria-label="Reset view">${icon('reset')}</button>
    </div>
  </footer>
  <div class="flight-pad">
    <div id="stick" role="group" aria-label="Move with the stick or WASD"><span></span></div>
    <div class="flight-tips">
      <span>Drag to look <i>✧</i> WASD to fly <i>✧</i> Q / E for height</span>
      <span>Drag to look <i>✧</i> Use the stick to fly</span>
    </div>
    <div class="lift">
      <button aria-label="Fly up" data-lift="KeyE">${icon('arrow')}</button>
      <button aria-label="Fly down" data-lift="KeyQ">${icon('arrow')}</button>
    </div>
  </div>
  <dialog aria-labelledby="heading">
    <button id="close" aria-label="Close">${icon('close')}</button>
    <article></article>
  </dialog>
`

let world: Atlas | undefined
let threeD = false
let current = -1
const app = get('#app')
const mode = get<HTMLButtonElement>('#mode')
const host = get('#world')
const reading = get('#reading')
const field = get('#field')
const map = get('.map')
const turn = get<HTMLInputElement>('#turn')
const output = get('output')
const play = get('#play')
const dialog = get<HTMLDialogElement>('dialog')
const nodes = Array.from(document.querySelectorAll<HTMLButtonElement>('.node'))
const lines = Array.from(document.querySelectorAll<SVGPathElement>('.edges path'))
const { PI, sin, cos } = Math
let angle = 0,
  spin = 0,
  tilt = 0,
  zoom = 1,
  panX = 0,
  panY = 0
let playing = false,
  lastFrame = 0,
  frame = 0

// The first four vectors form an orthonormal basis in R⁴ (up to √2).
// Their negatives complete a 16-cell. Turn in XY and ZW at different rates,
// then tilt the 3D view in YZ. Perspective uses both depth coordinates.
function project(index: number) {
  const a = (index * PI) / 4 - PI / 2
  const t = (angle * PI) / 180
  const x = cos(a + t + spin)
  const y = sin(a + t + spin)
  const z = cos(3 * a - 2 * t)
  const w = sin(3 * a - 2 * t)
  const depth = z * cos(tilt) + y * sin(tilt)
  const vertical = y * cos(tilt) - z * sin(tilt)
  const scale = 1 / (1 - 0.088 * w - 0.052 * depth)
  return { x: 365 * x * scale, y: 365 * vertical * scale, scale }
}

function render() {
  output.textContent = Math.round(angle) + '°'
  turn.value = String(Math.round(angle))
  turn.style.setProperty('--progress', angle / 3.6 + '%')
  if (threeD) {
    world?.setAngle(angle)
    return
  }
  const points = Array.from({ length: 8 }, (_, i) => project(i))
  const edges = ['', '', '']
  const narrow = map.clientWidth > innerWidth * 0.72
  points.forEach(({ x, y, scale }, i) => {
    const node = nodes[i]!
    node.style.left = 50 + x / 10 + '%'
    node.style.top = 50 + y / 10 + '%'
    node.style.setProperty('--scale', String(scale))
    // Keep long labels on the paper near the two outer margins.
    const inset = i === 5 ? 190 : 140
    const shift = narrow ? clamp(x, 500 - inset) - x : 0
    node.style.setProperty('--shift', shift / (10 * scale) + 'cqw')
    node.style.zIndex = String(Math.round(scale * 100))
    // Each point is connected to all others except its antipode.
    for (let step = 1; step <= 3; step++) {
      const next = points[(i + step) % 8]!
      edges[step - 1] += `M${x} ${y}L${next.x} ${next.y}`
    }
  })
  lines.forEach((line, i) => line.setAttribute('d', edges[i]!))
}

function tick(now: number) {
  angle = (angle + Math.min(100, now - lastFrame) * 0.009) % 360
  lastFrame = now
  render()
  frame = requestAnimationFrame(tick)
}
function playback(run: boolean) {
  playing = run
  cancelAnimationFrame(frame)
  play.setAttribute('aria-label', run ? 'Pause rotation' : 'Play rotation')
  play.title = play.getAttribute('aria-label')!
  play.innerHTML = icon(run ? 'pause' : 'play')
  if (run) {
    lastFrame = performance.now()
    frame = requestAnimationFrame(tick)
  }
}
play.onclick = () => playback(!playing)
turn.oninput = () => {
  playback(false)
  angle = turn.valueAsNumber
  render()
}
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v))
function setZoom(value: number) {
  zoom = Math.min(2.5, Math.max(0.75, value))
  get('#app').classList.toggle('zoomed', zoom > 1)
  const limit = Math.max(0, ((zoom - 1) * map.clientWidth) / 2)
  panX = clamp(panX, limit)
  panY = clamp(panY, limit)
  map.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`
  get<HTMLButtonElement>('#minus').disabled = zoom <= 0.75
  get<HTMLButtonElement>('#plus').disabled = zoom >= 2.5
}
get('#plus').onclick = () => (threeD ? world?.magnify(1.25) : setZoom(zoom + 0.25))
get('#minus').onclick = () => (threeD ? world?.magnify(0.8) : setZoom(zoom - 0.25))
get('#reset').onclick = () => {
  playback(false)
  if (threeD) {
    world?.reset()
    if (current >= 0) return
  }
  angle = spin = tilt = 0
  setZoom(1)
  render()
}
window.onresize = () => {
  if (!threeD) {
    setZoom(zoom)
    render()
  }
}
field.onwheel = (e) => {
  if (e.ctrlKey) return
  e.preventDefault()
  setZoom(zoom * Math.exp(-e.deltaY * 0.002))
}
let start: { x: number; y: number; id: number; spin: number; tilt: number; px: number; py: number } | undefined
let moved = false
field.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return
  moved = false
  ;(e.target as Element).setPointerCapture(e.pointerId)
  start = { x: e.clientX, y: e.clientY, id: e.pointerId, spin, tilt, px: panX, py: panY }
}
field.onpointermove = (e) => {
  if (!start || start.id !== e.pointerId) return
  const dx = e.clientX - start.x,
    dy = e.clientY - start.y
  if (!moved && Math.hypot(dx, dy) < 5) return
  field.setPointerCapture(e.pointerId)
  moved = true
  if (zoom > 1) {
    panX = start.px + dx
    panY = start.py + dy
    setZoom(zoom)
  } else {
    spin = start.spin + (dx * 5) / map.clientWidth
    tilt = clamp(start.tilt + dy / map.clientWidth, 0.23)
    render()
  }
}
field.onpointerup = field.onpointercancel = () => {
  start = undefined
}
render()

const audio = document.createElement('audio')
audio.hidden = true
app.append(audio)
audio.preload = 'none'
audio.loop = true
audio.src = './vespers.mp3'
let musicLevel = 0.64
const sound = get('#sound')
const fx = new BattleSound()
const effects = get('#effects')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let fighting = !reduced.matches
const scoreboard = get('#scoreboard')
const pause = get('#pause-duels')
let watching = false
let touring = false
let finished = false
const tour = get('#tour')
function setTour(enabled: boolean) {
  touring = enabled
  tour.setAttribute('aria-pressed', String(enabled))
}
tour.onclick = () => setTour(!touring)
function mixMusic() {
  audio.volume = musicLevel * (watching && fx.enabled && fx.volume > 0 ? 0.84 : 1)
}

function audioStatus() {
  mixMusic()
  const on = !audio.paused || (fx.enabled && threeD)
  sound.setAttribute('aria-pressed', String(on))
  sound.innerHTML = icon('sound') + (on ? ' Sound on' : ' Sound off')
  sound.title = (on ? 'Mute' : 'Play') + (threeD ? ' music and duel effects' : ' Vespers for the Soul')
  effects.setAttribute('aria-pressed', String(fx.enabled))
  effects.innerHTML = icon('speaker') + (fx.enabled ? ' Effects on' : ' Effects off')
  for (const [key, on] of [
    ['music', !audio.paused],
    ['fx', fx.enabled],
  ] as const) {
    const toggle = document.querySelector<HTMLButtonElement>('#enable-' + key)
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(on))
      toggle.textContent = on ? 'On' : 'Off'
    }
  }
}
async function setMusic(on: boolean) {
  if (!on) audio.pause()
  else
    try {
      await audio.play()
    } catch {
      notice('Music could not play. Tap Sound to retry.')
    }
  audioStatus()
}
async function setEffects(on: boolean) {
  try {
    await fx.enable(on)
  } catch {
    await fx.enable(false)
    notice('Duel sounds could not play on this device.')
  }
  audioStatus()
}
audio.onplay = audio.onpause = audioStatus
sound.onclick = () => {
  const start = audio.paused && !(threeD && fx.enabled)
  void setMusic(start)
  if (threeD) void setEffects(start)
}
effects.onclick = () => void setEffects(!fx.enabled)
audioStatus()

function setFighting(active: boolean) {
  fighting = active
  world?.setFighting(active)
  const name = active ? 'Pause duels' : 'Resume duels'
  pause.innerHTML = icon(active ? 'pause' : 'play') + '<span>' + (active ? 'Pause' : 'Resume') + '</span>'
  pause.setAttribute('aria-label', name)
  pause.title = name
  scoreboard.classList.toggle('frozen', !active)
}
pause.onclick = () => setFighting(!fighting)
reduced.addEventListener('change', () => setFighting(!reduced.matches))
setFighting(fighting)

const fighters = ['#keeper', '#shade'].map((key) => ({
  name: get(key + ' h2'),
  bar: get(key + ' .will'),
  fill: get(key + ' i'),
  move: get(key + ' span'),
  wins: get(key + ' small'),
}))
const round = get('.round strong')
const verbs = [
  'Watching',
  'Closing in',
  'Retreating',
  'Striking',
  'Casting',
  'Warding',
  'Evading',
  'Staggered',
  'Dissolving',
  'Victory',
  'Returning',
]
function status(i: number, left: Float32Array, right: Float32Array) {
  const duel = encounters[i]!
  const end = left[Actor.Will] === 0 || right[Actor.Will] === 0
  const number = left[Actor.Wins]! + right[Actor.Wins]! + (end ? 0 : 1)
  if (round.textContent !== String(number)) {
    round.textContent = String(number)
    scoreboard.dataset.round = String(number)
  }
  if (touring && finished && !end) {
    // Wait until this frame has been submitted before changing the orbit.
    queueMicrotask(() => {
      if (touring && current === i) watch((i + 1) % entries.length)
    })
  }
  finished = end
  for (const [side, ui] of fighters.entries()) {
    const row = side ? right : left
    const will = Math.ceil(row[Actor.Will]!)
    const move = row[Actor.Move]
    const action = move === Move.Invoke ? (side ? duel.counter : duel.spell) : verbs[move!]!
    const wins = row[Actor.Wins]!
    const tally = wins + (wins === 1 ? ' win' : ' wins')
    if (ui.move.textContent !== action) ui.move.textContent = action
    if (ui.wins.textContent !== tally) ui.wins.textContent = tally
    if (ui.bar.getAttribute('aria-valuenow') !== String(will)) {
      ui.fill.style.transform = 'scaleX(' + will / 100 + ')'
      ui.bar.setAttribute('aria-valuenow', String(will))
    }
  }
}

let dismiss = 0
function notice(text: string) {
  const status = get('#notice')
  status.textContent = text
  status.hidden = false
  clearTimeout(dismiss)
  dismiss = window.setTimeout(() => {
    status.hidden = true
  }, 6000)
}

function show(content: string) {
  playback(false)
  world?.pause(true)
  get('article').innerHTML = content
  const volume = document.querySelector<HTMLInputElement>('#volume')
  if (volume)
    volume.oninput = () => {
      musicLevel = volume.valueAsNumber / 100
      mixMusic()
      volume.style.setProperty('--progress', volume.value + '%')
    }
  const effectVolume = document.querySelector<HTMLInputElement>('#effect-volume')
  if (effectVolume)
    effectVolume.oninput = () => {
      fx.volume = effectVolume.valueAsNumber / 100
      mixMusic()
      effectVolume.style.setProperty('--progress', effectVolume.value + '%')
    }
  const musicToggle = document.querySelector<HTMLButtonElement>('#enable-music')
  const fxToggle = document.querySelector<HTMLButtonElement>('#enable-fx')
  if (musicToggle) musicToggle.onclick = () => void setMusic(audio.paused)
  if (fxToggle) fxToggle.onclick = () => void setEffects(!fx.enabled)
  audioStatus()
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  get('#close').focus({ preventScroll: true })
}
function checkPause() {
  world?.pause(dialog.open || document.hidden)
}
dialog.onclose = checkPause
document.addEventListener('visibilitychange', checkPause)
get('#close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
get('#guide').onclick = () =>
  show(`
  <div class="rubric">Liber Novus</div><h2 id="heading">A guide to the atlas</h2>
  <div class="volume">
    <label for="volume">Music</label>
    <input id="volume" type="range" value="${Math.round(musicLevel * 100)}" min="0" max="100" style="--progress:${musicLevel * 100}%">
    <button id="enable-music" aria-label="Music"></button>
  </div>
  ${
    threeD
      ? `<div class="volume">
    <label for="effect-volume">Effects</label>
    <input id="effect-volume" type="range" value="${Math.round(fx.volume * 100)}" min="0" max="100" style="--progress:${fx.volume * 100}%">
    <button id="enable-fx" aria-label="Duel effects"></button>
  </div>`
      : ''
  }
  <p>What gives a life meaning? Begin with the symbol that draws your eye. Each opens a scene from Carl Jung’s <em>The Red Book</em>, retold here, followed by a personal reflection and a question.</p>
  <p>The eight outer symbols sit at the tips of four axes, like the corners of a diamond in four dimensions. Each pair holds a tension to explore.</p>
  <ul><li>Soul and Death</li><li>Desert and Tree of Life</li><li>Shadow and Sun</li><li>Serpent and Egg</li></ul>
  <p>Move the slider or press play to rotate through the fourth dimension. Watch which symbols come closer. The Self holds the center.</p>
  ${
    threeD
      ? `<p>Drag or use the arrow keys to orbit. Pinch or scroll to zoom. Pan with two fingers or Shift and drag. The circular arrow resets the view.</p>
  <p>Free flight lets you travel through the constellation. Drag to look around. Fly with WASD or the on-screen stick. Rise with E or descend with Q.</p>
  <p><strong>Watch duels</strong> opens a close view of the central pair. Tap any terrace to see its duel. The two bars show each figure’s remaining will. Both return after each round. Press pause to freeze all nine duels. Turn on <strong>Auto tour</strong> to travel to the next island at the end of each round.</p>
  <p>Each pair acts on its own. The figures read distance, fatigue and one another’s movements. Their powers come from the same symbol. These duels are original interpretations.</p>
  <p>Select an island to fly there. Close its reading to explore up close. Use the arrows beside its name to travel, or Escape to return.</p>`
      : '<p>Drag to turn the map. Use + to zoom in, then drag to pan. The circular arrow restores the opening view.</p>'
  }
  <p>Music · <em>Vespers for the Soul</em> for pipe organ, strings, harp, bells and choir.</p>
  <small>The geometry, pairings and illustrations are original interpretations. The chapter references point to <em>Liber Novus</em>, edited by Sonu Shamdasani.</small>`)
function index() {
  show(`<div class="rubric">Liber Novus</div><h2 id="heading">Symbol index</h2>
  <div class="list">${entries
    .map(({ id, name, theme }, i) => `<button data-entry="${i}">${art(id)}${name}<em>${theme}</em></button>`)
    .join('')}</div>`)
}
get('#index').onclick = index
function panel(open: boolean) {
  if (open && watching) showScore(false)
  reading.hidden = !open
  world?.panel(open)
  get('#expand').setAttribute('aria-expanded', String(open))
}
function showScore(show: boolean) {
  watching = show
  finished = false
  if (!show) setTour(false)
  mixMusic()
  scoreboard.hidden = !show
  app.classList.toggle('watching', show)
}

function home() {
  showScore(false)
  current = -1
  app.classList.remove('visiting', 'flying')
  reading.hidden = true
  world?.focus(-1)
}
function watch(i: number) {
  visit(i, true)
}
get('#duels').onclick = () => watch(8)

function visit(i: number, battle = false) {
  playback(false)
  dialog.close()
  current = i
  showScore(battle)
  const duel = encounters[i]!
  app.classList.remove('flying')
  app.classList.add('visiting')
  const item = entries[i]!
  const opposite = i === 8 ? 0 : (i + 4) % 8
  get('#expand').innerHTML = icon('book') + item.name
  get('.text').innerHTML = `
    <div class="rubric">${item.theme}</div>
    <h2 id="landmark-title">${item.name}</h2>
    <small>${item.source}</small>
    <button id="watch">${icon('duel')} Watch duel</button>
    <p>${item.story}</p>
    <div class="divider">${rose}</div>
    <p>${item.thought}</p>
    <blockquote>${item.question}</blockquote>
    <section class="legend">
      <h3>${duel.keeper} <em>&amp;</em> ${duel.shade}</h3>
      <small>${duel.regalia}</small>
      <p>${duel.tension}</p>
    </section>
    <button class="crossing" data-entry="${opposite}">Visit ${entries[opposite]!.name} ${icon('right')}</button>`
  get('.text').scrollTop = 0
  get('#watch').onclick = () => watch(i)
  panel(!battle)
  world?.focus(i, !battle, battle)
  if (battle) {
    for (const [side, ui] of fighters.entries()) {
      const name = side ? duel.shade : duel.keeper
      ui.name.textContent = name
      ui.bar.setAttribute('aria-label', name + ' · will')
      ui.bar.style.setProperty('--tint', '#' + (side ? duel.ember : duel.light).toString(16).padStart(6, '0'))
    }
    if (document.activeElement === document.body) get('#expand').focus({ preventScroll: true })
  } else get('#fold').focus({ preventScroll: true })
}
get('#fold').onclick = () => panel(false)
get('#home').onclick = home
get('#fly').onclick = () => {
  playback(false)
  app.classList.add('flying')
  world?.startFlight()
}
get('#expand').onclick = () => panel(!!reading.hidden)
get('#prev').onclick = () => visit((current + entries.length - 1) % entries.length, watching)
get('#next').onclick = () => visit((current + 1) % entries.length, watching)
window.addEventListener('keydown', (e) => {
  if (!dialog.open && e.key === 'Escape' && (current >= 0 || app.classList.contains('flying'))) home()
})
function read(i: number) {
  if (threeD) {
    visit(i)
    return
  }
  const item = entries[i]!
  const opposite = i === 8 ? 0 : (i + 4) % 8
  show(`<div class="plate">${art(item.id)}</div>
    <div class="rubric">${item.theme}</div>
    <h2 id="heading">${item.name}</h2>
    <small>${item.source}</small><p>${item.story}</p>
    <div class="divider">${rose}</div>
    <p>${item.thought}</p>
    <blockquote>${item.question}</blockquote>
    <div class="follow">
      <button id="back">${icon('index')} Index</button>
      <button data-entry="${opposite}">${entries[opposite]!.name} ${icon('right')}</button>
    </div>`)
  get('#back').onclick = index
}
get('#app').addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>('[data-entry]')
  if (button && !(button.classList.contains('node') && moved && e.detail)) read(Number(button.dataset.entry))
})
for (const button of document.querySelectorAll('button[aria-label]'))
  button.setAttribute('title', button.getAttribute('aria-label')!)

function switchMode(enable: boolean) {
  playback(false)
  if (current >= 0 || app.classList.contains('flying')) home()
  threeD = enable
  audioStatus()
  setZoom(1)
  spin = tilt = 0
  app.classList.toggle('night', enable)
  app.classList.remove('loading')
  field.hidden = enable
  world?.visible(enable)
  mode.innerHTML = enable ? icon('paper') + ' 2D map' : icon('cube') + ' 3D map'
  mode.title = enable ? 'Switch to illustrated 2D map' : 'Explore in 3D'
  render()
}

async function start3D() {
  app.classList.add('loading')
  mode.disabled = true
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    })
    if (!context || !window.WebAssembly) return unavailable()
    const { buildWorld } = await import('./world')
    world = await buildWorld(host, context, {
      select: visit,
      fallback: unavailable,
      watch,
      status,
      sound: (source, cue, pan, gain) => fx.play(source, cue, pan, gain),
    })
    world.setFighting(fighting)
    switchMode(true)
  } catch (error) {
    console.warn('3D view unavailable', error)
    unavailable()
  } finally {
    mode.disabled = false
  }
}

function unavailable() {
  switchMode(false)
  world = undefined
  host.replaceChildren()
  notice('3D needs WebGL 2 and WebAssembly. The illustrated map is ready.')
}
mode.onclick = () => {
  if (world) switchMode(!threeD)
  else void start3D()
}
void start3D()
