let locked = false,
  drag = null,
  res = 1,
  last = performance.now(),
  frames = 0,
  lastFPS = last,
  previewImages = []
function size() {
  let w = innerWidth,
    h = innerHeight
  quality = opt.quality === 'Auto' ? (touch ? 1 : 2) : ['Low', 'Medium', 'High', 'Ultra'].indexOf(opt.quality)
  renderer.shadowMap.enabled = quality > 0
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.setPixelRatio(
    min(devicePixelRatio, (touch ? [1.6, 1.8, 2, 2] : [0.9, 1.25, 1.6, 2])[quality]) * res,
  )
  renderer.setSize(w, h, false)
  camera.aspect = view.aspect = w / h
  camera.updateProjectionMatrix()
  view.updateProjectionMatrix()
  $('reticle').width = w
  $('reticle').height = h
}
async function makePreviews() {
  let scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 2.4, 0.01, 8)
  scene.add(overlay.children[0].clone(), overlay.children[1].clone(), overlay.children[2].clone())
  scene.environment = environment.texture
  let results = []
  for (let i = 0; i < guns.length; i++) {
    let p = buildGun(i, await readModel(i), true)
    scene.add(p)
    p.rotation.y = 1.36
    let bounds = new T.Box3().setFromObject(p, true),
      center = bounds.getCenter(V()),
      dim = bounds.getSize(V())
    cam.position.copy(center)
    cam.position.z += max(dim.x / 1.03, dim.y / 0.43) + dim.z * 0.46
    renderer.setSize(420, 175, false)
    renderer.setClearColor(0, 0)
    renderer.clear()
    renderer.render(scene, cam)
    results.push(canvas.toDataURL('image/webp').split(',')[1])
    scene.remove(p)
    size()
    renderer.setClearColor(0, 1)
  }
  return results
}
async function credits() {
  from = 'menu'
  state('credits')
  let credits = await (await fetch('credits.json')).json()
  dialog(
    'Credits',
    '<p>Models adapted, posed and compressed for Wild Shot. <a target="_blank" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>' +
      credits
        .map(
          (c) =>
            '<a target="_blank" rel="noopener" href="' +
            c.source +
            '">' +
            c.name +
            ' · ' +
            c.author +
            ' · ' +
            c.licence +
            '</a>',
        )
        .join('') +
      '<p>Mapzen terrain tiles. SRTM data courtesy of the U.S. Geological Survey. <a href="CREDITS.md" target="_blank">Sources and licenses</a></p>',
  )
}
function mode(b) {
  challenge = b
  $('free').classList.toggle('active', !b)
  $('match').classList.toggle('active', b)
}
async function select(l) {
  await prepare(l)
  if (activeData !== l) return
  loadWorld(l)
  size()
  volume()
  $('loading').hidden = true
  $('title').textContent = places[l]
  $('region').textContent = '0' + (l + 1) + '   /   ' + desc[l]
  for (let [i, b] of [...$('locations').children].entries()) b.classList.toggle('active', i === l)
  camera.position.set(0, l === 4 ? 3.68 : 1.68, 0)
  yaw = pitch = 0
  aimAt(G.targets[l === 0 ? 1 : 0])
  if (l === 1) {
    pitch = 0.208
    orient()
  }
  camera.fov = l === 1 ? 61 : 48
  camera.updateProjectionMatrix()
}
function choose(i) {
  equip(i)
  $('arm').innerHTML = '<img src="' + previewImages[i] + '">' + guns[i][0]
}
function state(s) {
  G.state = s
  $('menu').hidden = s !== 'menu'
  $('hud').hidden = s !== 'play'
  $('modal').hidden = ['play', 'menu'].includes(s)
  G.trigger = false
  G.draw = 0
  keys = {}
  breath = false
  drag = null
  if (s !== 'play' && document.pointerLockElement) document.exitPointerLock()
}
function menu() {
  state('menu')
  finishCam()
  select(G.loc)
  choose(G.weapon)
}
async function start() {
  unlock()
  nextBird = 2
  time = 0
  next = 0
  remaining = 60
  bullets = []
  effects = []
  G.hits = G.shots = G.score = G.longest = 0
  G.lastHit = null
  G.bang = G.marker = 0
  resume()
  await select(G.loc)
  choose(G.weapon)
  notify(
    challenge
      ? '60 seconds • Score as many hits as you can'
      : touch
        ? 'Drag to look • Tap Aim'
        : 'Right click to aim • Click to fire',
  )
}
function resume() {
  state('play')
  if (!touch)
    try {
      canvas.requestPointerLock()?.catch(() => notify('Drag to look • Click to shoot'))
    } catch {}
}
function dialog(title, html, wide = false) {
  $('panel').className = wide ? 'wide' : ''
  $('panel').innerHTML = '<header><h2>' + title + '</h2><button onclick="back()">✕</button></header>' + html
  $('panel').scrollTop = 0
}
let from
function back() {
  if (from === 'menu') state('menu')
  else if (from === 'pause') pause()
  else resume()
}
function arsenal() {
  from = G.state
  state('arsenal')
  dialog(
    'Armory',
    '<div id="grid">' +
      guns
        .map(
          (g, i) =>
            `<button class="${i === G.weapon ? 'active' : ''}" onclick="choose(${i});back()"><img src="${previewImages[i]}">${g[0]}<br><small>${g[1]} rd · ${g[6]}×</small></button>`,
        )
        .join('') +
      '</div>',
    true,
  )
}
function settings() {
  from = G.state
  state('settings')
  dialog(
    'Settings',
    Object.entries(opt)
      .map(([k, v], i) => {
        let options = k === 'quality' ? ['Auto', 'Low', 'Medium', 'High', 'Ultra'] : ['m', 'yd']
        return (
          '<label>' +
          [
            'Graphics',
            'Volume',
            'Sensitivity',
            'Left-handed touch',
            'Aim assist',
            'Distance',
            'Shot camera',
            'Gyroscope',
          ][i] +
          (typeof v === 'boolean'
            ? `<input type=checkbox ${v ? 'checked' : ''} onchange="pref('${k}',this.checked)">`
            : typeof v === 'number'
              ? `<input type=range value="${v}" onchange="pref('${k}',+this.value)">`
              : `<select onchange="pref('${k}',this.value)">${options.map((o) => '<option ' + (o === v ? 'selected' : '') + '>' + o + '</option>').join('')}</select>`) +
          '</label>'
        )
      })
      .join('') + '<button class=primary onclick="back()">Done</button>',
  )
}
async function pref(k, v) {
  if (k === 'gyro' && v && window.DeviceOrientationEvent?.requestPermission)
    try {
      v = (await DeviceOrientationEvent.requestPermission()) === 'granted'
    } catch {
      v = false
    }
  opt[k] = v
  localStorage.wildPrefs = JSON.stringify(opt)
  size()
  volume()
  document.body.classList.toggle('left', opt.left)
}
function pause() {
  state('pause')
  from = 'play'
  dialog(
    'Paused',
    '<button class=primary onclick="resume()">Resume</button><button onclick="arsenal()">Switch weapon</button><button onclick="settings()">Settings</button><button onclick="results()">Finish round</button>',
  )
}
function results() {
  state('results')
  from = 'menu'
  let key = 'wildBest' + G.loc + challenge
  localStorage[key] = max(G.score, +localStorage[key] || 0)
  dialog(
    'Round complete',
    `<small>${places[G.loc]} • Best ${localStorage[key]}</small><h2>${G.score} pts</h2><p>${G.hits} hits &nbsp; · &nbsp; ${Math.round((100 * G.hits) / max(1, G.shots))}% accuracy<br>Longest shot &nbsp; ${dist(G.longest)}</p><button class=primary onclick="start()">Play again</button><button onclick="menu()">Locations</button>`,
  )
  $('panel').querySelector('header button').onclick = menu
}
function centerFirstGong() {
  if (opt.assist && G.loc === 1 && !G.aim && abs(pitch - 0.208) < 0.002 && abs(yaw) < 0.002)
    aimAt(G.targets[0])
}
function zoom(d) {
  centerFirstGong()
  G.aim = true
  G.zoom = clamp(G.zoom * (d > 0 ? 1.58 : 1 / 1.58), 1.35, guns[G.weapon][6])
}
function aim() {
  centerFirstGong()
  G.aim = !G.aim
  G.zoom = G.aim ? min(guns[G.weapon][6], G.loc === 1 ? 12 : 3) : 1
}
function down() {
  if (cam) {
    finishCam()
    return
  }
  G.trigger = true
  if (![11, 12].includes(G.weapon)) fire()
}
function release() {
  if (G.trigger && [11, 12].includes(G.weapon)) fire()
  G.trigger = false
}
function look(x, y) {
  let s = ((0.0004 + opt.sensitivity * 0.000036) * (touch ? 1.76 : 1)) / (G.aim ? G.zoom : 1)
  yaw -= x * s
  pitch = clamp(pitch - y * s, -1.37, 1.37)
}
document.onpointerlockchange = () => {
  let old = locked
  locked = !!document.pointerLockElement
  if (old && !locked && G.state === 'play') pause()
}
document.oncontextmenu = (e) => e.preventDefault()
canvas.onpointerdown = (e) => {
  if (G.state !== 'play') return
  if (e.button === 2) return aim()
  if (locked) return down()
  canvas.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }
  if (!touch && [11, 12].includes(G.weapon)) down()
}
document.onmousemove = (e) => {
  if (locked && G.state === 'play' && abs(e.movementX) + abs(e.movementY) < 350)
    look(e.movementX, e.movementY)
}
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId || locked) return
  let x = e.clientX - drag.x,
    y = e.clientY - drag.y
  look(x, y)
  drag.x = e.clientX
  drag.y = e.clientY
  drag.m += abs(x) + abs(y)
}
canvas.onpointerup = (e) => {
  if (drag?.id === e.pointerId) {
    if (!touch && drag.m < 6 && !G.trigger) down()
    drag = null
  }
  if (!touch && e.button === 0) release()
}
onwheel = (e) => {
  if (G.state === 'play') zoom(-e.deltaY)
}
onkeydown = (e) => {
  if (G.state !== 'play') {
    if (e.code === 'Escape' && G.state === 'pause') resume()
    return
  }
  keys[e.code] = 1
  if (e.repeat) return
  if (e.code === 'Escape') pause()
  if (e.code === 'KeyR') reload()
  if (e.code === 'KeyQ') arsenal()
  if (e.code === 'Space') finishCam()
  if (e.shiftKey) breath = true
  if (+e.key) choose(+e.key - 1)
}
onkeyup = (e) => {
  keys[e.code] = 0
  breath = e.shiftKey
}
onblur = () => {
  if (G.state === 'play') pause()
}
$('fire').onpointerdown = (e) => {
  e.target.setPointerCapture(e.pointerId)
  down()
}
$('fire').onpointerup = release
$('fire').onpointercancel = () => (G.trigger = false)
$('steady').onpointerdown = (e) => {
  e.target.setPointerCapture(e.pointerId)
  breath = true
}
$('steady').onlostpointercapture = () => (breath = false)
$('aim').onclick = aim
$('reload').onclick = reload
$('plus').onclick = () => zoom(1)
$('minus').onclick = () => zoom(-1)
let gyro
addEventListener('deviceorientation', (e) => {
  if (opt.gyro && G.aim && gyro && G.state === 'play')
    look(clamp(e.gamma - gyro.gamma, -2, 2) * 3, clamp(gyro.beta - e.beta, -2, 2) * 3)
  gyro = e
})
function hud() {
  let i = G.weapon,
    g = guns[i],
    scope = G.aim && [6, 7, 10].includes(i)
  $('scope').style.display = scope && !cam ? 'block' : 'none'
  $('points').textContent =
    (challenge ? Math.ceil(remaining) + 's  ·  ' : '') + G.score + ' pts  ·  ' + G.hits + ' hits'
  let { obj } = nearest(),
    d = cam ? cam.b.distanceTo(cam.a) : obj ? point(obj).distanceTo(camera.position) : 0
  $('weather').textContent =
    (cam ? 'Replay  ·  ' : G.aim ? G.zoom.toFixed(1) + '×  ·  ' : '') +
    dist(d) +
    '   ' +
    (wind > 0 ? '→' : '←') +
    abs(wind) +
    ' m/s'
  $('ammo').textContent =
    'Weapons  ›  ' +
    g[0] +
    '   /   ' +
    (G.reload ? 'Reloading' : G.draw ? Math.round(G.draw * 100) + '%' : G.ammo + ' • ' + g[1])
  $('hint').textContent = [11, 12].includes(i)
    ? 'Hold fire to draw • Release to shoot'
    : 'R  Reload     ·     Q  Weapons     ·     Shift  Steady     ·     Esc  Pause'
  $('fire').textContent = [11, 12].includes(i) ? 'DRAW' : 'FIRE'
  let c = $('reticle').getContext('2d'),
    w = innerWidth,
    h = innerHeight,
    r = min(w, h) * 0.47
  c.clearRect(0, 0, w, h)
  if (cam) return
  c.save()
  c.translate(w / 2, h / 2)
  c.strokeStyle = scope ? '#141817' : 'white'
  c.lineWidth = scope ? 1.2 : 2
  c.shadowBlur = 2
  c.shadowColor = scope ? 'white' : 'black'
  function line(x, y, u, v) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  let f = (h * 0.5) / Math.tan((camera.fov * pi) / 360)
  for (let n = 0; n < 4; n++) {
    if (scope || !G.aim) line(5, 0, scope ? r : 16, 0)
    if (scope)
      for (let j = 1; j <= 20; j++) {
        let x = j * f * 0.001
        if (x < r) line(x, -3, x, j % 5 ? 3 : 8)
      }
    if (time < G.marker) {
      c.strokeStyle = '#ff5b21'
      line(7, 7, 16, 16)
    }
    c.rotate(pi / 2)
  }
  c.fillStyle = '#ff4c17'
  if (G.aim && i === 0) {
    c.shadowColor = '#ff3000'
    c.shadowBlur = 7
    c.beginPath()
    c.arc(0, 0, 2.4, 0, 2 * pi)
    c.fill()
  } else if (!G.aim || scope) c.fillRect(-1.5, -1.5, 3, 3)
  if (G.aim && d && (!opt.assist || scope)) {
    let s = solution(d, g[2] * ([11, 12].includes(i) ? 0.33 + 0.67 * G.draw : 1), wind, g[8])
    c.strokeStyle = '#ffb332'
    c.beginPath()
    c.arc((s.drift * f) / d, (s.drop * f) / d, 5, 0, 7)
    c.stroke()
  }
  c.restore()
}
function frame(now) {
  let dt = min(0.065, (now - last) * 0.001)
  last = now
  frames++
  if (now - lastFPS > 1500) {
    G.fps = Math.round((frames * 1000) / (now - lastFPS))
    frames = 0
    lastFPS = now
    if (opt.quality === 'Auto') {
      let n = clamp(res + (G.fps < (touch ? 27 : 43) ? -0.1 : G.fps > 56 ? 0.05 : 0), 0.62, 1)
      if (n !== res) {
        res = n
        size()
      }
    }
  }
  if (!world) {
    requestAnimationFrame(frame)
    return
  }
  renderer.info.autoReset = false
  renderer.info.reset()
  drift(dt)
  let play = G.state === 'play'
  if (play) {
    tick(dt)
    hud()
    if (G.loc >= 3 && quality > 0 && frames % 4 === 0) renderer.shadowMap.needsUpdate = true
  } else if (G.state === 'menu') {
    time += dt
    animateTargets(dt)
    clock.value = time
  }
  drawWorld()
  if (play && !cam && !(G.aim && [6, 7, 10].includes(G.weapon))) {
    renderer.clearDepth()
    renderer.render(overlay, view)
  }
  G.drawCalls = renderer.info.render.calls
  G.triangles = renderer.info.render.triangles
  requestAnimationFrame(frame)
}
canvas.onwebglcontextlost = (e) => {
  e.preventDefault()
  state('lost')
  dialog('Graphics paused', '<button onclick="location.reload()">Reload game</button>')
}
onresize = size
$('locations').innerHTML = places
  .map(
    (p, i) =>
      `<button style="background-image:linear-gradient(transparent,#091216bb),url(assets/card${i}.webp)" onclick="select(${i})">${p}</button>`,
  )
  .join('')
document.body.classList.toggle('left', opt.left)
previewImages = guns.map((_, i) => 'assets/gun' + i + '.webp')
mode(false)
size()
select(0)
  .then(() => {
    choose(0)
    requestAnimationFrame(frame)
  })
  .catch((e) => {
    $('loading').textContent = 'Could not load the range. Reload to retry.'
    console.error(e)
  })
Object.assign(G, {
  select,
  start,
  choose,
  aim,
  mode,
  finishCam,
  menu,
  expire: () => (remaining = 0.05),
  get bullets() {
    return bullets
  },
})
