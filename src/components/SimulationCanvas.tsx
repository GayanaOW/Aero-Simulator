import { useEffect, useRef, useCallback } from 'react'
import { initGrid, markSolid, lbmStep } from '../simulation/lbm'
import type { LBMGrid } from '../simulation/lbm'
import { jetColor, normalize } from '../simulation/colourmap'
import { rotatePoints } from '../simulation/geometry'

const SIM_WIDTH = 200
const SIM_HEIGHT = 120
const CANVAS_WIDTH = 700
const CANVAS_HEIGHT = 400

type Point = { x: number; y: number }

type ColorMode = 'velocity' | 'pressure' | 'vorticity'

interface Props {
  shapePoints: Point[]
  windSpeed: number
  angleOfAttack: number
  density: number
  viscosity: number
  isRunning: boolean
  colorMode: ColorMode
  onStatsUpdate: (lift: number, drag: number) => void
}

export default function SimulationCanvas({
  shapePoints, windSpeed, angleOfAttack,
  viscosity, isRunning, colorMode, onStatsUpdate
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gridRef = useRef<LBMGrid | null>(null)
  const animRef = useRef<number>(0)
  const iterRef = useRef(0)

  // Map wind speed to LBM units (0.05 - 0.15 is stable range)
  const u0 = 0.05 + (windSpeed / 200) * 0.08

  // omega from viscosity: omega = 1 / (3*nu + 0.5)
  const nu = 0.0001 + viscosity * 0.08
  const omega = 1 / (3 * nu + 0.5)

  const initSim = useCallback(() => {
    const grid = initGrid(SIM_WIDTH, SIM_HEIGHT, u0)

    if (shapePoints.length >= 3) {
      // Rotate points by angle of attack around shape center
      const cx = CANVAS_WIDTH / 2
      const cy = CANVAS_HEIGHT / 2
      const rotated = rotatePoints(shapePoints, cx, cy, -angleOfAttack)
      markSolid(grid, rotated, CANVAS_WIDTH, CANVAS_HEIGHT)
    }

    gridRef.current = grid
    iterRef.current = 0
  }, [shapePoints, angleOfAttack, u0])

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current
    const grid = gridRef.current
    if (!canvas || !grid) return

    const ctx = canvas.getContext('2d')!
    const imageData = ctx.createImageData(SIM_WIDTH, SIM_HEIGHT)
    const data = imageData.data

    const cellW = CANVAS_WIDTH / SIM_WIDTH
    const cellH = CANVAS_HEIGHT / SIM_HEIGHT

    // Compute field to visualize
    let field: Float32Array

    if (colorMode === 'velocity') {
      field = grid.ux.map((vx, i) => Math.sqrt(vx * vx + grid.uy[i] * grid.uy[i])) as Float32Array
    } else if (colorMode === 'pressure') {
      field = grid.rho
    } else {
      // Vorticity: duy/dx - dux/dy
      field = new Float32Array(SIM_WIDTH * SIM_HEIGHT)
      for (let y = 1; y < SIM_HEIGHT - 1; y++) {
        for (let x = 1; x < SIM_WIDTH - 1; x++) {
          const i = y * SIM_WIDTH + x
          const duy_dx = (grid.uy[i + 1] - grid.uy[i - 1]) / 2
          const dux_dy = (grid.ux[i + SIM_WIDTH] - grid.ux[i - SIM_WIDTH]) / 2
          field[i] = duy_dx - dux_dy
        }
      }
    }

    const normalized = normalize(field)

    // Draw heatmap pixels
    for (let y = 0; y < SIM_HEIGHT; y++) {
      for (let x = 0; x < SIM_WIDTH; x++) {
        const i = y * SIM_WIDTH + x
        const [r, g, b] = grid.solid[i]
          ? [30, 64, 175]   // solid = blue
          : jetColor(normalized[i])
        data[i * 4 + 0] = r
        data[i * 4 + 1] = g
        data[i * 4 + 2] = b
        data[i * 4 + 3] = 255
      }
    }

    // Scale up from sim resolution to canvas resolution
    const offscreen = document.createElement('canvas')
    offscreen.width = SIM_WIDTH
    offscreen.height = SIM_HEIGHT
    offscreen.getContext('2d')!.putImageData(imageData, 0, 0)

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(offscreen, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Draw streamlines
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.lineWidth = 1.2

    for (let row = 1; row < 16; row++) {
      let px = 5
      let py = (row / 16) * CANVAS_HEIGHT

      ctx.beginPath()
      ctx.moveTo(px, py)

      for (let step = 0; step < 200; step++) {
        const gx = Math.floor(px / cellW)
        const gy = Math.floor(py / cellH)
        if (gx < 0 || gx >= SIM_WIDTH || gy < 0 || gy >= SIM_HEIGHT) break

        const i = gy * SIM_WIDTH + gx
        if (grid.solid[i]) break

        const vx = grid.ux[i] * cellW * 8
        const vy = grid.uy[i] * cellH * 8

        px += vx
        py += vy

        if (px > CANVAS_WIDTH || py < 0 || py > CANVAS_HEIGHT) break
        ctx.lineTo(px, py)
      }
      ctx.stroke()
    }

    // Compute lift & drag estimates from pressure difference
    let lift = 0, drag = 0
    for (let i = 0; i < SIM_WIDTH * SIM_HEIGHT; i++) {
      if (grid.solid[i]) {
        const x = i % SIM_WIDTH
        const y = Math.floor(i / SIM_WIDTH)
        if (x > 0) drag += (grid.rho[i - 1] - 1.0) * 0.1
        if (y > 0) lift += (grid.rho[i - SIM_WIDTH] - 1.0) * 0.1
      }
    }
    onStatsUpdate(parseFloat(lift.toFixed(3)), parseFloat(drag.toFixed(3)))

  }, [colorMode, onStatsUpdate])

  // Run simulation loop
  useEffect(() => {
    if (!isRunning) {
      cancelAnimationFrame(animRef.current)
      return
    }

    const loop = () => {
      if (!gridRef.current) return
      // Run multiple LBM steps per frame for speed
      for (let i = 0; i < 5; i++) {
        lbmStep(gridRef.current, omega, u0)
      }
      iterRef.current += 5
      renderFrame()
      animRef.current = requestAnimationFrame(loop)
    }

    animRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animRef.current)
  }, [isRunning, omega, u0, renderFrame])

  // Re-init when shape or params change
  useEffect(() => {
    cancelAnimationFrame(animRef.current)
    initSim()
    renderFrame()
  }, [initSim, renderFrame])

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="rounded-lg border border-slate-700"
    />
  )
}