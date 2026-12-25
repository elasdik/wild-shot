let yaw = 0,
  pitch = 0,
  keys = {},
  bullets = [],
  effects = [],
  next = 0,
  cam = null,
  breath = false,
  noticeEnd = 0,
  challenge = false,
  remaining = 0
const ray = new T.Raycaster(),
  up = V(0, 1, 0),
  gravity = V(0, -6, 0)
function dist(d) {
  return Math.round(opt.units === 'm' ? d : d * 1.09361) + ' ' + opt.units
}
function notify(s) {
  $('notice').textContent = s
  noticeEnd = time + 1.7
}
function nearest() {
  let dir = camera.getWorldDirection(V()),
    best = Infinity,
    obj = null
  for (let t of G.targets)
    if (!t.dead) {
      let v = point(t).sub(camera.position),
        angle = v.angleTo(dir)
      if (angle < best) {
        best = angle
        obj = t
      }
    }
  return { obj, best }
}
function reload() {
  if (G.state !== 'play' || G.reload || G.ammo === guns[G.weapon][1]) return
  G.reload = guns[G.weapon][7]
  G.draw = 0
  G.aim = false
  sound(4400, 0.18, 0.45)
  sound(2300, 0.16, 0.64, G.reload * 0.69)
  sound(5400, 0.21, 0.36, G.reload * 0.85)
}
function fire() {
  let i = G.weapon,
    g = guns[i],
    bow = i === 11 || i === 12
  if (G.state !== 'play' || cam || time < next || G.reload) return
  if (!G.ammo) {
    reload()
    return
  }
  G.shots++
  G.ammo--
  G.kick = g[4]
  next = time + g[3]
  G.bang = time + 0.066
  report(i)
  let speed = g[2] * (bow ? 0.33 + 0.67 * G.draw : 1),
    dir = camera.getWorldDirection(V()),
    { obj, best } = nearest()
  if (opt.assist && obj && best < 0.034 / Math.sqrt(G.zoom)) {
    let d = point(obj).sub(camera.position),
      s = solution(d.length(), speed, wind, g[8])
    dir = d.add(V(-s.drift, s.drop, 0)).normalize()
  }
  let shot = { hit: false }
  for (let j = 0; j < (i === 8 ? 12 : 1); j++) {
    let v = dir
      .clone()
      .add(V(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(0.001 * g[5] * (G.aim ? 0.46 : 1)))
      .normalize()
      .multiplyScalar(speed)
    let b = { p: camera.position.clone(), v, start: camera.position.clone(), i, shot, age: 0 }
    if (i >= 10) {
      b.mesh = group(world)
      tube(b.mesh, i === 13 ? iron : timber, 0, 0, 0, i === 13 ? 0.075 : 0.007, 0.62, 'z')
    }
    bullets.push(b)
  }
  if (i < 10 && i !== 3)
    effect(
      camera.position.clone().addScaledVector(dir, 0.4),
      brass,
      0.016,
      V(1.7, 0.65, 0).applyQuaternion(camera.quaternion),
      0.6,
    )
  G.draw = 0
  for (let t of G.targets)
    if (t.animal && !t.dead && point(t).distanceTo(camera.position) < (i >= 10 && i <= 12 ? 16 : 400))
      t.alert = time + 4.35
  if (i >= 10) reload()
}
function effect(p, c, r, v, life, smoke = false) {
  let o = mesh(world, (geos.fragment ??= new T.IcosahedronGeometry(1)), c, ...p.toArray(), r, r, r)
  o.castShadow = false
  effects.push({ o, v, life, smoke })
  return o
}
function burst(p, boom) {
  let n = boom ? 60 : 9
  for (let j = 0; j < n; j++)
    effect(
      p,
      boom ? (j % 3 ? orange : iron) : [0xad9662, 0xe4efff, 0xffc98a, 0x957950, 0xb18551][G.loc],
      boom ? 0.139 : 0.018,
      V(rnd() - 0.5, rnd(), rnd() - 0.5).multiplyScalar(boom ? 11 : 3),
      boom ? 0.95 : 0.44,
    )
  if (boom) {
    sound(490, 2, 3)
    sound(94, 1.3, 1, 0, true, 26)
    let ring = mesh(world, new T.TorusGeometry(1, 0.023, 6, 60), orange, ...p.toArray())
    ring.rotation.x = pi / 2
    effects.push({ o: ring, v: V(), life: 0.46, ring: true })
  }
}
function impact(b, p, t, hit) {
  let d = b.start.distanceTo(p),
    rocket = b.i === 13,
    boom = rocket || t?.type === 'Barrel'
  burst(p, boom)
  if (boom)
    for (let q of G.targets)
      if (q !== t && !q.dead && point(q).distanceTo(p) < 7) {
        q.dead = time
        G.score += 25
      }
  if (!t) return
  if (!b.shot.hit) {
    G.hits++
    b.shot.hit = true
  }
  let zone = hit.object.userData.zone || t.type,
    local = t.root.worldToLocal(p.clone())
  if (t.animal && zone !== 'Head')
    zone =
      local.x > t.length * 0.313
        ? 'Head'
        : abs(local.x - 0.34) < 0.235 && abs(local.y - t.center.y) < 0.22
          ? 'Vitals'
          : 'Body'
  let bull = t.type === 'Paper' && Math.hypot(local.x, local.y - 1.46) < 0.136
  if (bull) zone = 'Bullseye'
  let pts = Math.round(50 + d * 0.5) + (bull || zone === 'Vitals' || zone === 'Head' ? 100 : 0)
  G.score += pts
  G.longest = max(G.longest, d)
  G.lastHit = t.type
  G.marker = time + 0.24
  notify(zone + '   +' + pts + '   ·   ' + dist(d))
  if (t.type === 'Paper') {
    tube(t.root, 0x21160f, local.x, local.y, local.z + 0.002, 0.018, 0.004, 'z')
  } else if (['Moving', 'Steel'].includes(t.type)) {
    t.swing = time
    let contact = t.plate.worldToLocal(p.clone())
    if (Math.hypot(contact.x, contact.y) < t.r) {
      let marks = (t.marks ??= [])
      if (marks.length >= 18) t.plate.remove(marks.shift())
      let splash = group(t.plate, contact.x, contact.y, 0.079 + t.r * 0.004)
      let radius = clamp(t.r * 0.052, 0.017, 0.37)
      tube(splash, 0x77736a, 0, 0, 0, radius, 0.003, 'z', 1, 9)
      tube(splash, 0x312f2e, 0, 0, 0.002, radius * 0.54, 0.003, 'z', 1, 7)
      marks.push(splash)
    }
    for (let f of [812, 1351, 2071]) sound(f, 1.65, 0.22, d / 343, true, f * 0.994)
  } else {
    t.dead = time
    sound(t.animal ? 342 : 3800, 0.56, 0.57, d / 343)
  }
  if (b.i >= 10 && !rocket) {
    let a = group(t.plate || t.root)
    a.userData.embedded = true
    a.position.copy(a.parent.worldToLocal(p.clone()))
    tube(a, timber, 0, 0, 0.31, 0.009, 0.64, 'z')
    box(a, orange, 0, 0, 0.56, 0.052, 0.006, 0.098)
  }
  if (opt.cam && d > 75) {
    cam = { a: b.start, b: p.clone(), t: 0 }
    $('skip').hidden = false
    G.trigger = false
  }
}
function finishCam() {
  if (cam) camera.position.copy(cam.a)
  cam = null
  $('skip').hidden = true
}
function simulate(dt) {
  for (let j = bullets.length - 1; j >= 0; j--) {
    let b = bullets[j],
      done = false
    for (let rem = dt; rem > 0 && !done; rem -= 0.01) {
      let a = b.p.clone(),
        step = min(0.01, rem)
      b.age += step
      advance(b.p, b.v, step, wind, guns[b.i][8])
      let delta = b.p.clone().sub(a)
      ray.far = delta.length()
      ray.set(a, delta.normalize())
      let hit, t
      for (let q of G.targets)
        if (!q.dead && ray.ray.distanceToPoint(point(q)) < max(4, q.r * 4)) {
          let h = ray.intersectObject(q.root, true)[0]
          if (h && (!hit || h.distance < hit.distance)) {
            hit = h
            t = q
          }
        }
      if (hit || b.p.y < height(b.p.x, b.p.z) || b.age > 9 || b.p.distanceTo(b.start) > 2100) {
        if (hit || (b.age < 9 && b.p.distanceTo(b.start) < 2100)) impact(b, hit?.point || b.p, t, hit)
        done = true
      }
    }
    if (done) {
      bullets.splice(j, 1)
      if (b.mesh) world.remove(b.mesh)
    } else if (b.mesh) {
      b.mesh.position.copy(b.p)
      b.mesh.lookAt(b.p.clone().add(b.v))
      if (b.i === 13) effect(b.p, 0xaba99d, 0.16, V(0, 0.52, 0), 0.79, true)
    }
  }
  effects = effects.filter((e) => {
    if ((e.life -= dt) < 0) {
      world.remove(e.o)
      if (e.ring) e.o.geometry.dispose()
      return false
    }
    if (e.ring) e.o.scale.setScalar((0.47 - e.life) * 17)
    else {
      if (!e.smoke) e.v.addScaledVector(gravity, dt)
      else e.o.scale.multiplyScalar(1 + dt * 1.4)
      e.o.position.addScaledVector(e.v, dt)
    }
    return true
  })
}
function aimAt(t) {
  let v = point(t).sub(camera.position)
  yaw = Math.atan2(-v.x, -v.z)
  pitch = Math.asin(v.y / v.length())
  orient()
}
function orient() {
  let sway = G.aim && !breath ? 0.0016 : 0
  camera.rotation.set(pitch + sway * sin(time * 2), yaw + sway * cos(time * 1.3), 0, 'YXZ')
}
Object.assign(G, { aimAt, point, camera, guns })
function tick(dt) {
  time += dt
  clock.value = time
  if (cam) {
    cam.t += dt
    let v = cam.b.clone().sub(cam.a),
      d = v.length()
    let u = min(1, cam.t / 0.96),
      gap = max(4, d * 0.022)
    camera.position.copy(cam.a).lerp(cam.b, (1 - gap / d) * (1 - (1 - u) ** 2))
    camera.position.y += sin(pi * u) * d * 0.009
    camera.lookAt(cam.b)
    camera.fov = 43 + u * 24
    camera.updateProjectionMatrix()
    if (cam.t > 1.65) {
      camera.position.copy(cam.a)
      finishCam()
    }
    return
  }
  if (challenge && (remaining -= dt) <= 0) {
    results()
    return
  }
  G.kick *= Math.exp(-dt * 12)
  if (G.reload && (G.reload = max(0, G.reload - dt)) === 0) G.ammo = guns[G.weapon][1]
  ambience()
  if (G.trigger) {
    if ([11, 12].includes(G.weapon) && !G.reload) G.draw = min(1, G.draw + dt * 1.08)
    else if (G.weapon === 0) fire()
  }
  let p = camera.position
  p.x = clamp(p.x + ((keys.KeyD || 0) - (keys.KeyA || 0)) * dt * 1.8, -1.28, 1.28)
  p.z = clamp(p.z + ((keys.KeyS || 0) - (keys.KeyW || 0)) * dt * 1.8, -0.69, 0.87)
  p.y = 1.68 + (G.loc === 4 ? 2 : height(p.x, p.z))
  orient()
  camera.fov =
    (2 *
      Math.atan(Math.tan(((innerWidth < innerHeight ? 76 : 59) * pi) / 360) / (G.aim ? G.zoom : 1)) *
      180) /
    pi
  camera.updateProjectionMatrix()
  animateTargets(dt)
  world.updateMatrixWorld()
  simulate(dt)
  pose()
  if (time > noticeEnd) $('notice').textContent = ''
}
