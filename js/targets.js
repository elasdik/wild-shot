function target(type, x, d, r = 0.48) {
  let y = height(x, -d),
    p = group(world, x, y, -d),
    a = ['Deer', 'Boar'].includes(type)
  let t = { type, x, d, root: p, r, animal: a, center: V(0, a ? 1 : 1.46, 0), phase: rnd() * 6 }
  G.targets.push(t)
  if (a) {
    animal(t, type === 'Boar')
    shade(p, 0, 0.035, 0, 2.1)
  } else if (type === 'Paper') {
    for (let s of [-1, 1]) box(p, timber, s * 0.41, 0.8, 0, 0.065, 1.66, 0.075)
    let paper = paint((c) => {
      c.fillStyle = '#fff7de'
      c.fillRect(0, 0, 512, 512)
      for (let i = 10; i > 0; i--) {
        c.beginPath()
        c.arc(256, 256, i * 21, 0, 7)
        c.fillStyle = i < 4 ? '#e43b17' : i < 8 ? '#171d21' : '#faf4dd'
        c.fill()
        c.strokeStyle = i < 8 ? 'white' : '#212124'
        c.stroke()
      }
    })
    box(p, paper, 0, 1.46, 0.05, 1.05, 1.05, 0.028)
  } else if (type === 'Barrel') {
    prop(p, 'barrel_03', 0, 0, 0, 1.2)
    tube(p, orange, 0, 0.61, 0, 0.413, 0.113)
    t.center.y = 0.6
  } else if (type === 'Truck') {
    prop(p, 20, 0, -0.08, 0, 1.87)
    t.center.y = 0.95
  } else if (type === 'Bottle') {
    box(p, timber, 0, 0.58, 0, 0.092, 1.16, 0.105)
    box(p, timber, 0, 1.16, 0.11, 0.68, 0.07, 0.45)
    let profile = [
      [0, 0],
      [0.076, 0],
      [0.083, 0.014],
      [0.083, 0.263],
      [0.079, 0.284],
      [0.063, 0.309],
      [0.034, 0.346],
      [0.024, 0.372],
      [0.024, 0.454],
      [0.031, 0.459],
      [0.031, 0.475],
      [0.016, 0.475],
      [0.016, 0.4],
    ]
    let geo = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      32,
    )
    mesh(p, geo, mat(0x185239, 0.28, 0.15), 0, 1.195, 0.2)
    tube(p, 0xceb97d, 0, 1.349, 0.2, 0.084, 0.104)
    tube(p, 0xae4119, 0, 1.354, 0.2, 0.085, 0.046)
  } else {
    let h = max(1.45, r * 2.6)
    t.center.y = h
    if (type === 'Clay') t.center.y = 0
    else {
      for (let s of [-1, 1])
        box(p, iron, s * r * 1.3, (h + r * 1.32) / 2, 0, 0.08 * r + 0.04, h + r * 1.32, 0.1)
      box(p, orange, 0, h + r * 1.32, 0, r * 2.8, r * 0.12, 0.14)
      for (let s of [-1, 1]) box(p, iron, s * r * 0.56, h + r, 0, r * 0.045, r * 0.65, 0.07)
    }
    let plate = (t.plate = group(p, 0, t.center.y, 0.09))
    tube(plate, mat(0xd9491d, 0, 0.98), 0, 0, 0, r, 0.08, 'z', 1, 36)
    tube(plate, 0xd0c9b6, 0, 0, 0.05 + r * 0.002, r * 0.78, 0.012, 'z', 1, 36)
    tube(plate, mat(0xca3812, 0, 0.95), 0, 0, 0.07 + r * 0.004, r * 0.28, 0.012, 'z')
  }
  return t
}
function populate(l) {
  if (!l) {
    target('Paper', -2.4, 10)
    target('Steel', 0, 16, 0.63)
    target('Paper', 3, 12)
    target('Falling', -3, 25)
    target('Moving', 10.8, 30)
    target('Clay', 1, 21)
    for (let d of [50, 100, 200, 320])
      target('Steel', d * (d === 100 ? -0.065 : d === 200 ? 0.079 : d === 320 ? 0.147 : -0.307), d, d * 0.011)
  } else if (l === 1) {
    for (let [x, d] of [
      [0, 300],
      [-76, 460],
      [110, 600],
      [-220, 930],
      [260, 1200],
      [-126, 1500],
    ])
      target('Steel', x, d, d * 0.012)
  } else if (l === 2) {
    target('Barrel', 0, 13)
    target('Truck', -10, 32)
    target('Steel', -3.7, 24)
    target('Deer', 9, 18)
    target('Barrel', -6, 17)
    for (let i = 0; i < 4; i++) target('Bottle', 1.5 + i * 0.67, 10)
  } else {
    for (let [x, d] of [
      [0, 9],
      [-6, 14],
      [4, 12],
      [1.8, 21],
      [-3, 24],
      [9, 26],
      [-11, 28],
    ])
      target(l === 3 && x > 1 ? 'Boar' : 'Deer', x, d)
  }
}
function point(t) {
  return t.root.position.clone().add(t.center)
}
function animateTargets(dt) {
  for (let t of G.targets) {
    let p = t.root,
      a = time + t.phase
    if (t.dead) {
      let age = time - t.dead
      if (t.animal && age < 1.3) gait(t, dt, a, false, false, false)
      else if (t.animal) p.visible = true
      else if (t.type === 'Falling') t.plate.rotation.x = -min(1.57, age * 5)
      else p.visible = false
      if (age > (t.animal ? 8 : 4)) {
        t.dead = 0
        t.oriented = false
        t.direction = undefined
        t.alert = 0
        t.headAngle = 0
        p.visible = true
        p.rotation.set(0, 0, 0)
        p.position.set(t.x, height(t.x, -t.d), -t.d)
        if (t.plate) t.plate.rotation.x = 0
        for (let o of [...p.children]) if (o.userData.embedded) p.remove(o)
        if (t.animal) gait(t, 0, a, false, false, false)
      }
      continue
    }
    if (t.animal) {
      let alert = time < t.alert,
        run = alert && time > t.alert - 3.6,
        walk = sin(a * 0.77) > 0.65
      gait(t, dt, a, alert, run, walk)
    } else if (t.type === 'Moving') p.position.x = t.x + sin(a) * 1.52
    else if (t.type === 'Clay') {
      p.position.x = sin(a * 0.87) * 7
      p.position.y = 4 + 3 * cos(a * 1.74)
      p.rotation.x = sin(a) * 0.6
    }
    if (t.swing) t.plate.rotation.x = sin((time - t.swing) * 12) * Math.exp(-(time - t.swing) * 2) * 0.95
  }
}
