// SI units. Integrate quadratic drag in the moving air mass.
function advance(p, v, dt, wind, k) {
  const f = 1 / (1 + k * Math.hypot(v.x - wind, v.y, v.z) * dt)
  for (const a of ['x', 'y', 'z']) {
    const u = v[a]
    v[a] = u * f + (a === 'x' ? wind * (1 - f) : a === 'y' ? -9.81 * dt : 0)
    p[a] += (u + v[a]) * dt * 0.5
  }
}
function solution(d, s, w, k) {
  const p = { x: 0, y: 0, z: 0 },
    v = { x: 0, y: 0, z: s }
  for (let i = 0; i < 1600 && p.z < d; i++) advance(p, v, Math.min(0.012, (d - p.z) / v.z), w, k)
  return { drop: -p.y, drift: p.x }
}
if (typeof module !== 'undefined') module.exports = { advance, solution }
