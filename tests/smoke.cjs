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
      await p.goto(process.argv[2] || 'http://127.0.0.1:' + server.address().port + '/')
      await p.waitForFunction(() => window.GAME && world && rig)
      await wait(350)
      await shot('menu' + width)
      assert.equal(errors.length, 0)
      await p.click('#menu header button:first-child')
      await p.waitForSelector('#panel a')
      assert.ok((await p.locator('#panel a').count()) > 30)
      await p.click('#panel header button')
      await p.click('.primary')
      await wait(300)
      await shot('play' + width)
      console.log(
        width,
        'initial resources bytes',
        await ev("performance.getEntriesByType('resource').reduce((a,r)=>a+r.encodedBodySize,0)"),
      )
      console.log(
        width,
        'fps',
        await ev(
          'new Promise(resolve=>{let n=0,t=performance.now();function count(now){n++;if(now-t>1200)resolve(Math.round(n*1000/(now-t)));else requestAnimationFrame(count)}requestAnimationFrame(count)})',
        ),
      )
      if (mobile) {
        await p.tap('#fire')
        await p.tap('#aim')
        await wait(400)
        assert.equal(await ev('GAME.shots'), 1)
        await shot('aim' + width)
        await p.tap('#reload')
        assert.ok(await ev('G.reload>0'))
        await p.tap('#ammo')
        await p.locator('#grid button').nth(2).tap()
        assert.equal(await ev('G.weapon'), 2)
        await p.tap('#top button')
        assert.equal(await ev('G.state'), 'pause')
        await p.close()
        continue
      }
      if (process.env.PROFILE) {
        for (let q of ['Low', 'Ultra']) {
          await ev("pref('quality','" + q + "')")
          for (let l = 0; l < 5; l++) {
            await ev('select(' + l + ')')
            await wait(1650)
            console.log(JSON.stringify(await require('./profile.cjs')(p)))
            await shot(q + l)
            await ev('equip(6)')
            await ev('aimAt(G.targets[G.loc===0?1:G.loc>=3?3:0]);aim();G.zoom=8')
            await shot(q + 'zoom' + l)
            await ev('equip(0)')
          }
        }
        await p.close()
        break
      }
      for (let l = 0; l < 5; l++) {
        await ev('select(' + l + ')')
        await wait(650)
        await shot('loc' + l)
        console.log('location', l, await ev('GAME.fps'))
        if (process.env.CARDS)
          fs.writeFileSync(
            'assets/card' + l + '.webp',
            Buffer.from(
              await ev(
                `(()=>{let c=document.createElement('canvas');c.width=560;c.height=320;renderer.clear();renderer.render(world,camera);c.getContext('2d').drawImage(canvas,0,0,560,320);return c.toDataURL('image/webp').split(',')[1]})()`,
              ),
              'base64',
            ),
          )
      }
      await ev('select(3)')
      await ev('choose(6);aimAt(G.targets[0]);aim();G.zoom=3.2')
      await shot('animal')
      await ev('select(1)')
      await ev('choose(7);aimAt(G.targets[0]);aim();G.lastHit=null')
      await shot('everest')
      await p.mouse.click(720, 415)
      await wait(800)
      assert.equal(await ev('G.lastHit'), 'Steel')
      await ev('finishCam();next=0;choose(7);aimAt(G.targets[5]);aim();G.zoom=25;G.lastHit=null')
      await shot('far')
      await p.mouse.down()
      await wait(50)
      await p.mouse.up()
      await wait(3100)
      assert.equal(await ev('G.lastHit'), 'Steel', '1500m hit')
      await ev('finishCam();next=0;select(0)')
      await ev('arsenal()')
      await shot('armory')
      await ev('resume()')
      if (!process.env.QUICK)
        for (let i = 0; i < 14; i++) {
          await ev('equip(' + i + ')')
          await ev('aimAt(G.targets[1])')
          await shot('hip' + i)
          await p.mouse.click(720, 415, { button: 'right' })
          await ev('aimAt(G.targets[1])')
          await shot('ads' + i)
          let count = await ev('G.shots')
          await p.mouse.down()
          await wait(i === 11 || i === 12 ? 1000 : 60)
          await p.mouse.up()
          await p.keyboard.press('r')
          await wait(110)
          assert.ok((await ev('G.shots')) > count, 'fire ' + i)
          assert.ok(await ev('G.reload>0'), 'reload ' + i)
          await ev('next=0')
        }
      for (let [l, n, type] of [
        [0, 1, 'Steel'],
        [0, 0, 'Paper'],
        [3, 0, 'Deer'],
      ]) {
        await ev('select(' + l + ')')
        await ev('choose(6);aimAt(G.targets[' + n + ']);G.lastHit=null;next=0')
        await wait(200)
        await p.mouse.click(720, 415)
        await wait(350)
        assert.equal(await ev('G.lastHit'), type)
      }
      await ev('mode(true);start()')
      await wait(350)
      await p.mouse.click(720, 415)
      await wait(240)
      await ev('G.expire()')
      await wait(400)
      assert.equal(await ev('G.state'), 'results')
      assert.ok(await ev('Number(localStorage.wildBest3true)>0'))
      await p.close()
    }
    assert.deepEqual(errors, [])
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
