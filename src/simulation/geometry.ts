export type Point = { x: number; y: number }

// Rotate a set of points around a center by angle (degrees)
export function rotatePoints(points: Point[], cx: number, cy: number, angleDeg: number): Point[] {
  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return points.map(({ x, y }) => ({
    x: cx + (x - cx) * cos - (y - cy) * sin,
    y: cy + (x - cx) * sin + (y - cy) * cos,
  }))
}

// Get bounding box of a shape
export function getBounds(points: Point[]) {
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  return {
    minX: Math.min(...xs), maxX: Math.max(...xs),
    minY: Math.min(...ys), maxY: Math.max(...ys),
  }
}