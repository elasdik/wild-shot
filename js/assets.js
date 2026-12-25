const ids =
  '62977bb4 93082b4e 972e3643 360c6276 cabde59f 320a8c76 cdefd833 451c6472 9f647643 c781f7f4 1f998195 96231298 a2385a27 99c0af8a 0523afd3 fdd9a3b9 a08d208d 01f33919 unused e7ba6d44 786308c0 f6fef44f'.split(
    ' ',
  )
const biomes = [
  'fir_sapling_medium grass_medium_01 rock_moss_set_01 ammo_box wooden_crate_01',
  '21 namaqualand_boulder_02',
  '16 19 20 wild_rooibos_bush namaqualand_boulder_02 dry_branches_medium_01 barrel_03',
  '14 15 island_tree_01 fern_02 shrub_03 grass_medium_01 rock_moss_set_01',
  '14 17 tree_small_02 dry_branches_medium_01 grass_medium_01 rock_moss_set_01',
]
const library = {},
  loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder),
  detailMaps = {}
let previousQuality = -1,
  epoch = 0,
  environment,
  dem,
  activeData = -1
function readModel(id) {
  let key = ids[id] || id
  return (library[key] ??= loader.loadAsync('assets/models/' + key + '.glb').then(({ scene }) => {
    let root = new T.Group()
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      if (!o.isMesh || /Case50cal/.test(o.name)) return
      let g = new T.BufferGeometry(),
        src = o.geometry
      for (let [name, a] of Object.entries(src.attributes)) {
        if (!['position', 'normal', 'uv'].includes(name)) continue
        let out = new Float32Array(a.count * a.itemSize)
        for (let i = 0; i < a.count; i++)
          for (let j = 0; j < a.itemSize; j++) out[i * a.itemSize + j] = a.getComponent(i, j)
        g.setAttribute(name, new T.BufferAttribute(out, a.itemSize))
      }
      g.setIndex(src.index.clone())
      g.applyMatrix4(o.matrixWorld)
      let m = o.material
      m.roughness = clamp(m.roughness, 0.22, 0.92)
      if (m.transparent || m.alphaTest) {
        m.transparent = false
        m.alphaTest = 0.45
        m.depthWrite = true
        m.side = T.DoubleSide
      }
      if (m.map) m.map.anisotropy = 4
      let part = new T.Mesh(g, m)
      part.name = o.name
      part.castShadow = part.receiveShadow = true
      root.add(part)
    })
    return root
  }))
}
function release(root) {
  let done = new Set()
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose()
    if (o.isDirectionalLight) o.shadow.dispose()
    if (o.geometry && !Object.values(geos).includes(o.geometry)) o.geometry.dispose()
    let m = o.material
    if (m && !done.has(m) && !Object.values(materials).includes(m)) {
      done.add(m)
      for (let t of Object.values(m)) if (t?.isTexture && !Object.values(maps).includes(t)) t.dispose()
      m.dispose()
    }
  })
}
const models = {},
  weights = {}
async function prepare(l) {
  if (activeData === l && previousQuality === quality) {
    if (world) release(world)
    world = null
    return
  }
  previousQuality = quality
  let ticket = ++epoch
  $('loading').hidden = false
  $('progress').value = 0
  if (world) {
    release(world)
    world = null
  }
  for (let k of Object.keys(maps))
    if (+k !== 12 && +k !== 11) {
      maps[k].dispose()
      delete maps[k]
    }
  for (let k of Object.keys(atlasCache)) {
    atlasCache[k].dispose()
    delete atlasCache[k]
    for (let name of Object.keys(materials))
      if (name.startsWith(k)) {
        materials[name].dispose()
        delete materials[name]
      }
  }
  if (environment) {
    environment.dispose()
    environment = null
  }
  for (let key of Object.keys(models)) {
    delete weights[key]
    delete models[key]
    delete library[ids[key] || key]
  }
  for (let t of Object.values(detailMaps)) t.dispose()
  if (activeData >= 0)
    for (let k of [activeData, activeData + 5]) {
      maps[k]?.dispose()
      delete maps[k]
    }
  activeData = -1
  dem = null
  let list = biomes[l].split(' '),
    tasks = list.map(async (k) => {
      let m = await readModel(k)
      if (epoch === ticket) models[k] = m
    })
  for (let key of list.filter((k) => k >= 14 && k <= 17))
    tasks.push(
      fetch('assets/models/' + ids[key] + '.rig')
        .then((r) => r.arrayBuffer())
        .then((data) => {
          if (ticket === epoch) weights[key] = new Uint8Array(data)
        }),
    )
  tasks.push(
    new T.RGBELoader().loadAsync('assets/' + l + '.hdr').then((h) => {
      if (epoch !== ticket) return h.dispose()
      let pm = new T.PMREMGenerator(renderer)
      environment = pm.fromEquirectangular(h)
      pm.dispose()
      h.dispose()
    }),
  )
  tasks.push(
    new T.TextureLoader().loadAsync('assets/n' + l + '.webp').then((t) => {
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = 4
      detailMaps.surface = t
    }),
  )
  if (l === 1)
    tasks.push(
      Promise.all(
        [12, 10].map(
          async (n) => new Uint16Array(await (await fetch('assets/hills' + n + '.bin')).arrayBuffer()),
        ),
      ).then((data) => (dem = data)),
    )
  for (let i of [l + 5, 10, ...(l < 3 ? [l] : [])])
    if (!maps[i]) {
      let t = map(i)
      tasks.push(
        new Promise((resolve, reject) => {
          let started = performance.now()
          function check() {
            if (t.image || ticket !== epoch) return resolve()
            if (performance.now() - started > 25000) return reject(new Error('Texture unavailable'))
            requestAnimationFrame(check)
          }
          check()
        }),
      )
    }
  tasks.push(readModel(0), readModel(G.weapon))
  let count = 0
  await Promise.all(
    tasks.map((p) =>
      p.then(() => {
        $('progress').value = ++count / tasks.length
      }),
    ),
  )
  if (ticket === epoch) activeData = l
}
function prop(parent, key, x, y, z, height, angle = 0) {
  let obj = models[key].clone(),
    bb = new T.Box3().setFromObject(obj),
    s = height / (bb.max.y - bb.min.y)
  let anchor = group(parent, x, y, z)
  anchor.rotation.y = angle
  obj.scale.setScalar(s)
  obj.position.copy(bb.getCenter(V())).multiplyScalar(-s)
  obj.position.y = -s * bb.min.y
  anchor.add(obj)
  return anchor
}
function relief(x, z) {
  let i = Math.floor(x),
    j = Math.floor(z),
    a = x - i,
    b = z - j
  a *= a * (3 - 2 * a)
  b *= b * (3 - 2 * b)
  const hash = (u, v) => {
    let f = sin(17.71 * u + 54.139 * v) * 9317.19
    return f - Math.floor(f)
  }
  return (
    (1 - b) * ((1 - a) * hash(i, j) + a * hash(i + 1, j)) +
    b * ((1 - a) * hash(i, j + 1) + a * hash(i + 1, j + 1)) -
    0.5
  )
}
function ridge(x, z) {
  function sample(data, spacing) {
    let a = clamp(300 + x / spacing, 0, 598.999),
      b = clamp(300 + z / spacing, 0, 598.999),
      i = Math.floor(a) + 600 * Math.floor(b),
      u = a % 1,
      v = b % 1
    return (
      ((1 - u) * data[i] + u * data[i + 1]) * (1 - v) +
      v * ((1 - u) * data[i + 600] + u * data[i + 601]) -
      data[180300]
    )
  }
  let r = Math.hypot(x, z),
    mix = clamp((r - 7900) / 1800, 0, 1)
  let h = sample(dem[0], 33.75) * (1 - mix) + sample(dem[1], 135) * mix
  return r < 6
    ? 0.034 * sin(x + z)
    : clamp((r - 6) / 28, 0, 1) *
        (h -
          7 +
          1.6 * sin(x * 0.25) * cos(z * 0.12) +
          clamp((r - 1450) / 1200, 0, 1) *
            (53 * relief(x / 168, z / 168) + 26 * relief(x / 91, z / 91) + 14 * relief(x / 59, z / 59)))
}
