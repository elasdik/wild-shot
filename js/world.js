const timber = mat(0xd6b697, 0, 0.84, 12),
  iron = mat(0x434849, 0.36),
  orange = 0xff5416
function height(x, z) {
  let d = -z,
    l = G.loc,
    h = sin(x * 0.42 + z * 0.17) * cos(z * 0.34) * 0.33 + sin(x * 0.12 + z * 0.15) * 1.15
  if (l === 1) return ridge(x, z)
  if (!l)
    return (
      max(0, min(5, (abs(x) - 13 - d * 0.085) * 0.72)) +
      min(12 + sin(x * 0.19) * 1.4, max(0, (d - 323) * 0.61))
    )
  if (l === 2)
    return (
      (h * 0.15 +
        sin(x * 0.067 + z * 0.091) * 1.27 +
        sin(x * 0.15 - z * 0.074) * 0.42 +
        max(0, min(1, (Math.sqrt(x * x + 49) + Math.sqrt(z * z + 49) - 32) / 50)) *
          (4 + sin(x * 0.059 + z * 0.071) * 6)) *
      min(1, Math.hypot(x, z) / 32)
    )
  return h * 0.43 - (l === 3 ? max(0, 1.3 - abs(x + 4 + sin(z * 0.34) * 1.3) * 0.54) : 0)
}
function terrain(p) {
  let l = G.loc,
    size = [750, 78800, 590, 210, 210][l],
    n = l === 1 ? (quality > 1 ? 410 : 236) : quality > 1 ? 212 : 128,
    g = new T.PlaneGeometry(size, size, n, n).rotateX(-pi / 2),
    a = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < a.count; i++) {
    let f = (t) =>
        l === 1
          ? Math.sign(t) *
            (abs(t) < 0.31
              ? 1900 * (0.144 * abs(t / 0.31) + 0.856 * (t / 0.31) ** 4)
              : abs(t) < 0.87
                ? 1900 + 14500 * (abs(t) - 0.31)
                : 10020 + 225000 * (abs(t) - 0.87))
          : size * 0.5 * Math.sign(t) * abs(t) ** 1.6,
      x = f((a.getX(i) * 2) / size),
      z = f((a.getZ(i) * 2) / size)
    a.setXYZ(i, x, height(x, z), z)
    uv.setXY(i, x / 6, z / 6)
  }
  g.computeVertexNormals()
  let m = new T.MeshStandardMaterial({ map: map(l + 5), roughness: 0.93 })
  m.normalMap = detailMaps.surface
  m.roughnessMap = detailMaps.surface
  m.normalScale.setScalar(l === 1 ? 0.29 : 0.63)
  m.customProgramCacheKey = () => 'ground' + l
  m.onBeforeCompile = (s) => {
    s.uniforms.rock = { value: map(10) }
    s.vertexShader =
      'varying vec3 terrainPos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n terrainPos=position;')
    s.fragmentShader =
      'varying vec3 terrainPos; uniform sampler2D rock;\n' +
      s.fragmentShader
        .replace('roughnessFactor *= texelRoughness.g;', 'roughnessFactor *= texelRoughness.b;')
        .replace(
          '#include <normal_fragment_maps>',
          `
 vec3 detail=texture2D(normalMap,vNormalMapUv).rgb;
 vec3 bump=vec3(detail.xy*2.-1.,1.);
 bump.xy*=normalScale;normal=normalize(tbn*bump);`,
        )
        .replace(
          '#include <map_fragment>',
          `
 vec2 u=vMapUv;
 vec4 tex=mix(texture2D(map,u),texture2D(map,u*.29+sin(u*.53)*.12),.39);
 float slope=1.-abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y);
 vec3 wN=inverseTransformDirection(normalize(vNormal),viewMatrix);
 vec4 stone=mix(texture2D(rock,u*.54),texture2D(rock,u*.037+sin(u.yx*.09)*.24),.56);
 float mask=smoothstep(.07,.37,slope+tex.r*.06);
 diffuseColor*=mix(tex,stone,mask);
 ${
   l === 0
     ? `
 vec3 gravel=texture2D(rock,u*2.71).rgb;
 float grass=smoothstep(.174,.387,texture2D(map,u*.24).g+.12*stone.r+.22*smoothstep(.75,1.9,abs(u.x)));
 diffuseColor.rgb=mix(.64*tex.rgb+.34*gravel,tex.rgb*vec3(.47,.89,.29),grass);
 float tyre=abs(abs(terrainPos.x+sin(u.y*.56)*.44-2.7)-.85);
 float tread=step(.046,mod(terrainPos.z+tyre*.48,.17));
 diffuseColor.rgb*=1.-(1.-smoothstep(.074,.14,tyre))*(.13+.24*tread);
 `
     : ''
 }
 ${
   l === 1
     ? `
 float rangeMix=smoothstep(4.,130.,length(u));
 vec3 weights=pow(abs(wN),vec3(3.));
 weights/=max(.001,weights.x+weights.y+weights.z);
 vec3 q=terrainPos*.0038;
 vec3 granite=texture2D(rock,q.zy).rgb*weights.x+texture2D(rock,q.xz).rgb*weights.y+texture2D(rock,q.xy).rgb*weights.z;
 q=terrainPos*.026;
 vec3 fine=texture2D(rock,q.zy).rgb*weights.x+texture2D(rock,q.xz).rgb*weights.y+texture2D(rock,q.xy).rgb*weights.z;
 tex.rgb=mix(texture2D(map,u*3.4).rgb*1.12,tex.rgb,smoothstep(0.,11.,length(u)));
 float fracturing=granite.r*.8+fine.r*.54;
 vec3 veins=texture2D(rock,u*vec2(.007,.013)+vec2(.1,.2)).rgb;
 float strata=sin(.062*u.y+4.*veins.r+2.*sin(.038*u.x));
 float scree=smoothstep(.06,.29,slope+.041*strata+.52*(fracturing-.49)+.39*(veins.r-.32));
 vec3 ice=mix(tex.rgb*vec3(.84,.91,1.),vec3( .68,.79,.98)*(.68+fracturing*.85),rangeMix);
 vec3 wall=(.21*granite+.16*fine+.14*veins)*vec3(.57,.85,1.45);
 diffuseColor.rgb=mix(ice,wall,scree);
 `
     : ''
 }
 ${l === 2 ? 'diffuseColor.rgb=vec3(.93,.51,.205)*(.46+tex.r*1.1);' : ''}
 ${l === 3 ? 'diffuseColor.rgb*=mix(.37,1.,smoothstep(.1,.52,abs(u.x+.666+sin(u.y*2.04)*.217)));' : ''}`,
        )
  }
  mesh(p, g, m, 0, 0, 0).castShadow = false
  if (l === 2) {
    for (let j = 0; j < 3; j++) {
      let R = (l === 1 ? 1880 : 410) * (1 + j * 0.72),
        geo = new T.PlaneGeometry(1, 1, quality < 2 ? 344 : 680, quality < 2 ? 26 : 58),
        pos = geo.attributes.position,
        colors = []
      for (let i = 0; i < pos.count; i++) {
        let t = pos.getX(i) * pi * 2,
          b = pos.getY(i) + 0.5,
          u = t + b * 0.05 + 0.014 * sin(t * 31 + b * 5) + 0.005 * cos(t * 109 - b * 8)
        let y =
          0.17 +
          0.112 * sin(u * 8 + j) +
          0.06 * cos(u * 19 - j) +
          0.03 * sin(u * 39) +
          0.017 * sin(u * 89 + j)
        if (l === 2) y = clamp(y * 3 - 0.5, 0, 0.28) * 0.45
        else
          y =
            0.064 +
            abs(
              0.168 * sin(u * 7 + j) +
                0.05 * cos(u * 18) +
                0.034 * sin(u * 37) +
                0.013 * cos(u * 89) +
                0.007 * sin(u * 245),
            )
        let r = R * (0.73 + 0.25 * b + 0.026 * sin(t * 51) + 0.014 * cos(t * 107) + rnd() * 0.018)
        pos.setXYZ(
          i,
          r * sin(t),
          R * (b * (y * (l === 1 ? 0.92 : 0.69) + 0.18) - 0.18 + j * 0.038 * b + rnd() * 0.012),
          -r * cos(t),
        )
        geo.attributes.uv.setXY(i, t * 78, b * 11)
        let c = new T.Color(
          l === 1
            ? b > 0.53 + rnd() * 0.21 + 0.13 * sin(u * 92)
              ? 0xffffff
              : 0x667689
            : l === 2
              ? sin(b * 75) > 0.4
                ? 0xd49066
                : 0xb95c32
              : 0x405444,
        )
        colors.push(c.r, c.g, c.b)
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geo.computeVertexNormals()
      mesh(
        p,
        geo,
        new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, map: map(l === 1 ? 6 : 10) }),
        0,
        0,
        0,
      ).castShadow = false
    }
  }
}
const clock = { value: 0 }
function camp(p) {
  let l = G.loc
  if (!l || l === 4) {
    for (let i = -8; i <= 8; i++) box(p, timber, i * 0.36, l ? 2 : -0.04, 0, 0.355, 0.08, 4)
    for (let s of [-1, 1]) {
      box(p, timber, s * 1.97, l ? 2.34 : 1.6, -1.52, 0.16, l ? 0.76 : 3.2, 0.16)
      if (!l) {
        box(p, iron, s * 1.96, 1.24, 0.35, 0.085, 2.5, 3.8)
        box(p, timber, s * 1.96, 1.34, -1.64, 0.22, 2.68, 0.12)
        for (let j = 0; j < 4; j++)
          box(
            p,
            mat(0x807b54),
            s * (1.62 + (j % 2) * 0.32),
            1.04 + Math.floor(j / 2) * 0.17,
            -1.43,
            0.376,
            0.173,
            0.34,
            0.06,
          )
      }
    }
    let y = l ? 2.79 : 0.9
    box(p, timber, 0, y, -1.55, 4, 0.13, 0.63)
    if (!l) {
      prop(p, 'ammo_box', -0.89, 0.97, -1.54, 0.23, 0.6)
      prop(p, 'wooden_crate_01', 2.87, 0.04, -2.7, 0.63, 0.1)
      for (let j = 0; j < 17; j++)
        tube(p, brass, 0.75 + rnd() * 0.24, 0.979, -1.5 + rnd() * 0.16, 0.009, 0.049, 'z').rotation.y = j
      for (let x of [-1, 1])
        box(p, new T.MeshBasicMaterial({ color: 0xfff4d2 }), x, 3.18, -0.84, 0.16, 0.035, 1.52)
      for (let s of [-1, 1]) {
        for (let j = 0; j < 21; j++) {
          let d = 6 + j * 3,
            x = s * (8 + d * 0.088),
            h = 1.05 + 0.1 * sin(j * 2)
          box(p, timber, x, h * 0.5, -d, 0.18, h, 0.17)
          for (let b of [0.39, 0.83]) box(p, timber, x, b, -d, 0.09, 0.137, 3.18).rotation.y = -s * 0.088
          box(p, orange, x, h - 0.14, -d, 0.19, 0.066, 0.18)
        }
        for (let j = 0; j < 4; j++) {
          let d = 18 + j * 24,
            x = s * (7.45 + 0.089 * d)
          tube(p, silver, x, 1.7, -d, 0.041, 3.4)
          for (let a = 0; a < 5; a++)
            tube(
              p,
              a % 2 ? 0xfff5d8 : orange,
              x + 0.12 + a * 0.221,
              3.21 - a * 0.025,
              -d,
              0.22 - a * 0.025,
              0.23,
              'x',
              0.9,
            ).rotation.z -= 0.11
        }
      }
      box(p, iron, 0, 3.44, 0.64, 15, 0.16, 4.7)
      for (let i = -1; i <= 2; i++) box(p, timber, 0, 3.28, i * 1.3, 14, 0.21, 0.12)
      for (let d of [10, 25, 50, 100, 200, 320]) {
        let x = -6 - d * 0.037
        box(p, timber, x, 0.8, -d - 0.12, 0.11, 1.6, 0.1)
        let m = paint((c) => {
          c.fillStyle = '#182831'
          c.fillRect(0, 0, 512, 512)
          c.fillStyle = 'white'
          c.font = 'bold 195px Arial'
          c.textAlign = 'center'
          c.fillText(d, 256, 300)
          c.font = '64px Arial'
          c.fillText('METERS', 256, 408)
        })
        box(p, m, x, 1.6, -d, 1.25, 1, 0.07)
      }
    }
  }
  if (l === 1) {
    for (let s of [-1, 1]) {
      tube(p, timber, -3.96 + s * 1.25, 1.45, -4.08, 0.027, 3.17)
      prop(p, 21, s * 4.4, -0.03, -3.34, 1.73, s * 0.38)
      for (let i = 0; i < 3; i++) {
        let x = s * (2.15 + i * 0.23)
        tube(p, i === 1 ? orange : iron, x, 0.5, -2, 0.117, 1)
        tube(p, iron, x, 1.06, -2, 0.048, 0.15)
        oval(p, i === 1 ? orange : iron, x, 0.978, -2, 0.116, 0.081, 0.116)
        for (let h of [0.14, 0.62, 0.81])
          tube(p, h === 0.62 ? 0xf7f1c9 : steel, x, h, -2, 0.119, h === 0.62 ? 0.15 : 0.043)
        tube(p, brass, x, 1.1, -2, 0.023, 0.18, 'x')
        tube(p, 0xc5351b, x, 1.14, -2, 0.071, 0.016)
      }
    }
    const cable = (u) => [-5.21 + 2.5 * u, 3.02 - 0.39 * sin(pi * u), -4.08]
    for (let i = 0; i < 10; i++) {
      rod(p, iron, cable(i / 10), cable((i + 1) / 10), 0.007)
      let [x, y, z] = cable((i + 0.5) / 10)
      let flag = mesh(
        p,
        new T.PlaneGeometry(0.226, 0.27, 8, 5),
        [0x194cb7, 0xffffed, 0xd3341d, 0x148747, 0xfdb524][i % 5],
        x,
        y - 0.135,
        z,
      )
      flag.rotation.z = Math.atan(-0.49 * cos((pi * (i + 0.5)) / 10))
      flag.material = flag.material.clone()
      flag.material.side = T.DoubleSide
      flag.material.onBeforeCompile = (s) => {
        s.uniforms.clock = clock
        s.vertexShader =
          'uniform float clock;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            'vec3 transformed=position; float flutter=sin(clock*6.+modelMatrix[3].x*7.+position.y*5.); transformed.z+=(.167-position.y)*(.46+.29*flutter);transformed.x+=(.21-position.y)*.38;',
          )
      }
    }
  }
}
function loadWorld(l) {
  if (world)
    world.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      if (o.isDirectionalLight) o.shadow.dispose()
    })
  G.loc = l
  seed = 82
  G.targets = []
  wind = [0.5, 6, -3, 1, -1.7][l]
  world = new T.Scene()
  world.environment = overlay.environment = environment.texture
  world.environmentIntensity = 0.45
  overlay.environmentIntensity = 0.88
  world.background = l < 3 ? map(l) : null
  world.backgroundRotation.y = [0.5, 1, 2, 1, 2][l]
  world.fog = new T.FogExp2(
    [0xa4b9bb, 0xb1cbeb, 0xe4bb91, 0x9cb99e, 0xe7b679][l],
    [0.00094, 0.000092, 0.0023, 0.021, 0.023][l],
  )
  if (l === 1) {
    world.backgroundRotation.x = 0.035
    world.backgroundIntensity = 1.7
  }
  if (l >= 3) world.background = new T.Color(l === 3 ? 0x95b79e : 0xe7b679)
  let sun = add(
    world,
    new T.DirectionalLight(
      l === 4 ? 0xffbb74 : l === 1 ? 0xeaf6ff : 0xffedd6,
      l === 3 ? 1.72 : l === 1 ? 1.93 : 2.34,
    ),
    -24,
    l === 1 ? 35 : 32,
    l === 1 ? 9 : -16,
  )
  world.add(
    new T.HemisphereLight(
      l === 4 ? 0xffeed5 : 0xf2f7ff,
      l === 1 ? 0x7295c9 : 0xb49b82,
      l === 1 ? 1.26 : 1.67,
    ),
  )
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(quality > 1 ? 2048 : 1024)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 100 })
  sun.shadow.normalBias = 0.035
  let p = group(world)
  terrain(p)
  foliage(p)
  camp(p)
  batch(p)
  populate(l)
  weather(world, l)
}
