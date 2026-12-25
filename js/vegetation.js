const atlasCache = {}
function stand(p, key, x, y, z, h, index, tint, tree) {
  let map = (atlasCache[key] ??= new T.TextureLoader().load(texturePath(key)))
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  let material = (materials[key + tint] ??= new T.MeshLambertMaterial({
    map,
    alphaTest: 0.32,
    alphaToCoverage: quality > 1,
    color: tint,
    side: T.DoubleSide,
    emissive: key === 'wild_rooibos_bush' ? 0x9a693b : tree ? 0x0b1206 : 0x29361a,
  }))
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 vec3 transformed=position;
 #ifdef USE_INSTANCING
 transformed.x+=.012*max(.0,position.y+.42)*sin(clock*1.3+instanceMatrix[3].x*.51+position.y*2.);
 #endif
 `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
 vec3 leafNormal=pow(texture2D(map,vMapUv-vec2(0.,.5)).rgb,vec3(.4545))*2.-1.;
 float side=dot(leafNormal,normalize(vec3(-.77,.47,.38)));
 float light=smoothstep(-.72,.84,side-.84*(fract(vMapUv.x*4.)-.5));
 diffuseColor.rgb=(diffuseColor.rgb+vec3(.022,.04,.012))*mix(vec3(.61,.83,.94),vec3(4.72,4.83,2.85),light);`,
    )
  }
  let k = key + (index % 4),
    g = geos[k]
  if (!g) {
    g = geos[k] = new T.PlaneGeometry()
    let uv = g.attributes.uv
    for (let i = 0; i < 4; i++)
      uv.setXY(i, (uv.getX(i) * 0.996 + 0.002 + (index % 4)) * 0.25, 0.501 + uv.getY(i) * 0.498)
  }
  let card = mesh(p, g, material, x, y + h * 0.445, z, h, h, 1)
  card.rotation.y = (rnd() - 0.5) * 1.22
  card.castShadow = tree
}
function foliage(p) {
  let l = G.loc,
    rock = l === 1 || l === 2 ? 'namaqualand_boulder_02' : 'rock_moss_set_01',
    low = quality < 2
  for (let j = 0; j < (low ? 12 : 58); j++) {
    let x = (rnd() - 0.5) * 76,
      z = 2 - rnd() * 63
    if (abs(x) < (l ? 3 - z * 0.25 : 11 - z * 0.09)) continue
    prop(p, rock, x, height(x, z) - 0.072, z, 0.16 + rnd() ** 3 * (l === 1 ? 3 : 1.32), rnd() * 6)
  }
  if (l === 1) return
  let key = ['fir_sapling_medium', '', null, 'island_tree_01', 'tree_small_02'][l],
    fall = l === 4,
    jungle = l === 3
  let near = 0
  if (l === 2) {
    for (let i = 0; i < (low ? 7 : 25); i++) {
      let z = 3 - rnd() * 63,
        x = (rnd() - 0.5) * 83
      if (abs(x) > 5 - z * 0.22) prop(p, 19, x, height(x, z) - 0.09, z, 1 + rnd() * 3.2, i)
    }
  } else {
    for (let i = 0; i < (l ? 690 : 400); i++) {
      let z = 8 - rnd() * (l ? 100 : 178),
        x = (rnd() - 0.5) * (l ? 147 : 182)
      if (!l && z < 0 && abs(x) < -z * 0.16 + 10) continue
      if (abs(x) < (!l ? 18 - z * 0.116 : 3.47 - z * 0.36) && z > -(l ? 38 : 390)) continue
      let H = (l ? 6 : 9) + rnd() * 12,
        y = height(x, z)
      let tint = fall
        ? [0xf67619, 0xff9820, 0xfb480b, 0xffab2e][i % 4]
        : jungle
          ? 0xa6c583
          : [0x92bd8f, 0xc9d494, 0x689781, 0xa6b57f][i % 4]
      if (Math.hypot(x, z) < 23 && near < (low ? 2 : 9)) {
        near++
        let tree = prop(p, key, x, y - 0.28, z, H, i)
        if (fall)
          tree.traverse((o) => {
            if (o.material && o.material.alphaTest) {
              o.material = materials.fallMat ??= o.material.clone()
              o.material.color.set(0xff9a29)
            }
          })
      }
      stand(p, key, x, y - 0.18, z, H * 1.08, i, tint, true)
      if (l && z < -36) stand(p, key, x, y - 0.8, z, H * 0.69, i + 1, tint, true)
    }
  }
  if (!l)
    for (let j = 0; j < 48; j++)
      stand(p, key, (rnd() - 0.5) * 115, 15, -360 + rnd() * 9, 13 + 18 * rnd(), j, 0x729662, true)
  let species = l === 2 ? 'wild_rooibos_bush' : jungle ? 'fern_02' : 'grass_medium_01'
  let count = 0
  for (let i = 0; i < (low ? 2850 : 7100); i++) {
    let z = 3 - rnd() * 48,
      x = (rnd() - 0.5) * 66
    if ((abs(x) < 2 && z > -4) || (!l && abs(x) < 9 && rnd() < 0.78)) continue
    let y = height(x, z),
      r = (l === 2 ? 0.55 : jungle ? 0.82 : 0.32) + rnd() ** 2 * (l === 2 ? 1.03 : jungle ? 2.14 : 0.83)
    if (abs(x) < 3 - z * 0.22) r *= 0.19
    if (l === 2 && rnd() < 0.983) continue
    if (Math.hypot(x, z) < 14 && count < (low ? 27 : 126)) {
      count++
      let shrub = prop(p, species, x, y - 0.044, z, r * (jungle ? 0.53 : 0.78), i)
      if (l === 2)
        shrub.traverse((o) => {
          if (o.material) o.material.emissive.set(0x754224)
        })
    } else stand(p, species, x, y - 0.04, z, r, i, l === 2 ? 0xffdfac : fall ? 0xff9e41 : 0xc0e38c, false)
  }
  if (l >= 2)
    for (let i = 0; i < (low ? 10 : 48); i++) {
      let x = (rnd() - 0.5) * 35,
        z = -rnd() * 32
      if (abs(x) < 3) continue
      prop(
        p,
        jungle ? 'shrub_03' : 'dry_branches_medium_01',
        x,
        height(x, z) - 0.036,
        z,
        jungle ? 0.36 + rnd() : 0.12 + rnd() * 0.14,
        i,
      )
    }
  if (jungle) {
    for (let i = 0; i < 74; i++) {
      let z = -13 - rnd() * 29,
        x = (rnd() - 0.5) * 59
      if (abs(x) > 4 - z * 0.32)
        stand(p, 'island_tree_01', x, height(x, z), z, 5 + 6 * rnd(), i, 0x90bb66, true)
    }
    for (let s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        let z = -2.45 - i * 0.44,
          x = s * (2.77 + rnd() * 0.9)
        prop(p, 'fern_02', x, height(x, z) - 0.05, z, 0.84 + 0.66 * rnd(), i)
      }
    for (let i = 0; i < (low ? 22 : 75); i++) {
      let x = (rnd() - 0.5) * 54,
        z = -rnd() * 44
      if (abs(x) < 4 - z * 0.23) continue
      let curve = new T.CatmullRomCurve3([
        V(x, 11, z),
        V(x + 0.72, 6, z + 0.63),
        V(x, 3.7, z),
        V(x - 0.49, rnd() * 3, z - 0.5),
      ])
      mesh(p, new T.TubeGeometry(curve, 11, 0.036, 4, false), 0x314621, 0, 0, 0)
    }
    let surface = new T.MeshStandardMaterial({
      color: 0x286160,
      roughness: 0.16,
      metalness: 0.57,
      transparent: true,
      opacity: 0.78,
      normalMap: detailMaps.surface,
      normalScale: new T.Vector2(0.081, 0.117),
    })
    surface.onBeforeCompile = (s) => {
      s.uniforms.clock = clock
      s.vertexShader =
        'varying vec3 waterPos;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n waterPos=position+vec3(-4.,-.55,-30.);',
        )
      s.fragmentShader =
        'varying vec3 waterPos;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float shore=abs(waterPos.x+4.+1.3*sin(waterPos.z*.34));
        float ripples=sin(shore*7.+sin(waterPos.z*5.+clock*1.21)+waterPos.z*32.+clock*2.3+4.*sin(waterPos.x*5.7+waterPos.z*3.41+clock*.73));
        outgoingLight=mix(outgoingLight,vec3(.071,.096,.046),.66*smoothstep(.84,1.81,shore));
        outgoingLight+=vec3(.071)*pow(max(0.,ripples),18.)*smoothstep(.12,.96,abs(sin(waterPos.x*17.-waterPos.z*3.1)));
        #include <opaque_fragment>`,
        )
      s.fragmentShader =
        'uniform float clock;\n' +
        s.fragmentShader.replace(
          'texture2D( normalMap, vNormalMapUv )',
          'texture2D( normalMap, vNormalMapUv*vec2(4.,19.)+vec2(.014,.069)*clock )',
        )
    }
    let g = new T.PlaneGeometry(9, 72, 24, 164).rotateX(-pi / 2)
    let stream = mesh(p, g, surface, -4, -0.55, -30)
    stream.castShadow = false
  }
}
