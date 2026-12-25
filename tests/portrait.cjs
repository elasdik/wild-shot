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
    for (let [width, height] of [[390, 844]]) {
      let mobile = width < 1000,
        p = await browser.newPage({
          viewport: { width, height },
          hasTouch: mobile,
          isMobile: mobile,
          deviceScaleFactor: 3,
        })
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
      await p.goto(process.argv[2] || 'http://127.0.0.1:' + server.address().port + '/')

      await p.waitForFunction(() => window.GAME && world && rig)
      await p.tap('#menu .primary')
      await p.waitForFunction(() => G.state === 'play')
      assert.equal(await ev('devicePixelRatio'), 3)
      for (let i = 0; i < 5; i++) {
        await ev('select(' + i + ')')
        await wait(400)
        await shot('portrait' + i)
        for (let left of [false, true]) {
          await ev('pref("left",' + left + ')')
          await p.tap('#aim')
          if (i === 1) assert.ok(await ev('nearest().best<.008'))
          await shot('portraitAim' + i + (left ? 'L' : 'R'))
          const blocked = await p.evaluate(() =>
            Array.from(document.querySelectorAll('#hud button'))
              .filter((b) => {
                const r = b.getBoundingClientRect()
                return (
                  r.width > 0 &&
                  (r.left < 0 ||
                    r.top < 0 ||
                    r.right > innerWidth ||
                    r.bottom > innerHeight ||
                    (r.left < innerWidth / 2 + 28 &&
                      r.right > innerWidth / 2 - 28 &&
                      r.top < innerHeight / 2 + 28 &&
                      r.bottom > innerHeight / 2 - 28))
                )
              })
              .map((b) => b.id),
          )
          assert.deepEqual(blocked, [])
          assert.match(await p.locator('#ammo').innerText(), /Weapons/)
          await p.tap('#aim')
        }
        console.log('DPR 3 portrait controls clear:', i)
      }
      await p.tap('#ammo')
      await p.locator('#grid button').nth(11).tap()
      await p.waitForFunction(() => heldId === 11)
      await p.tap('#aim')
      await shot('portraitBow')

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
