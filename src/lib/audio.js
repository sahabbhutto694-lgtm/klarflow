// All sound is synthesised in the browser with the Web Audio API.
let ctx, source, gain

export function getCtx() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  ctx ||= new AC()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function noiseBuffer(c, type) {
  const len = c.sampleRate * 8
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0, b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    if (type === 'brown') {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.2
    } else { // pink noise plus sparse "drops"
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.57 * b2 + w * 1.0526913
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11
      if (Math.random() < 0.0004) last = 0.25 + Math.random() * 0.3
      d[i] += w * last
      last *= 0.985
    }
  }
  const fade = c.sampleRate / 10 // crossfade the loop seam
  for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[len - fade + i] * (1 - k) }
  return { buf, loopEnd: (len - fade) / c.sampleRate }
}

export function stopSound() {
  try { source?.stop() } catch { /* already stopped */ }
  source = null
}

export function playSound(type, volume) {
  stopSound()
  if (type === 'silence') return
  const c = getCtx()
  if (!c) return
  const { buf, loopEnd } = noiseBuffer(c, type)
  source = c.createBufferSource()
  source.buffer = buf; source.loop = true; source.loopEnd = loopEnd
  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'; filter.frequency.value = type === 'brown' ? 900 : 6000
  gain = c.createGain(); gain.gain.value = volume
  source.connect(filter).connect(gain).connect(c.destination)
  source.start()
}

export function setVolume(v) { if (gain) gain.gain.value = v }

export function chime() {
  const c = getCtx()
  if (!c) return
  ;[659.25, 880, 1318.5].forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.22
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4)
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.5)
  })
}
