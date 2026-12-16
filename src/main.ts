import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/eb-garamond/latin-400-italic.css'
import '@fontsource/eb-garamond/latin-600.css'
import '@fontsource/cinzel/latin-600.css'
import './style.css'
import { entries } from './entries'
import { sky, rose, corner, dial } from './art'

const paths = {
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  sound: 'M2 10v4M6 6v12M10 2v20M14 7v10M18 5v14M22 10v4',
  index: 'M3 3H9V9H3ZM15 3H21V9H15ZM3 15H9V21H3ZM15 15H21V21H15Z',
  minus: 'M5 12H19', plus: 'M5 12H19M12 5V19',
  reset: 'M4 4V10H10M4 10A8.2 8.2 0 1 1 5 17',
  play: 'M7 4V20L20 12Z', pause: 'M6 4H10V20H6ZM15 4H19V20H15Z',
  close: 'M5 5L19 19M5 19L19 5',
  left: 'M20 12H4M11 5L4 12L11 19', right: 'M4 12H20M13 5L20 12L13 19',
}
function icon(key: keyof typeof paths) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}" /></svg>`
}

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const art = (id: string) => `<img draggable="false" src="./art/${id}.webp" alt="">`
const openers = entries.map(({id,name},i) =>
  `<button data-entry="${i}" class="node ${id}">${art(id)}<span>${name}</span></button>`).join('')

get('#app').innerHTML = `
  <div class="landscape">${sky()}<div class="west"></div><div class="east"></div></div>
  <div class="frame">${corner.repeat(4)}</div>
  <header>
    <div class="rubric">${rose} Liber Novus</div>
    <h1>Atlas <em>of the</em> Soul</h1>
    <p>A four-dimensional map of meaning<br> after C. G. Jung’s <em>The Red Book</em></p>
  </header>
  <nav aria-label="About the map">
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
  <footer>
    <button id="index">${icon('index')} Symbol index</button>
    <div class="dimension">
      <label for="turn">Fourth dimension</label>
      <div class="axis">
        <button id="play" aria-label="Play rotation">${icon('play')}</button>
        <input type="range" min="0" max="360" value="0" id="turn" aria-label="Fourth dimension rotation">
        <output for="turn">0°</output>
      </div>
    </div>
    <div class="tools">
      <button id="minus" aria-label="Zoom out">${icon('minus')}</button>
      <button id="plus" aria-label="Zoom in">${icon('plus')}</button>
      <button id="reset" aria-label="Reset view">${icon('reset')}</button>
    </div>
  </footer>
  <dialog aria-labelledby="heading">
    <button id="close" aria-label="Close">${icon('close')}</button>
    <article></article>
  </dialog>
`

const field = get('#field')
const map = get('.map')
const turn = get<HTMLInputElement>('#turn')
const output = get('output')
const play = get('#play')
const dialog = get<HTMLDialogElement>('dialog')
const nodes = Array.from(document.querySelectorAll<HTMLButtonElement>('.node'))
const lines = Array.from(document.querySelectorAll<SVGPathElement>('.edges path'))
const { PI, sin, cos } = Math
let angle = 0, spin = 0, tilt = 0, zoom = 1, panX = 0, panY = 0
let playing = false, lastFrame = 0, frame = 0

// The first four vectors form an orthonormal basis in R⁴ (up to √2).
// Their negatives complete a 16-cell. Turn in XY and ZW at different rates,
// then tilt the 3D view in YZ. Perspective uses both depth coordinates.
function project(index: number) {
  const a = index * PI/4 - PI/2
  const t = angle * PI/180
  const x = cos(a + t + spin)
  const y = sin(a + t + spin)
  const z = cos(3*a - 2*t)
  const w = sin(3*a - 2*t)
  const depth = z*cos(tilt) + y*sin(tilt)
  const vertical = y*cos(tilt) - z*sin(tilt)
  const scale = 1 / (1 - .088*w - .052*depth)
  return {x: 365*x*scale, y: 365*vertical*scale, scale}
}

function render() {
  const points = Array.from({length:8}, (_,i) => project(i))
  const edges = ['', '', '']
  const narrow = map.clientWidth > innerWidth * .72
  points.forEach(({x,y,scale},i) => {
    const node = nodes[i]!
    node.style.left = (50+x/10)+'%'
    node.style.top = (50+y/10)+'%'
    node.style.setProperty('--scale', String(scale))
    // Keep long labels on the paper near the two outer margins.
    const inset = i===5 ? 190 : 140
    const shift = narrow ? clamp(x,500-inset)-x : 0
    node.style.setProperty('--shift', shift / (10*scale)+'cqw')
    node.style.zIndex = String(Math.round(scale*100))
    // Each point is connected to all others except its antipode.
    for(let step = 1; step <= 3; step++) {
      const next = points[(i+step)%8]!
      edges[step-1] += `M${x} ${y}L${next.x} ${next.y}`
    }
  })
  lines.forEach((line,i) => line.setAttribute('d',edges[i]!))
  output.textContent = Math.round(angle)+'°'
  turn.value = String(Math.round(angle))
  turn.style.setProperty('--progress', angle/3.6+'%')
}

function tick(now: number) {
  angle = (angle + Math.min(100,now-lastFrame)*.009)%360
  lastFrame = now
  render()
  frame = requestAnimationFrame(tick)
}
function playback(run: boolean) {
  playing = run
  cancelAnimationFrame(frame)
  play.setAttribute('aria-label',run?'Pause rotation':'Play rotation')
  play.title = play.getAttribute('aria-label')!
  play.innerHTML = icon(run?'pause':'play')
  if(run) {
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
const clamp = (v:number, max:number) => Math.max(-max,Math.min(max,v))
function setZoom(value:number) {
  zoom = Math.min(2.5, Math.max(.75,value))
  get('#app').classList.toggle('zoomed',zoom>1)
  const limit = Math.max(0, (zoom-1)*map.clientWidth/2)
  panX = clamp(panX,limit)
  panY = clamp(panY,limit)
  map.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`
  get<HTMLButtonElement>('#minus').disabled = zoom<=.75
  get<HTMLButtonElement>('#plus').disabled = zoom>=2.5
}
get('#plus').onclick = () => setZoom(zoom+.25)
get('#minus').onclick = () => setZoom(zoom-.25)
get('#reset').onclick = () => {
  playback(false)
  angle = spin = tilt = 0
  setZoom(1)
  render()
}
window.onresize = () => {setZoom(zoom); render()}
field.onwheel = e => {
  if (e.ctrlKey) return
  e.preventDefault()
  setZoom(zoom * Math.exp(-e.deltaY*.002))
}
let start: {x:number,y:number,id:number,spin:number,tilt:number,px:number,py:number}|undefined
let moved = false
field.onpointerdown = e => {
  if(e.button!==0 || !e.isPrimary) return
  moved = false
  ;(e.target as Element).setPointerCapture(e.pointerId)
  start = {x:e.clientX,y:e.clientY,id:e.pointerId,spin,tilt,px:panX,py:panY}
}
field.onpointermove = e => {
  if(!start || start.id!==e.pointerId) return
  const dx = e.clientX-start.x, dy = e.clientY-start.y
  if(!moved && Math.hypot(dx,dy)<5) return
  field.setPointerCapture(e.pointerId)
  moved = true
  if(zoom>1) {
    panX=start.px+dx
    panY=start.py+dy
    setZoom(zoom)
  } else {
    spin = start.spin+dx*5/map.clientWidth
    tilt = clamp(start.tilt+dy/map.clientWidth,.23)
    render()
  }
}
field.onpointerup = field.onpointercancel = () => {start=undefined}
render()

let audio: AudioContext|undefined
let volume: GainNode
const sound = get('#sound')
sound.onclick = async () => {
  if(!audio) {
    audio = new AudioContext()
    volume = audio.createGain()
    volume.gain.value = 0
    volume.connect(audio.destination)
    for(const hz of [110,164.81,220,277.18,329.63,441]) {
      const drone = audio.createOscillator()
      const gain = audio.createGain()
      const pulse = audio.createOscillator()
      const depth = audio.createGain()
      drone.frequency.value = hz
      pulse.frequency.value = hz/3700
      depth.gain.value = gain.gain.value = 3/hz
      pulse.connect(depth).connect(gain.gain)
      drone.connect(gain).connect(volume)
      drone.start()
      pulse.start()
    }
  }
  await audio.resume()
  const on = sound.getAttribute('aria-pressed')==='false'
  volume.gain.setTargetAtTime(on?1:0,audio.currentTime,.16)
  sound.setAttribute('aria-pressed',String(on))
  sound.innerHTML = icon('sound')+(on?' Sound on':' Sound off')
}

function show(content:string) {
  playback(false)
  get('article').innerHTML = content
  dialog.showModal()
  dialog.scrollTop = 0
  get('#close').focus({preventScroll:true})
}
get('#close').onclick = () => dialog.close()
dialog.onclick = e => { if (e.target===dialog) dialog.close() }
get('#guide').onclick = () => show(`
  <div class="rubric">Liber Novus</div><h2 id="heading">A guide to the atlas</h2>
  <p>What gives a life meaning? Begin with the symbol that draws your eye. Each opens a scene from Carl Jung’s <em>The Red Book</em>, retold here, followed by a personal reflection and a question.</p>
  <p>The eight outer symbols sit at the tips of four axes, like the corners of a diamond in four dimensions. Each pair holds a tension to explore.</p>
  <ul><li>Soul and Death</li><li>Desert and Tree of Life</li><li>Shadow and Sun</li><li>Serpent and Egg</li></ul>
  <p>Drag to turn the view. Move the slider or press play to rotate the shape through the fourth dimension. Watch which symbols come closer. The Self holds the center.</p>
  <p>Use + to zoom in, then drag to pan. The circular arrow restores the opening view.</p>
  <small>The geometry, pairings and illustrations are original interpretations. The chapter references point to <em>Liber Novus</em>, edited by Sonu Shamdasani.</small>`)
function index() {
  show(`<div class="rubric">Liber Novus</div><h2 id="heading">Symbol index</h2>
  <div class="list">${entries.map(({id,name,theme},i) =>
    `<button data-entry="${i}">${art(id)}${name}<em>${theme}</em></button>`).join('')}</div>`)
}
get('#index').onclick = index
function read(i:number) {
  const item = entries[i]!
  const opposite = i===8 ? 0 : (i+4)%8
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
get('#app').addEventListener('click',e=>{
  const button = (e.target as Element).closest<HTMLButtonElement>('[data-entry]')
  if(button && !(button.classList.contains('node') && moved && e.detail)) read(Number(button.dataset.entry))
})
for(const button of document.querySelectorAll('button[aria-label]')) button.setAttribute('title',button.getAttribute('aria-label')!)
