// Lattice Boltzmann Method - D2Q9 scheme
// 9 velocity directions on a 2D grid

export const D2Q9 = {
  // Velocity directions [x, y]
  ex: [0, 1, 0, -1, 0, 1, -1, -1, 1],
  ey: [0, 0, 1, 0, -1, 1, 1, -1, -1],
  // Weights for each direction
  w: [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36],
}

export interface LBMGrid {
  width: number
  height: number
  f: Float32Array[]       // distribution functions (9 directions)
  rho: Float32Array       // density
  ux: Float32Array        // x velocity
  uy: Float32Array        // y velocity
  solid: Uint8Array       // obstacle mask
}

// Initialize the LBM grid with uniform flow
export function initGrid(width: number, height: number, u0: number): LBMGrid {
  const size = width * height
  const f: Float32Array[] = Array.from({ length: 9 }, () => new Float32Array(size))
  const rho = new Float32Array(size).fill(1.0)
  const ux = new Float32Array(size).fill(u0)
  const uy = new Float32Array(size)
  const solid = new Uint8Array(size)

  // Set equilibrium initial conditions
  for (let i = 0; i < size; i++) {
    const eq = equilibrium(1.0, u0, 0)
    for (let k = 0; k < 9; k++) f[k][i] = eq[k]
  }

  return { width, height, f, rho, ux, uy, solid }
}

// Compute equilibrium distribution
export function equilibrium(rho: number, ux: number, uy: number): number[] {
  const { ex, ey, w } = D2Q9
  return Array.from({ length: 9 }, (_, k) => {
    const eu = ex[k] * ux + ey[k] * uy
    return w[k] * rho * (1 + 3 * eu + 4.5 * eu * eu - 1.5 * (ux * ux + uy * uy))
  })
}

// Mark solid cells from shape points
export function markSolid(grid: LBMGrid, points: { x: number; y: number }[], canvasW: number, canvasH: number) {
  const scaleX = grid.width / canvasW
  const scaleY = grid.height / canvasH
  grid.solid.fill(0)

  if (points.length < 3) return

  // Rasterize polygon onto grid
  for (let gy = 0; gy < grid.height; gy++) {
    for (let gx = 0; gx < grid.width; gx++) {
      const cx = gx / scaleX
      const cy = gy / scaleY
      if (isInsidePolygon(cx, cy, points)) {
        grid.solid[gy * grid.width + gx] = 1
      }
    }
  }
}

// Ray casting point-in-polygon
function isInsidePolygon(x: number, y: number, points: { x: number; y: number }[]): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i].x, yi = points[i].y
    const xj = points[j].x, yj = points[j].y
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
    if (intersect) inside = !inside
  }
  return inside
}

// One full LBM step: collide + stream
export function lbmStep(grid: LBMGrid, omega: number, u0: number) {
  const { width, height, f, rho, ux, uy, solid } = grid
  const { ex, ey } = D2Q9
  const size = width * height

  // --- Collision ---
  for (let i = 0; i < size; i++) {
    if (solid[i]) continue

    // Compute macroscopic quantities
    let r = 0, vx = 0, vy = 0
    for (let k = 0; k < 9; k++) {
      r += f[k][i]
      vx += ex[k] * f[k][i]
      vy += ey[k] * f[k][i]
    }
   rho[i] = Math.max(0.5, Math.min(1.5, r))
   ux[i] = Math.max(-0.3, Math.min(0.3, vx / r))
   uy[i] = Math.max(-0.3, Math.min(0.3, vy / r))

    // Relax toward equilibrium
    const eq = equilibrium(r, ux[i], uy[i])
    for (let k = 0; k < 9; k++) {
      f[k][i] += omega * (eq[k] - f[k][i])
    }
  }

  // --- Streaming ---
  const fNew: Float32Array[] = Array.from({ length: 9 }, () => new Float32Array(size))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      for (let k = 0; k < 9; k++) {
        const nx = x + ex[k]
        const ny = y + ey[k]
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          fNew[k][ny * width + nx] = f[k][i]
        }
      }
    }
  }

  // --- Bounce-back on solid cells ---
  const opposite = [0, 3, 4, 1, 2, 7, 8, 5, 6]
  for (let i = 0; i < size; i++) {
    if (!solid[i]) continue
    for (let k = 0; k < 9; k++) {
      fNew[opposite[k]][i] = f[k][i]
    }
  }

  for (let k = 0; k < 9; k++) grid.f[k].set(fNew[k])

  // --- Inlet boundary (left): fixed velocity ---
  for (let y = 0; y < height; y++) {
    const i = y * width
    const eq = equilibrium(1.0, u0, 0)
    for (let k = 0; k < 9; k++) grid.f[k][i] = eq[k]
    rho[i] = 1.0; ux[i] = u0; uy[i] = 0
  }

  // --- Outlet boundary (right): copy from neighbor ---
  for (let y = 0; y < height; y++) {
    const i = y * width + (width - 1)
    const j = y * width + (width - 2)
    for (let k = 0; k < 9; k++) grid.f[k][i] = grid.f[k][j]
    rho[i] = rho[j]; ux[i] = ux[j]; uy[i] = uy[j]
  }
}