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
  const vals = Array.from(arr).filter(v => isFinite(v))
  const lo = min ?? Math.min(...vals)
  const hi = max ?? Math.max(...vals)
  const range = hi - lo || 1
  return arr.map(v => Math.max(0, Math.min(1, (v - lo) / range))) as Float32Array
}