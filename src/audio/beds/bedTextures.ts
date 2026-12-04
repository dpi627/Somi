/**
 * Pure, seeded texture synthesis for the nature beds: each function returns a mono Float32Array (peak <= ~0.9)
 * that is rendered once and then looped or triggered. No oscillators run per event, so a busy bed costs almost
 * nothing at play time.
 */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0 || 0x9e3779b9
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function normalise(data: Float32Array, peak: number): Float32Array {
  let max = 1e-9
  for (let i = 0; i < data.length; i += 1) {
    const a = Math.abs(data[i])
    if (a > max) max = a
  }
  const k = peak / max
  for (let i = 0; i < data.length; i += 1) data[i] *= k
  return data
}

/** Fades the first and last few milliseconds so a loop or a one-shot never clicks. */
function softEdges(data: Float32Array, sr: number, ms = 6): void {
  const n = Math.min(Math.floor(data.length / 4), Math.round((ms / 1000) * sr))
  for (let i = 0; i < n; i += 1) {
    const u = i / n
    const g = u * u * (3 - 2 * u)
    data[i] *= g
    data[data.length - 1 - i] *= g
  }
}

/**
 * Rain patter: many tiny drop impulses (a noise burst with a fast decay each), `rate` drops a second, with sizes
 * drawn from a heavy-tailed distribution so most are faint and a few land closer. Loops seamlessly (drops that
 * would cross the end wrap to the start).
 */
export function synthPatter(sr: number, seconds: number, rate: number, seed: number, decayMs = [2.5, 9]): Float32Array {
  const n = Math.max(1, Math.round(seconds * sr))
  const out = new Float32Array(n)
  const r = mulberry32(seed)
  const drops = Math.round(seconds * rate)
  for (let d = 0; d < drops; d += 1) {
    const start = Math.floor(r() * n)
    const size = Math.pow(r(), 3)
    const amp = 0.15 + 0.85 * size
    const tau = ((decayMs[0] + (decayMs[1] - decayMs[0]) * r()) / 1000) * sr
    const len = Math.min(n, Math.ceil(tau * 6))
    let lp = 0
    const a = 0.35 + 0.5 * r()
    for (let i = 0; i < len; i += 1) {
      lp += a * (r() * 2 - 1 - lp)
      out[(start + i) % n] += lp * amp * Math.exp(-i / tau)
    }
  }
  return normalise(out, 0.8)
}

/** A water drop from the eaves: a short upward chirp (the bubble), decaying fast. */
export function synthDrip(sr: number, seed: number): Float32Array {
  const r = mulberry32(seed)
  const dur = 0.11
  const n = Math.round(dur * sr)
  const out = new Float32Array(n)
  const f0 = 620 + r() * 380
  const f1 = f0 * (1.5 + r() * 0.5)
  const tau = (0.022 + r() * 0.018) * sr
  let phase = 0
  for (let i = 0; i < n; i += 1) {
    const t = i / n
    const f = f0 + (f1 - f0) * Math.min(1, t * 3)
    phase += (2 * Math.PI * f) / sr
    out[i] = Math.sin(phase) * Math.exp(-i / tau)
  }
  softEdges(out, sr, 1.5)
  return normalise(out, 0.7)
}

/**
 * A chorus of distant crickets as one loop: each voice chirps 3 short pulses every ~1 s on its own carrier
 * (2.5-3.3 kHz, under the master low-pass), each a little out of step with the others.
 */
export function synthCrickets(sr: number, seconds: number, voices: number, seed: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * sr))
  const out = new Float32Array(n)
  const r = mulberry32(seed)
  for (let v = 0; v < voices; v += 1) {
    const carrier = 2500 + r() * 800
    const period = 0.85 + r() * 0.5
    const pulses = 2 + Math.floor(r() * 3)
    const pulseLen = 0.016 + r() * 0.008
    const gap = 0.034 + r() * 0.012
    const amp = 0.35 + r() * 0.65
    let t = r() * period
    while (t + pulses * gap + pulseLen < seconds) {
      for (let p = 0; p < pulses; p += 1) {
        const s0 = Math.round((t + p * gap) * sr)
        const len = Math.round(pulseLen * sr)
        for (let i = 0; i < len && s0 + i < n; i += 1) {
          const u = i / len
          const env = Math.sin(Math.PI * u) ** 2
          out[s0 + i] += Math.sin((2 * Math.PI * carrier * (s0 + i)) / sr) * env * amp
        }
      }
      t += period * (0.94 + r() * 0.12)
    }
  }
  return normalise(out, 0.6)
}

/**
 * A tree frog's call: 3-6 soft "ko" notes about 0.11 s apart, each a warm harmonic tone with a small pitch drop.
 * Rendered dark (few harmonics), as if heard from across the creek.
 */
export function synthFrogCall(sr: number, seed: number): Float32Array {
  const r = mulberry32(seed)
  const notes = 3 + Math.floor(r() * 4)
  const spacing = 0.1 + r() * 0.03
  const noteLen = 0.05 + r() * 0.015
  const f0 = 520 + r() * 260
  const n = Math.round((notes * spacing + noteLen + 0.02) * sr)
  const out = new Float32Array(n)
  for (let k = 0; k < notes; k += 1) {
    const s0 = Math.round(k * spacing * sr)
    const len = Math.round(noteLen * sr)
    const amp = 1 - k * 0.08
    let phase = 0
    for (let i = 0; i < len && s0 + i < n; i += 1) {
      const u = i / len
      const f = f0 * (1 - 0.06 * u)
      phase += (2 * Math.PI * f) / sr
      const env = Math.min(1, u * 12) * Math.exp(-u * 3.2)
      out[s0 + i] += (Math.sin(phase) + 0.35 * Math.sin(2 * phase) + 0.12 * Math.sin(3 * phase)) * env * amp
    }
  }
  softEdges(out, sr, 2)
  return normalise(out, 0.7)
}
