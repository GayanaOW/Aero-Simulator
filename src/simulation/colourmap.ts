export function jetColor(t: number): [number, number, number] {
  t = Math.max(0, Math.min(1, t))

  let r = 0, g = 0, b = 0

  if (t < 0.25) {
    b = 1
    g = t / 0.25
  } else if (t < 0.5) {
    b = 1 - (t - 0.25) / 0.25
    g = 1
  } else if (t < 0.75) {
    g = 1
    r = (t - 0.5) / 0.25
  } else {
    g = 1 - (t - 0.75) / 0.25
    r = 1
  }

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)]
}

export function normalize(arr: Float32Array, min?: number, max?: number): Float32Array {
  const vals = Array.from(arr).filter(v => isFinite(v) && v !== 0)
  if (vals.length === 0) return new Float32Array(arr.length).fill(0.5)

  const sorted = vals.slice().sort((a, b) => a - b)
  const lo = min ?? sorted[Math.floor(sorted.length * 0.02)]
  const hi = max ?? sorted[Math.floor(sorted.length * 0.98)]
  const range = hi - lo || 1

  return arr.map(v => Math.max(0, Math.min(1, (v - lo) / range))) as Float32Array
}