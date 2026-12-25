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
function sight(p, id) {
  const dots = (materials.tritium ??= new T.MeshBasicMaterial({ color: 0xffe9b0 }))
  if (id > 0 && id <= 4) {
    let width = id === 4 ? 0.008 : 0.006
    box(p, steel, 0, -0.013, 0.021, width * 2 + 0.007, 0.008, 0.028, 0.001)
    box(p, black, 0, -0.017, 0.013, 0.014, 0.012, 0.033, 0.0015)
    for (let side of [-1, 1]) {
      box(p, black, side * width, -0.006, 0.029, 0.007, 0.011, 0.014, 0.0014)
      tube(p, dots, side * width, -0.004, 0.0365, 0.00125, 0.001, 'z')
    }
    let front = -fit[id][0] * 0.685
    box(p, steel, 0, -0.006, front, 0.004, 0.012, 0.009, 0.00065)
    box(p, dots, 0, -0.0019, front + 0.0047, 0.0022, 0.003, 0.0007)
  } else if (id === 8 || id === 9) {
    let front = id === 8 ? -0.691 : -0.59
    box(p, black, 0, -0.009, front, 0.007, 0.015, 0.028, 0.001)
    oval(p, dots, 0, -0.0018, front, 0.002, 0.002, 0.007)
    for (let side of [-1, 1]) box(p, black, side * 0.006, -0.007, -0.04, 0.005, 0.01, 0.014, 0.001)
  } else if (id === 13) {
    // Open ladder sight mounted to the side of the launcher.
    box(p, steel, 0.036, -0.055, -0.334, 0.084, 0.009, 0.02)
    box(p, black, 0.07, -0.099, -0.334, 0.016, 0.094, 0.024, 0.003)
    for (let side of [-1, 1]) box(p, black, side * 0.026, -0.011, -0.334, 0.004, 0.091, 0.009, 0.001)
    for (let j = -2; j <= 2; j++) box(p, steel, 0, j * 0.015, -0.334, 0.05, 0.0014, 0.005)
    box(p, black, 0, 0, -0.334, 0.001, 0.064, 0.003)
    tube(p, dots, 0, 0, -0.33, 0.0016, 0.002, 'z')
  }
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
  if (id > 0 && id <= 4) offset.y -= 0.009
  if (id === 8 || id === 9) offset.y -= 0.007
  if (id === 13) {
    offset.x = 0.071
    offset.y -= 0.039
  }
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
  sight(p, id)
  if (arms) {
    for (let j of [0, 1]) {
      let pistol = id >= 1 && id <= 5
      let hand = arms[pistol ? 0 : j].clone()
      let distance = [0.25, 0, 0, 0, 0, 0, 0.33, 0.37, 0.36, 0.32, 0.28, 0, 0, 0.29][id]
      if (pistol) {
        hand.scale.set(j ? -0.87 : 0.89, 0.88, 0.88)
        hand.position.set(j ? -0.015 : 0.01, -palm - (j ? 0.015 : 0.006), j ? -0.015 : 0.006)
        hand.rotation.set(0.68, j ? -0.38 : 0.38, j ? 0.21 : -0.18)
      } else if (bow) {
        hand.position.set(j ? -0.017 : 0.019, j ? -0.075 : -0.065, j ? 0.057 : 0.17)
        hand.rotation.set(j ? 0.78 : 0.3, j ? -0.1 : 0.48, j ? -0.14 : 0.25)
        if (!j) hand.name = 'draw'
      } else {
        hand.position.set(
          (id === 13 ? 0.071 : 0) + (j ? -0.008 : 0.006),
          j ? (id === 13 ? -0.204 : id === 8 || id === 9 ? -0.076 : -palm + 0.038) : -palm + 0.009,
          -j * distance,
        )
        hand.rotation.set(j ? 0.18 : 0.58, j ? -0.17 : 0.46, j ? -0.12 : -0.13)
        if (j) hand.scale.setScalar(0.94)
      }
      if (id === 8 && j) hand.name = 'pump'
      p.add(hand)
      if (j || bow) action.push(hand)
    }
  }
  if (bow || id === 10) {
    string = group(p)
    let tips = [V(0, 0, 0), V(0, 0, 0)]
    if (bow) {
      for (let part of action.filter((m) => m.name === 'body')) {
        let a = part.geometry.attributes.position
        part.userData.rest = a.array.slice()
        for (let n = 0; n < a.count; n++) {
          let tip = tips[a.getY(n) > 0 ? 1 : 0]
          if (abs(a.getY(n)) > abs(tip.y)) tip.fromBufferAttribute(a, n)
        }
      }
    } else tips = [V(-0.236, -0.08, -0.48), V(0.236, -0.08, -0.48)]
    string.userData.tips = tips
    for (let j = 0; j < 2; j++) tube(string, 0x292623, 0, 0, 0, 0.00078, 1)
    arrow = group(p, bow ? 0.021 : 0, bow ? -0.008 : -0.07, 0)
    tube(arrow, steel, 0, 0, -0.34, 0.0034, 0.68, 'z')
    for (let k of [-1, 1]) box(arrow, orange, k * 0.006, 0, -0.048, 0.009, 0.002, 0.067)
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
  let distance = b
    ? 0.669
    : p
      ? a
        ? 0.234
        : 0.352
      : i === 13
        ? 0.585
        : i === 7
          ? 0.51
          : i === 0 && a
            ? 0.154
            : a
              ? 0.298
              : 0.421
  let fov = a ? (i === 0 ? 34 : p ? 39 : i === 8 || i === 9 ? 38 : 51) : 52
  if (view.fov !== fov) {
    view.fov = fov
    view.updateProjectionMatrix()
  }
  rig.position.set(
    x * min(1, view.aspect * 1.55) * (a ? (b ? 0.24 : 0) : 1),
    -(a ? (b ? 0.006 : 0) : b ? 0.084 : p ? 0.072 : i === 13 ? 0.036 : 0.077) -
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
    if (o.name === 'pump') o.position.z = (o.geometry === arms[1].geometry ? -0.36 : 0) + cycle * 0.094
    if (o.name === 'rocket') o.visible = !!G.ammo
  }
  if (string) {
    let pull = b ? G.draw : 0
    arrow.position.z = b ? 0.145 + pull * 0.326 : -0.15
    if (b) {
      const toTarget = V(0, 0, -12).sub(rig.position).applyQuaternion(rig.quaternion.clone().invert())
      const shelf = V(0.021, -0.008, 0.035)
      const dir = toTarget.sub(shelf).normalize()
      arrow.position.copy(shelf).addScaledVector(dir, -(0.11 + pull * 0.326))
      arrow.quaternion.setFromUnitVectors(V(0, 0, -1), dir)
    }
    arrow.visible = !!G.ammo
    let flex = (x, y, z) => {
      let f = pull * clamp((abs(y) * 2) / fit[i][0], 0, 1) ** 2
      return V(x, y * (1 - f * 0.091), z + f * 0.112)
    }
    for (let o of action) {
      if (o.name === 'draw') {
        o.position.copy(arrow.position).add(V(0.022, -0.032, 0.012))
        o.visible = !!G.ammo
      }
      let base = o.userData.rest
      if (!base || o.userData.power === pull) continue
      o.userData.power = pull
      let a = o.geometry.attributes.position
      for (let n = 0; n < a.count; n++) {
        let j = n * 3,
          v = flex(base[j], base[j + 1], base[j + 2])
        a.setXYZ(n, v.x, v.y, v.z)
      }
      a.needsUpdate = true
    }
    string.children.forEach((o, j) => {
      let t = string.userData.tips[j],
        v = flex(t.x, t.y, t.z)
      o.position.copy(v).lerp(arrow.position, 0.5)
      v.sub(arrow.position)
      o.scale.y = v.length()
      o.quaternion.setFromUnitVectors(up, v.normalize())
    })
  }
  flash.visible = G.bang > time && i < 10
  flash.intensity = 1.5
}
