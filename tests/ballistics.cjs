const { test } = require('node:test'),
  assert = require('node:assert/strict')
const { advance, solution } = require('../js/physics.js')
test('vacuum matches analytic free fall', () => {
  for (const [d, v] of [
    [100, 100],
    [1500, 890],
    [45, 64],
  ]) {
    const s = solution(d, v, 9, 0)
    assert.ok(Math.abs(s.drop - 4.905 * (d / v) ** 2) < 1e-7)
    assert.equal(s.drift, 0)
  }
})
test('drag slows the projectile and drift follows crosswind', () => {
  let p = { x: 0, y: 0, z: 0 },
    v = { x: 0, y: 0, z: -800 }
  advance(p, v, 0.01, -5, 0.0004)
  assert.ok(v.z > -800 && v.y < 0 && p.x < 0)
  let a = solution(1000, 800, 5, 0.0004),
    b = solution(1000, 800, -5, 0.0004)
  assert.ok(a.drift > 0 && a.drift === -b.drift)
  assert.ok(a.drop > solution(1000, 800, 0, 0).drop)
})
test('partial draw requires greater holdover', () => {
  assert.ok(solution(35, 32, 0, 0.001).drop > solution(35, 88, 0, 0.001).drop)
})
