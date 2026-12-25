// Count active texture sources once, including mip chains and shadow targets.
// Render targets and MSAA attachments are reported separately from material maps.
module.exports = async function profile(page) {
  return page.evaluate(() => {
    const textures = new Set(),
      buffers = new Set()
    let texBytes = 0,
      geometry = 0,
      attachments = 0
    function record(t) {
      if (!t?.isTexture || textures.has(t.source)) return
      textures.add(t.source)
      const img = t.image
      if (!img) return
      texBytes +=
        img.width * img.height * (t.type === T.HalfFloatType ? 8 : 4) * (t.generateMipmaps ? 4 / 3 : 1)
    }
    function attr(a) {
      let b = a?.array?.buffer
      if (b && !buffers.has(b)) {
        geometry += b.byteLength
        buffers.add(b)
      }
    }
    for (let s of [world, overlay]) {
      record(s.background)
      record(s.environment)
      s.traverse((o) => {
        if (o.shadow?.map) attachments += o.shadow.map.width * o.shadow.map.height * 8
        if (o.material) Object.values(o.material).forEach(record)
        if (o.geometry) {
          Object.values(o.geometry.attributes).forEach(attr)
          attr(o.geometry.index)
          attr(o.instanceMatrix)
        }
      })
    }
    record(maps[10])
    if (buffer && quality >= 2) attachments += buffer.width * buffer.height * 12 * (buffer.samples + 1)
    let mb = (n) => Math.round(n / 1048576)
    return {
      location: places[G.loc],
      quality: opt.quality,
      triangles: G.triangles,
      calls: G.drawCalls,
      textureMiB: mb(texBytes),
      geometryMiB: mb(geometry),
      attachmentsMiB: mb(attachments),
      fps: G.fps,
    }
  })
}
