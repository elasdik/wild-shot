function shade(p, x, y, z, r) {
  let m = (materials.shadow ??= new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: paint((c) => {
      let g = c.createRadialGradient(256, 256, 0, 256, 256, 256)
      g.addColorStop(0, '#1a1006aa')
      g.addColorStop(1, '#140e0600')
      c.fillStyle = g
      c.fillRect(0, 0, 512, 512)
    }).map,
  }))
  let s = mesh(p, (geos.card ??= new T.PlaneGeometry()), m, x, y, z, r, r * 0.7, 1)
  s.rotation.x = -pi / 2
  s.raycast = () => {}
  s.castShadow = false
}
let dust
function weather(p, l) {
  dust = null
  if (l === 0 || l === 2) return
  let geo = new T.BufferGeometry(),
    a = []
  for (let i = 0; i < (l === 1 ? 2700 : 650); i++) a.push((rnd() - 0.5) * 49, rnd() * 13, -rnd() * 41)
  geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  dust = add(
    p,
    new T.Points(
      geo,
      new T.PointsMaterial({
        size: l === 1 ? 0.024 : l === 4 ? 0.084 : 0.018,
        color: l === 1 ? 0xffffff : l === 4 ? 0xff982e : 0xffdf8f,
        opacity: 0.63,
        transparent: true,
        depthWrite: false,
      }),
    ),
  )
  if (l >= 3) {
    let shafts = new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      map: paint((c) => {
        let g = c.createLinearGradient(0, 0, 512, 0)
        g.addColorStop(0, '#fffacc00')
        g.addColorStop(0.45, '#fffacc15')
        g.addColorStop(1, '#fffacc00')
        c.fillStyle = g
        c.fillRect(0, 0, 512, 512)
      }).map,
    })
    for (let i = 0; i < 18; i++) {
      let s = mesh(p, geos.card, shafts, rnd() * 42 - 21, 9, -6 - rnd() * 24, 1 + rnd() * 4, 22, 1)
      s.rotation.z = -0.49
      s.castShadow = false
    }
  }
}
function drift(dt) {
  if (!dust) return
  let a = dust.geometry.attributes.position
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i) + dt * wind * 0.67,
      y = a.getY(i) - dt * (G.loc === 1 ? 1 : 0.2)
    a.setXY(i, x > 24 ? -24 : x < -24 ? 24 : x, y < 0 ? 13 : y)
  }
  a.needsUpdate = true
}
