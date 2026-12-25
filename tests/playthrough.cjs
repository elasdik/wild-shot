const fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict'),
  http = require('http')
const { chromium } = require(
  process.env.PLAYWRIGHT_PATH || '../../dad-saved-work/build/node_modules/playwright',
)
const server = http.createServer((req, res) => {
  let file = path.resolve('.' + (req.url === '/' ? '/index.html' : req.url))
  if (!file.startsWith(process.cwd() + path.sep) || !fs.existsSync(file)) {
    res.writeHead(404)
    return res.end()
  }
  res.setHeader(
    'Content-Type',
    { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }[
      path.extname(file)
    ] || 'text/plain',
  )
  fs.createReadStream(file).pipe(res)
})
fs.mkdirSync('tests/shots', { recursive: true })
async function run() {
  server.listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'],
  })
  let errors = []
  try {
    for (let [width, height] of [
      [1440, 830],
      [844, 390],
      [390, 844],
    ]) {
      let mobile = width < 1000,
        p = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile })
      p.on('console', (m) => {
        if (m.type() === 'error' || /shader error/i.test(m.text())) {
          errors.push(m.text())
          console.log(m.text().slice(0, 700))
        }
      })
      p.on('pageerror', (e) => {
        errors.push(e)
        console.log(e.stack)
      })
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url())
      })
      let wait = (n) => p.waitForTimeout(n),
        ev = (s) => p.evaluate(s),
        shot = async (name) => {
          await wait(180)
          await p.screenshot({ path: 'tests/shots/' + name + '.jpg', quality: 86 })
        }
      await p.goto('http://127.0.0.1:' + server.address().port + '/')
      await p.waitForFunction(() => window.GAME && world && rig)
      let mouse = [720, 415]
      for (let l = 0; l < 5; l++) {
        if (l) {
          await p.goto('http://127.0.0.1:' + server.address().port + '/')
          await p.waitForFunction(() => window.GAME && world && rig)
        }
        await p.locator('#locations button').nth(l).click()
        await p.waitForFunction((l) => world && G.loc === l && $('loading').hidden, l)
        await p.click('#arm')
        await p.locator('#grid button').nth([0, 7, 13, 6, 6][l]).click()
        await p.click('#menu .primary')
        await p.waitForFunction(() => G.state === 'play' && heldId === G.weapon)
        let started = Date.now(),
          j = 0
        const fire = async (button = 'left') => {
          await p.mouse.down({ button })
          await wait(58)
          await p.mouse.up({ button })
        }
        let targets = await ev('G.targets.length')
        let hits = []
        while (Date.now() - started < 60000) {
          let index = j % targets
          await p.keyboard.press('Space')
          if (await ev('G.aim')) await fire('right')
          if (j % 4 === 3) {
            let key = j % 8 === 3 ? 'a' : 'd'
            await p.keyboard.down(key)
            await wait(240)
            await p.keyboard.up(key)
          }
          let look = async () => {
            let [dx, dy, isLocked] = await ev(
              `(()=>{let v=point(G.targets[${index}]).sub(camera.position),k=(.0004+opt.sensitivity*.000036)/(G.aim?G.zoom:1);return [(yaw-Math.atan2(-v.x,-v.z))/k,(pitch-Math.asin(v.y/v.length()))/k,locked]})()`,
            )
            if (Math.hypot(dx, dy) < 1.5) return
            let f = Math.min(1, 255 / Math.max(1, Math.hypot(dx, dy)))
            dx = Math.round(dx * f)
            dy = Math.round(dy * f)
            if (isLocked) {
              mouse[0] += dx
              mouse[1] += dy
              await p.mouse.move(...mouse, { steps: 3 })
            } else {
              await p.mouse.move(720, 415)
              await p.mouse.down()
              await p.mouse.move(720 + dx, 415 + dy, { steps: 3 })
              await p.mouse.up()
            }
          }
          for (let n = 0; n < 4; n++) await look()
          if (j % 3 !== 2) {
            await fire('right')
            if (l === 1) await p.mouse.wheel(0, -100)
          }
          await p.keyboard.down('Shift')
          for (let n = 0; n < 3; n++) await look()
          if (j % 3 === 0) await shot('round' + l + '-' + j)
          await p.waitForFunction(() => !G.reload)
          let before = await ev('G.hits')
          await fire()
          await p.keyboard.up('Shift')
          await wait(l === 1 ? 2600 : 880)
          if (j % 3 === 1) await shot('round' + l + '-' + j)
          if ((await ev('G.hits')) > before) hits.push(index)
          if (j % 6 === 5 || (await ev('!G.ammo'))) await p.keyboard.press('r')
          await wait(1150)
          assert.equal(await ev('G.state'), 'play')
          assert.ok(await ev('G.targets.every(t=>Number.isFinite(t.root.position.y))'))
          j++
        }
        console.log(l, Date.now() - started, await ev('[G.shots,G.hits,G.score,G.fps]'), hits)
        await p.keyboard.press('Escape')
        await wait(180)
      }

      assert.deepEqual(errors, [])
      await p.close()
      break
    }
  } finally {
    await browser.close()
  }
}
run()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => server.close())
