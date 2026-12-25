const steel = mat(0x444b52, 0.66, 0.33),
  black = mat(0x202326, 0.32, 0.47),
  silver = mat(0xadb4b8, 0.7, 0.3),
  brass = mat(0xddab54, 0.71, 0.31)
overlay.add(new T.HemisphereLight(0xe7f5ff, 0xd7b18a, 1.42))
add(overlay, new T.DirectionalLight(0xfff4d9, 2.6), -3, 5, -3)
add(overlay, new T.DirectionalLight(0xc9e6ff, 1.1), 3, 1, 2)
let rig,
  heldId,
  flash,
  action,
  string,
  arrow,
  mag,
  gunEpoch = 0,
  arms
// Length, yaw quarter-turns, grip fraction from rear, sight offset below upper bound, palm offset.
const fit = [
  [0.84, 2, 0.361, 0.023, 0.119],
  [0.218, -1, 0.18, -0.002, 0.074],
  [0.19, 2, 0.19, -0.002, 0.073],
  [0.259, -1, 0.21, 0.067, 0.064],
  [0.27, 2, 0.21, -0.002, 0.084],
  [0.235, 2, 0.23, 0.01, 0.079],
  [1.19, 2, 0.269, 0.041, 0.134],
  [1.38, 1, 0.34, 0.035, 0.165],
  [1.12, 0, 0.34, -0.003, 0.091],
  [1.02, 1, 0.37, -0.002, 0.079],
  [0.88, 1, 0.31, 0.033, 0.121],
  [1.03, 0, 0.5, 0, 0.064],
  [1.61, 0, 0.5, 0, 0.071],
  [1.3, 0, 0.68, 0.03, 0.221],
]
function extractHands(ar) {
  let source = ar.children.find((o) => /armmesh/.test(o.name)),
    g = source.geometry,
    indices = [[], []]
  let pos = g.attributes.position
  for (let i = 0; i < g.index.count; i += 3) {
    let tri = [0, 1, 2].map((j) => g.index.getX(i + j)),
      x = 0,
      z = 0
    for (let j of tri) {
      x += pos.getX(j) / 3
      z += pos.getZ(j) / 3
    }
    indices[z > 0.22 || (x > 0.15 && z > -0.42) ? 1 : 0].push(...tri)
  }
  return indices.map((arr, j) => {
    let geo = g.clone().setIndex(arr)
    geo.rotateY(pi)
    geo.scale(0.4, 0.4, 0.4)
    geo.translate(0, j ? -0.118 : -0.045, j ? 0.274 : 0.025)
    return new T.Mesh(geo, source.material)
  })
}
function buildGun(id, src, preview = false) {
  let p = new T.Group(),
    bow = id === 11 || id === 12,
    [len, yaw, grip, top, palm] = fit[id]
  let model = src.clone()
  for (let o of [...model.children]) if (/armmesh|^String_Low|^Tension_Low/.test(o.name)) model.remove(o)
  model.rotation.y = (yaw * pi) / 2
  if (id === 11) model.rotation.set(0.78, pi, 0, 'YXZ')
  if (id === 12) model.rotation.set(-pi / 2, pi, pi / 2, 'YXZ')
  if (id === 5) {
    model.rotateX(-0.226)
    model.rotateZ(-0.164)
  }
  let bounds = new T.Box3().setFromObject(model, true),
    dim = bounds.getSize(V())
  let s = len / (bow ? dim.y : dim.z),
    offset = V(
      -bounds.getCenter(V()).x,
      bow ? -bounds.getCenter(V()).y - 0.06 : top / s - bounds.max.y,
      bow ? -bounds.getCenter(V()).z : dim.z * grip - bounds.max.z,
    ).multiplyScalar(s)
  if (id === 5) offset.x -= 0.002
  if (id === 9) offset.x += 0.003
  let parts = {}
  model.updateMatrixWorld(true)
  for (let o of model.children) {
    let geo = o.geometry.clone().applyMatrix4(model.matrixWorld)
    geo.scale(s, s, s)
    geo.translate(...offset.toArray())
    let name = o.name,
      m = o.material
    if (id === 10) {
      m = m.clone()
      m.metalness = 0.62
      m.roughness = 0.35
      if (!m.map) m.color.set(0x39413a)
    }
    let kind = /bolt|Slide_low|FrontSight|_Slide_|handle2/i.test(name)
      ? 'bolt'
      : /clip_carbine|mag_sniper|magazine|polySurface42/i.test(name)
        ? 'mag'
        : id === 8 && /Cylinder020/.test(name)
          ? 'pump'
          : id === 9 && /Material_5/.test(name)
            ? 'lever'
            : /rocket/i.test(name)
              ? 'rocket'
              : 'body'
    let batches = {}
    let attr = geo.attributes.position
    for (let j = 0; j < geo.index.count; j += 3) {
      let a = geo.index.getX(j),
        y = attr.getY(a),
        z = attr.getZ(a),
        type = kind
      if ([1, 2, 5].includes(id) && y > -0.043) type = 'bolt'
      if (id === 3 && z < -0.01 && z > -0.076 && y > -0.078 && y < -0.018) type = 'drum'
      ;(batches[type] ??= []).push(a, geo.index.getX(j + 1), geo.index.getX(j + 2))
    }
    for (let [type, indices] of Object.entries(batches)) {
      let k = type + m.uuid,
        b = (parts[k] ??= { type, m, geos: [] })
      b.geos.push(geo.clone().setIndex(indices))
    }
  }
  for (let { type, m, geos } of Object.values(parts)) {
    let g = geos.length === 1 ? geos[0] : T.BufferGeometryUtils.mergeGeometries(geos)
    let o = new T.Mesh(g, m)
    o.name = type
    p.add(o)
    if (type === 'drum') {
      g.translate(0, 0.052, 0)
      o.position.y = -0.052
    }
    if (type === 'rocket') {
      o.position.set(-0.084, -0.155, 0.02)
    }
  }
  if (preview) return p
  action = p.children.slice()
  string = arrow = null
  if (id !== 0 || arms) {
    for (let j of [0, 1]) {
      if ((!j && bow) || (j && id > 0 && id <= 5)) continue
      let hand = arms[j].clone()
      let distance = [0.25, 0, 0, 0, 0, 0, 0.33, 0.37, 0.36, 0.32, 0.28, 0, 0, 0.29][id]
      hand.position.set(0, j ? (bow ? -0.064 : id === 13 ? -0.21 : -palm + 0.049) : -palm, -j * distance)
      if (bow) {
        hand.rotation.x = 0.94
        hand.position.z = 0.042
      }
      if (!j && id === 3) hand.position.y -= 0.021
      if (id === 8 && j) hand.name = 'pump'
      p.add(hand)
      if (j) action.push(hand)
    }
  }
  if (bow || id === 10) {
    string = group(p, 0, bow ? -0.056 : -0.478, 0)
    string.position.z = bow ? 0 : -0.48
    if (!bow) {
      string.position.y = -0.081
      string.rotation.z = pi / 2
    }
    string.userData.h = bow ? len * 0.48 : 0.24
    for (let i = 0; i < 2; i++) tube(string, 0xceb784, 0, 0, 0, 0.0017, 1)
    arrow = group(p, bow ? 0.024 : 0, bow ? -0.026 : -0.07, 0)
    tube(arrow, steel, 0, 0, -0.34, 0.005, 0.68, 'z')
    for (let k of [-1, 1]) box(arrow, orange, k * 0.008, 0, -0.048, 0.014, 0.004, 0.076)
  }
  flash = add(p, new T.PointLight(0xffae43, 0, 2), 0, -0.037, -len * (1 - grip))
  mesh(
    flash,
    (geos.flash ??= new T.OctahedronGeometry()),
    (materials.flash ??= new T.MeshBasicMaterial({ color: 0xffde83 })),
    0,
    0,
    -0.09,
    0.065,
    0.065,
    0.22,
  )
  flash.visible = false
  return p
}
async function equip(id) {
  let ticket = ++gunEpoch
  G.weapon = id
  G.ammo = guns[id][1]
  G.bang = -1
  G.reload = G.kick = G.draw = 0
  G.aim = false
  G.zoom = 1
  G.trigger = false
  let [src, ar] = await Promise.all([readModel(id), readModel(0)])
  if (ticket !== gunEpoch) return
  arms ??= extractHands(ar)
  if (rig) {
    overlay.remove(rig)
    if (heldId !== id && heldId !== 0) {
      let old = library[ids[heldId]]
      delete library[ids[heldId]]
      old?.then(release)
    }
    for (let o of rig.children)
      if (o.isMesh && o.geometry !== arms[0].geometry && o.geometry !== arms[1].geometry) o.geometry.dispose()
  }
  heldId = id
  rig = buildGun(id, src)
  overlay.add(rig)
  pose()
}
function pose() {
  if (!rig) return
  let i = G.weapon,
    b = i === 11 || i === 12,
    p = i > 0 && i < 6,
    a = G.aim,
    k = G.kick,
    r = sin((pi * G.reload) / guns[i][7]),
    x = b ? -0.137 : i === 13 ? 0.197 : p ? 0.114 : 0.145
  let distance = b ? 0.565 : p ? 0.376 : i === 13 ? 0.582 : i === 7 ? 0.47 : 0.335
  rig.position.set(
    x * min(1, view.aspect * 1.55) * (a ? (b ? 0.48 : 0) : 1),
    -(a ? (b ? 0.006 : 0) : b ? 0.084 : p ? 0.104 : i === 13 ? 0.065 : 0.117) -
      r * 0.21 +
      (a ? 0 : 0.002 * sin(time * 2)),
    -distance + k * 0.036,
  )
  rig.rotation.set(
    (a ? 0 : b ? 0.04 : 0.097) + k * 0.138 + r * 0.34,
    a ? 0 : x * 0.72,
    r * 0.73 + (b ? -0.115 : 0),
  )
  let cycle = sin(pi * clamp((time - G.bang) / 0.57, 0, 1))
  for (let o of action) {
    if (o.name === 'bolt') o.position.z = ([6, 7].includes(i) ? cycle * 0.088 : k * 0.038) + r * 0.028
    if (o.name === 'mag') o.position.y = -r * 0.19
    if (o.name === 'lever') o.rotation.x = cycle * 0.42
    if (o.name === 'drum') o.rotation.z = cycle * 1.05 + r * 6.28
    if (o.name === 'pump') o.position.z = (o === rig.children.at(-2) ? -0.36 : 0) + cycle * 0.094
    if (o.name === 'rocket') o.visible = !!G.ammo
  }
  if (string) {
    let h = string.userData.h,
      z = b ? 0.18 + G.draw * 0.31 : 0.33
    string.children.forEach((o, j) => {
      o.position.set(0, ((j ? 1 : -1) * h) / 2, z / 2)
      o.rotation.x = (j ? -1 : 1) * Math.atan2(z, h)
      o.scale.y = Math.hypot(h, z)
    })
    arrow.position.z = z + string.position.z
    arrow.visible = !!G.ammo
  }
  flash.visible = G.bang > time && i < 10
  flash.intensity = 1.5
}
