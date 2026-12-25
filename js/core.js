const T = THREE,
  V = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  { sin, cos, abs, max, min } = Math,
  $ = (id) => document.getElementById(id),
  clamp = (x, a, b) => max(a, min(b, x)),
  touch = matchMedia('(pointer:coarse)').matches,
  places = ['Pine Ridge', 'Mount Everest', 'Red Basin', 'Rainforest', 'Amber Woods'],
  desc = [
    'Target range  /  10–320 m',
    'High camp  /  300–1500 m',
    'Desert  /  demolition',
    'River trail  /  big game',
    'Dawn stand  /  deer',
  ],
  guns = [
    // capacity, speed, interval, kick, spread mrad, zoom, reload, drag
    ['Field AR-15', 30, 910, 0.103, 0.45, 1.6, 5, 1.65, 0.00054],
    ['Classic .45', 8, 260, 0.24, 0.82, 3, 2, 1.45, 0.001],
    ['Striker 9', 17, 376, 0.14, 0.52, 3.6, 2.4, 1.24, 0.0011],
    ['Frontier .357', 6, 440, 0.35, 1, 2.6, 3, 2.1, 0.0009],
    ['Titan .50', 7, 465, 0.4, 1.27, 3.1, 2.8, 1.8, 0.0008],
    ['Match .22', 10, 333, 0.17, 0.21, 1.4, 4, 1.33, 0.0013],
    ['Summit .308', 5, 841, 1.02, 0.97, 0.39, 18, 2.2, 0.00043],
    ['Atlas .50 BMG', 10, 890, 1.25, 1.4, 0.22, 42, 2.8, 0.00029],
    ['Pump 12 GA', 6, 405, 0.78, 1.2, 30, 2.2, 2.65, 0.002],
    ['Trail .30-30', 7, 720, 0.6, 0.79, 1.3, 3.5, 2.35, 0.00073],
    ['Raven crossbow', 1, 121, 0.6, 0.27, 0.95, 8, 1.85, 0.001],
    ['Compound bow', 1, 91, 0.45, 0.13, 1.2, 3, 0.7, 0.0013],
    ['Yew recurve', 1, 64, 0.5, 0.1, 1.8, 2, 0.56, 0.0015],
    ['Bazooka', 1, 165, 1.3, 1.75, 2.1, 4, 3.3, 0.0004],
  ],
  opt = Object.assign(
    {
      quality: 'Auto',
      volume: 55,
      sensitivity: 50,
      left: false,
      assist: true,
      units: 'm',
      cam: true,
      gyro: false,
    },
    JSON.parse(localStorage.wildPrefs || '{}'),
  ),
  G = (window.GAME = {
    loc: 0,
    weapon: 0,
    state: 'menu',
    targets: [],
    shots: 0,
    score: 0,
    hits: 0,
    longest: 0,
    ammo: 30,
    fps: 0,
  }),
  renderer = new T.WebGLRenderer({
    logarithmicDepthBuffer: true,
    alpha: true,
    antialias: !touch,
    powerPreference: 'high-performance',
  }),
  canvas = renderer.domElement,
  camera = new T.PerspectiveCamera(60, 1, 0.035, 80000),
  view = new T.PerspectiveCamera(54, 1, 0.006, 6),
  overlay = new T.Scene()
document.body.prepend(canvas)
renderer.autoClear = false
renderer.shadowMap.type = T.PCFSoftShadowMap
let world,
  seed = 11,
  quality = 2,
  time = 0,
  wind = 0
function rnd() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const maps = {},
  materials = {},
  geos = {}
function texturePath(i) {
  return 'assets/' + (quality < 2 && ![3, 4, 11].includes(i) ? 'small/' : '') + i + '.webp'
}
function map(i) {
  if (!maps[i]) {
    let t = new T.TextureLoader().load(texturePath(i))
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
    if (i < 5) t.mapping = T.EquirectangularReflectionMapping
    maps[i] = t
  }
  return maps[i]
}
function mat(c, m = 0, r = 0.74, i) {
  if (c.isMaterial) return c
  let key = [c, m, r, i].join()
  return (materials[key] ??= new T.MeshStandardMaterial({
    color: c,
    metalness: m,
    roughness: r,
    map: i != null ? map(i) : null,
  }))
}
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
function group(...args) {
  return add(args[0], new T.Group(), ...args.slice(1))
}
function mesh(p, geo, c, x, y, z, a = 1, b = 1, d = 1) {
  let o = add(p, new T.Mesh(geo, mat(c)), x, y, z)
  o.scale.set(a, b, d)
  o.castShadow = o.receiveShadow = true
  return o
}
function box(p, c, x, y, z, a, b, d, r = 0) {
  if (r && T.RoundedBoxGeometry)
    return mesh(p, (geos[[a, b, d, r]] ??= new T.RoundedBoxGeometry(a, b, d, 1, r)), c, x, y, z)
  return mesh(p, (geos.box ??= new T.BoxGeometry()), c, x, y, z, a, b, d)
}
function oval(p, c, x, y, z, a, b, d) {
  return mesh(p, (geos.ball ??= new T.SphereGeometry(1, 16, 12)), c, x, y, z, a, b, d)
}
function tube(p, c, x, y, z, r, h, axis = 'y', top = 1, n = 16) {
  let o = mesh(p, (geos['c' + top + '_' + n] ??= new T.CylinderGeometry(top, 1, 1, n)), c, x, y, z, r, h, r)
  if (axis == 'z') o.rotation.x = pi / 2
  if (axis == 'x') o.rotation.z = -pi / 2
  return o
}
function rod(p, c, a, b, r, t = 1, n = 10) {
  let v = V(...b).sub(V(...a)),
    o = tube(
      p,
      c,
      ...V(...a)
        .lerp(V(...b), 0.5)
        .toArray(),
      r,
      v.length(),
      'y',
      t,
      n,
    )
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return o
}
function paint(draw, size = 512) {
  let e = document.createElement('canvas')
  e.width = e.height = size
  draw(e.getContext('2d'), size)
  let t = new T.CanvasTexture(e)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return new T.MeshStandardMaterial({ map: t })
}
function batch(root) {
  root.updateMatrixWorld()
  let bins = {}
  root.traverse((o) => {
    if (o.isMesh) (bins[o.geometry.uuid + o.material.uuid] ??= []).push(o)
  })
  for (let bin of Object.values(bins)) {
    if (bin.length < 2) continue
    let o = bin[0],
      inst = new T.InstancedMesh(o.geometry, o.material, bin.length)
    bin.forEach((m, i) => {
      inst.setMatrixAt(i, m.matrixWorld)
      m.removeFromParent()
    })
    inst.castShadow = inst.receiveShadow = true
    root.add(inst)
  }
}
