// Pose the normalized bind mesh in metres. The weights blend adjacent joints.
function animal(t, boar) {
  let id = boar ? 15 : G.loc === 2 ? 16 : G.loc === 4 && t.x <= 0 ? 17 : 14
  let source = models[id],
    bb = new T.Box3().setFromObject(source, true),
    size = bb.getSize(V()),
    length = boar ? 1.48 : id === 17 ? 2 : 1.78
  let scale = length / size.z,
    mid = bb.getCenter(V()),
    root = t.root
  t.center.y = boar ? 0.55 : id === 17 ? 1.21 : 1.03
  t.center.x = 0
  t.parts = []
  t.length = length
  t.h = size.y * scale
  let cursor = 0,
    H = t.h,
    doe = t.x > 0 && !boar && id !== 16
  for (let o of source.children) {
    let g = o.geometry.clone()
    g.translate(-mid.x, -bb.min.y, -mid.z)
    g.rotateY(pi / 2)
    g.scale(scale, scale, scale)
    let a = g.attributes.position
    if (doe) {
      let indices = []
      for (let j = 0; j < g.index.count; j += 3) {
        let i = g.index.getX(j)
        if (a.getY(i) < H * 0.77) indices.push(i, g.index.getX(j + 1), g.index.getX(j + 2))
      }
      g.setIndex(indices)
    }
    let skin = o.material.clone()
    const eye = id === 14 && o.name !== 'Object_7'
    if (id === 16) {
      skin.color.multiplyScalar(0.47)
      skin.emissive?.set(0)
    }
    if (eye) {
      skin.map = null
      skin.color.set(0x190f09)
      skin.metalness = 0.13
    }
    skin.roughness = eye ? 0.27 : 0.87
    skin.customProgramCacheKey = () => (eye ? 'eye' : 'pelt')
    if (!eye)
      skin.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
 float hair=fract(sin(dot(floor(vViewPosition.xy*vec2(1860.,3240.)),vec2(12.99,78.23)))*43758.54);
 vec3 fur=diffuseColor.rgb*(.32+.26*max(0.,normal.y));
 outgoingLight=(outgoingLight*1.19+fur)*(.901+.198*hair);
 outgoingLight+=vec3(.21,.135,.064)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 #include <opaque_fragment>`,
        )
      }
    let part = mesh(root, g, skin, 0, 0, 0)
    part.userData.zone = 'Body'
    // The compact bind weights encode limb membership, neck, skull, tail,
    // ears, knee, ankle and jaw in mesh vertex order.
    let data = new Float32Array(a.count * 9),
      base = a.array.slice()
    for (let j = 0; j < data.length; j++) data[j] = weights[id][cursor++] / (j % 9 === 1 ? 1 : 255)
    t.parts.push({ a, base, data })
  }
  // Ground the four feet independently, including the raised hoof in the antelope bind pose.
  const sole = [Infinity, Infinity, Infinity, Infinity]
  for (const { base, data } of t.parts)
    for (let i = 1, b = 1; i < base.length; i += 3, b += 9) sole[data[b]] = min(sole[data[b]], base[i])
  for (const { base, data } of t.parts)
    for (let i = 1, b = 1; i < base.length; i += 3, b += 9)
      base[i] -=
        (sole[data[b]] * data[b - 1] * clamp(1 - base[i] / (0.37 * H), 0, 1)) /
        max(0.29, 1 - sole[data[b]] / (0.37 * H))
  t.boar = boar
  t.step = 0
  t.headAngle = 0
}
function gait(t, dt, a, alert, run, walk) {
  let p = t.root,
    H = t.h,
    L = t.length,
    B = t.boar,
    dir = t.direction || (t.x > 0 ? -1 : 1)
  let trot = walk && sin(a * 0.34) > 0.76,
    speed = run ? 3.85 : walk && !alert ? (trot ? 1.3 : 0.43) : 0
  let stride = run ? 1.9 : trot ? 1.18 : 0.74,
    stance = run ? 0.31 : trot ? 0.45 : 0.58
  t.step += (dt * speed * 2 * pi) / stride
  // Keep the herd inside the clearing, turning before the stream or tree line.
  const limit = G.loc === 2 ? 12 : 2.6 + t.d * 0.31
  const bank = -4 + 1.3 * sin(t.d * 0.34)
  let left = -limit,
    right = limit
  if (G.loc === 3) {
    if (t.x < bank) ((left = min(-limit, bank - 4)), (right = bank - 1.86))
    else left = bank + 1.86
  }
  if ((p.position.x >= right && dir > 0) || (p.position.x <= left && dir < 0)) t.direction = dir = -dir
  if (!t.oriented) {
    p.rotation.y = dir < 0 ? pi : 0
    t.oriented = true
  }
  p.rotation.y += ((dir < 0 ? pi : 0) - p.rotation.y) * min(1, dt * 7)
  p.position.x += dt * speed * cos(p.rotation.y)
  let y = height(p.position.x, -t.d)
  p.position.y = y
  let slope = clamp(
    (height(p.position.x + 0.51, -t.d) - height(p.position.x - 0.51, -t.d)) * dir,
    -0.36,
    0.36,
  )
  let fall = t.dead ? min(1, (time - t.dead) * 1.74) : 0
  p.rotation.z = slope + (run ? 0.084 * sin(t.step) : 0)
  p.rotation.x = fall * 1.59
  p.position.y += fall * 0.205
  let target = fall
    ? -0.48
    : alert
      ? 0.045
      : walk
        ? -0.25
        : B
          ? -0.19 + 0.14 * sin(a)
          : -0.96 + 0.93 * sin(a * 0.92)
  t.headAngle += (target - t.headAngle) * min(1, dt * 3.1)
  let legs = []
  for (let j = 0; j < 4; j++) {
    let phase = t.step + (run ? [0, 0.57, 3.2, 3.77] : trot ? [0, pi, pi, 0] : [0, pi, pi / 2, pi * 1.5])[j]
    // During stance the hoof travels backwards exactly as fast as the spine advances.
    let phase01 = (phase / (2 * pi)) % 1,
      swing = clamp((phase01 - stance) / (1 - stance), 0, 1)
    let dx = speed ? stride * (stance * 0.5 - phase01 + swing * swing * (3 - 2 * swing)) : 0
    let lift = fall ? 0.22 * fall : speed ? sin(swing * pi) ** 2 * (run ? 0.226 : trot ? 0.137 : 0.075) : 0
    let lx = (j < 2 ? -0.275 : 0.229) * L + dx
    let floor = height(p.position.x + lx * dir, -t.d + (j % 2 ? 0.108 : -0.108) * dir) - y - lx * slope
    // Upper leg, hock and ankle form a hinged chain between hip and hoof.
    let bend = (j < 2 ? -1 : 1) * Math.sqrt(max(0, lift * H * 0.079))
    if (fall) dx = (j < 2 ? 0.19 : -0.12) * fall
    legs.push([dx, lift, clamp(floor, -0.13, 0.13), bend])
  }
  let angle = t.headAngle,
    c = cos(angle),
    s = sin(angle),
    cx = L * 0.139,
    cy = H * (B ? 0.51 : 0.472),
    bob = run ? 0.061 * sin(t.step * 2) : 0.008 * sin(a * 3)
  for (let { a: attr, base, data: w } of t.parts) {
    let arr = attr.array
    for (let j = 0, b = 0; j < arr.length; j += 3, b += 9) {
      let x = base[j],
        y = base[j + 1],
        z = base[j + 2],
        leg = w[b],
        neck = w[b + 2],
        head = w[b + 3],
        tail = w[b + 4],
        ear = w[b + 5]
      let [dx, lift, floor, bend] = legs[w[b + 1]]
      let q = x - cx,
        r = y - cy
      arr[j] =
        x +
        neck * ((c - 1) * q - s * r) +
        leg * (dx * (0.22 + 0.78 * w[b + 6]) + bend * Math.max(0, 1 - abs(y / H - 0.18) * 5.3)) +
        head * 0.04 * angle
      arr[j + 1] =
        y +
        neck * (s * q + (c - 1) * r) +
        leg * (lift + floor) * (1 - y / H) +
        bob * (1 - leg) +
        tail * (alert ? 0.18 : 0.025 * sin(a * 4)) +
        w[b + 8] * 0.006 * sin(a * 9)
      arr[j + 2] = z + ear * 0.036 * sin(a * 14) * max(0, sin(a * 1.8)) + 0.03 * tail * sin(a * 5)
    }
    attr.needsUpdate = true
  }
}
