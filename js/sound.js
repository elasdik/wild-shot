let ac,
  noise,
  master,
  ambient,
  reverb,
  lastRoom = -1
function room() {
  if (!ac || G.loc === lastRoom) return
  lastRoom = G.loc
  reverb?.disconnect()
  reverb = ac.createConvolver()
  let duration = [0.89, 2.65, 1.43, 1.06, 1.41][G.loc],
    n = Math.floor(duration * ac.sampleRate),
    ir = ac.createBuffer(2, n, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    let x = ir.getChannelData(ch),
      v = 0
    for (let j = 0; j < n; j++) {
      v = v * 0.68 + (Math.random() - 0.5) * 0.32
      let t = j / ac.sampleRate
      x[j] = v * Math.exp((-6.4 * t) / duration) * Math.min(1, t * 21)
    }
    for (let t of [0.028, 0.093, 0.181]) x[Math.floor((t * duration + ch * 0.002) * ac.sampleRate)] += 0.72
  }
  reverb.buffer = ir
  let wet = ac.createGain()
  wet.gain.value = [0.29, 0.52, 0.32, 0.22, 0.26][G.loc]
  reverb.connect(wet)
  wet.connect(master)
}
function unlock() {
  if (ac) {
    ac.resume()
    return
  }
  if (!window.AudioContext) return
  ac = new AudioContext()
  master = ac.createGain()
  let compressor = ac.createDynamicsCompressor()
  compressor.threshold.value = -12
  compressor.ratio.value = 5
  master.connect(compressor)
  compressor.connect(ac.destination)
  noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate)
  let data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  ambient = ac.createBiquadFilter()
  let src = ac.createBufferSource()
  src.buffer = noise
  src.loop = true
  src.connect(ambient)
  ambient.connect(master)
  src.start()
  volume()
}
function volume() {
  if (ac) {
    room()
    master.gain.value = opt.volume / 130
    ambient.frequency.value = [94, 240, 120, 165, 80][G.loc]
  }
}
function sound(freq, duration, gain, delay = 0, tone = false, end = freq * 0.31) {
  if (!ac) return
  let t = ac.currentTime + delay,
    s = tone ? ac.createOscillator() : ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain()
  if (!tone) s.buffer = noise
  let a = tone ? s.frequency : f.frequency
  a.setValueAtTime(freq, t)
  a.exponentialRampToValueAtTime(end, t + duration)
  f.frequency.value = tone ? 7900 : freq
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  s.connect(f)
  f.connect(g)
  g.connect(master)
  if (reverb) g.connect(reverb)
  s.start(t, tone ? 0 : Math.random() * 0.6)
  s.stop(t + duration)
}
let nextBird = 0
function ambience() {
  if (time < nextBird || G.loc === 1) return
  nextBird = time + 2 + rnd() * 5
  let f = G.loc === 2 ? 1480 : 2360 + rnd() * 1300
  for (let j = 0; j < 3; j++) sound(f, 0.19, 0.048, j * 0.167, true, f * (j === 2 ? 0.72 : 1.21))
  if (G.loc >= 3 && rnd() > 0.56) sound(192, 0.97, 0.057, 0.3, true, 83)
}
function report(i) {
  if (i >= 10 && i <= 12) {
    sound(245, 0.35, 0.38, 0, true, 114)
    sound(4800, 0.22, 0.33)
    return
  }
  let k = guns[i][4]
  let peak = [9600, 5310, 7840, 6950, 4700, 11100, 8350, 4620, 3860, 6360, 0, 0, 0, 1530][i]
  sound(peak, 0.075 + k * 0.15, 1.35, 0, false, 540)
  sound(116 / max(0.7, k), 0.236, 0.74, 0.003, true, 39)
  sound(790 + k * 160, 0.4 + 0.27 * k, 1.55, 0.008, false, 145)
  sound(2200, 0.087, 0.64, 0.036, false, 380)
  if (i === 8 || i === 6 || i === 7) {
    sound(3800, 0.2, 0.53, 0.38)
    sound(5400, 0.122, 0.38, 0.61)
  }
  if (i === 13) sound(500, 1.17, 1.3, 0.014, false, 1850)
  for (let j = 1; j <= 3; j++) sound(1740, 1, 0.48 / j, [0.071, 0.25, 0.14, 0.057, 0.09][G.loc] * j)
  sound(4999, 0.11, 0.4, 0.09)
}
