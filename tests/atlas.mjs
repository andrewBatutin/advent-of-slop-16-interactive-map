// Run against a local build under a Pages-like subdirectory, or pass a live URL.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { tmpdir } from 'node:os'

const type = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
}
const prefix = '/advent-of-slop-16-interactive-map/'
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const file = resolve('dist', path.slice(prefix.length) || 'index.html')
  if (!path.startsWith(prefix) || !file.startsWith(resolve('dist') + sep)) return res.writeHead(404).end()
  try {
    const bytes = await readFile(file)
    res.writeHead(200, {
      'Content-Type': type[extname(file)] || 'application/octet-stream',
      'Content-Length': bytes.length,
    })
    res.end(bytes)
  } catch {
    res.writeHead(404).end()
  }
})
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  let url = process.argv[2]
  if (!url) {
    await new Promise((done) => server.listen(0, '127.0.0.1', done))
    url = 'http://127.0.0.1:' + server.address().port + prefix
  }
  const errors = []
  const loaded = new Set()
  async function open(options = {}, fallback = false) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, ...options })
    page.setDefaultTimeout(10000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
      loaded.add(r.url())
    })
    if (fallback)
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (name, ...rest) {
          return name === 'webgl2' ? null : original.call(this, name, ...rest)
        }
      })
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.waitForSelector('#app:not(.loading)')
    await page.evaluate(() => document.fonts.ready)
    return page
  }
  async function capture(page, id) {
    await page.screenshot({ path: resolve(tmpdir(), 'atlas-' + id + '.png') })
  }
  const page = await open()
  const is = (selector) => page.locator(selector).isVisible()
  const click = (selector) => page.locator(selector).click()
  const frames = async (p = page) =>
    p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  await page.waitForSelector('#world canvas')
  assert.equal(await page.locator('.site-label:visible').count(), 9)
  assert.ok([...loaded].some((url) => url.endsWith('.wasm')))
  assert.equal(await page.locator('advent-badge').getAttribute('day'), '16')
  assert.equal(await page.locator('advent-badge').getAttribute('name'), 'Interactive map')
  assert.ok(![...loaded].some((url) => url.endsWith('.mp3')))
  await capture(page, 'preview')
  console.log('3D map, WebAssembly, Day 16 and preview verified on', url)

  // Test delivery and decoding, not just the button label.
  await click('#sound')
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 0.2)
  const audio = page.locator('audio')
  assert.ok(await audio.evaluate((el) => el.duration > 150 && el.loop && !el.muted))
  await click('#guide')
  await page.locator('#volume').press('ArrowLeft')
  assert.equal(await audio.evaluate((el) => el.volume), 0.63)
  await click('#close')
  await click('#sound')
  assert.ok(await audio.evaluate((el) => el.paused))
  await click('#sound')
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 0.55)
  await click('#sound')
  console.log('Score start, volume, pause and resume verified')

  const soul = page.locator('[data-landmark=soul]')
  const anchor = () => soul.evaluate((el) => el.style.transform)
  const before = await anchor()
  await page.mouse.move(489, 375)
  await page.mouse.down()
  await page.mouse.move(668, 421, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(220)
  assert.notEqual(before, await anchor())
  assert.equal(await is('#reading'), false)
  await page.mouse.wheel(0, -64)
  await click('#reset')
  await click('#play')
  await page.waitForTimeout(620)
  await click('#play')
  assert.ok((await page.locator('#turn').evaluate((el) => el.valueAsNumber)) > 0)
  await page.locator('#turn').press('End')
  assert.equal(await page.locator('output').textContent(), '360°')
  await click('#reset')
  await page.waitForTimeout(990)
  await page.mouse.move(0, 0)

  // Ray-pick the central mesh rather than clicking the HTML label.
  await page.mouse.click(600, 236)
  await page.waitForSelector('#reading')
  assert.equal(await page.textContent('#landmark-title'), 'The Self')
  await click('#fold')
  assert.equal(await is('#reading'), false)
  await click('#expand')
  await click('#next')
  assert.equal(await page.textContent('#landmark-title'), 'The Soul')
  await click('.crossing')
  assert.equal(await page.textContent('#landmark-title'), 'Death')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(920)

  await click('#fly')
  await page.waitForTimeout(420)
  await capture(page, 'flight')
  const start = await page.locator('[data-landmark=self]').evaluate((el) => el.style.transform)
  await page.keyboard.down('d')
  await page.waitForTimeout(420)
  await page.keyboard.up('d')
  await page.keyboard.down('e')
  await page.waitForTimeout(340)
  await page.keyboard.up('e')
  await page.waitForTimeout(150)
  assert.notEqual(await page.locator('[data-landmark=self]').evaluate((el) => el.style.transform), start)
  await click('#home')
  await page.waitForTimeout(1100)
  console.log('Orbit, projection, ray picking, visits, crossings and flight verified')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await frames()
  for (const label of await page.locator('.site-label').all()) {
    const title = await label.textContent()
    await label.click()
    assert.equal(await page.textContent('#landmark-title'), title)
    await frames()
    await click('#home')
    await frames()
  }
  await click('#index')
  await page.locator('.list button').nth(2).click()
  assert.equal(await page.textContent('#landmark-title'), 'The Shadow')
  await click('#home')
  await click('#mode')
  await page.waitForSelector('#field')
  for (const node of await page.locator('.node').all()) {
    await node.click()
    assert.equal(await page.textContent('#heading'), await node.textContent())
    await page.keyboard.press('Escape')
  }
  await click('#plus')
  assert.ok(await is('.zoomed'))
  await click('#minus')
  await click('#mode')
  assert.ok(await is('#world canvas'))
  await page.close()
  console.log('All nine symbols verified in 3D and 2D')

  const phone = await open({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  })
  const cdp = await phone.context().newCDPSession(phone)
  const touch = (type, points) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  await capture(phone, 'phone')
  await phone.locator('[data-landmark=soul]').tap()
  await phone.waitForSelector('#reading')
  await phone.waitForTimeout(1150)
  await capture(phone, 'reading')
  await phone.tap('#home')
  await phone.waitForTimeout(1050)
  const transform = () => phone.locator('[data-landmark=soul]').evaluate((el) => el.style.transform)
  const initial = await transform()
  await touch('touchStart', [
    [142, 414],
    [232, 414],
  ])
  await touch('touchMove', [
    [110, 396],
    [279, 422],
  ])
  await touch('touchEnd', [])
  await phone.waitForTimeout(410)
  assert.notEqual(initial, await transform())
  assert.equal(await phone.locator('#reading').isVisible(), false)
  await phone.tap('#reset')
  await phone.tap('#fly')
  await phone.waitForTimeout(480)
  const stick = await phone.locator('#stick').boundingBox()
  const thumb = () => phone.locator('#stick span').evaluate((el) => el.style.transform)
  await touch('touchStart', [[stick.x + 57, stick.y + 35]])
  await touch('touchMove', [[stick.x + 80, stick.y + 20]])
  await phone.waitForTimeout(300)
  assert.ok((await thumb()).startsWith('translate'))
  await touch('touchEnd', [])
  await phone.waitForTimeout(140)
  assert.equal(await thumb(), '')
  await phone.tap('#home')
  await phone.waitForTimeout(1200)
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [820, 390],
    [768, 1024],
    [1024, 768],
    [1366, 768],
  ]) {
    await phone.setViewportSize({ width, height })
    await phone.waitForTimeout(360)
    const count = await phone.locator('.site-label:visible').count()
    assert.equal(count, 9, `Missing labels on ${width} by ${height}`)
    await capture(phone, width)
  }
  await phone.close()
  const classic = await open({}, true)
  assert.ok(await classic.locator('#field').isVisible())
  await classic.locator('.node.soul').click()
  assert.equal(await classic.textContent('#heading'), 'The Soul')
  console.log('Touch, pinch, joystick, responsive layouts and non-WebGL fallback verified')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
