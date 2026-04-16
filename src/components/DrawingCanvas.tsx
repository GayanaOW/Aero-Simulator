import { useEffect, useRef, useState } from 'react'

const CANVAS_WIDTH = 700
const CANVAS_HEIGHT = 400

type Point = { x: number; y: number }

const PRESETS: Record<string, Point[]> = {
  airfoil: Array.from({ length: 100 }, (_, i) => {
    const t = (i / 99) * Math.PI
    const x = (Math.cos(t) + 1) / 2
    const thickness = 0.12 * (0.2969 * Math.sqrt(x) - 0.1260 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1015 * x ** 4)
    const side = i < 50 ? 1 : -1
    return {
      x: x * 500 + 100,
      y: CANVAS_HEIGHT / 2 - side * thickness * 500
    }
  }),
  wedge: [
    { x: 150, y: 200 }, { x: 550, y: 160 },
    { x: 550, y: 240 }, { x: 150, y: 200 }
  ],
  flatPlate: [
    { x: 100, y: 195 }, { x: 600, y: 195 },
    { x: 600, y: 205 }, { x: 100, y: 205 }
  ],
  bluntBody: Array.from({ length: 60 }, (_, i) => {
    const angle = (i / 59) * Math.PI * 2
    return {
      x: 350 + Math.cos(angle) * 80,
      y: 200 + Math.sin(angle) * 60
    }
  })
}

interface Props {
  onShapeChange: (points: Point[]) => void
}

export default function DrawingCanvas({ onShapeChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [mode, setMode] = useState<'draw' | 'preset'>('preset')
  const [selectedPreset, setSelectedPreset] = useState<string>('airfoil')
  const [drawnPoints, setDrawnPoints] = useState<Point[]>([])

  const drawShape = (points: Point[]) => {
    const canvas = canvasRef.current
    if (!canvas || points.length < 2) return
    const ctx = canvas.getContext('2d')!

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Background
    ctx.fillStyle = '#0f1117'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Grid
    ctx.strokeStyle = '#1e2433'
    ctx.lineWidth = 1
    for (let x = 0; x < CANVAS_WIDTH; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_HEIGHT); ctx.stroke()
    }
    for (let y = 0; y < CANVAS_HEIGHT; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_WIDTH, y); ctx.stroke()
    }

    // Flow direction arrow
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1.5
    for (let y = 20; y < CANVAS_HEIGHT; y += 40) {
      ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(50, y); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(44, y - 5); ctx.lineTo(50, y); ctx.lineTo(44, y + 5); ctx.stroke()
    }

    // Shape
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    points.forEach(p => ctx.lineTo(p.x, p.y))
    ctx.closePath()
    ctx.fillStyle = '#1e40af'
    ctx.fill()
    ctx.strokeStyle = '#60a5fa'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  useEffect(() => {
    if (mode === 'preset') {
      const pts = PRESETS[selectedPreset]
      drawShape(pts)
      onShapeChange(pts)
    }
  }, [selectedPreset, mode])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (mode !== 'draw') return
    const rect = canvasRef.current!.getBoundingClientRect()
    const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    setDrawnPoints([pt])
    setIsDrawing(true)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || mode !== 'draw') return
    const rect = canvasRef.current!.getBoundingClientRect()
    const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    setDrawnPoints(prev => {
      const updated = [...prev, pt]
      drawShape(updated)
      return updated
    })
  }

  const handleMouseUp = () => {
    if (mode !== 'draw') return
    setIsDrawing(false)
    onShapeChange(drawnPoints)
  }

  const clearCanvas = () => {
    setDrawnPoints([])
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.fillStyle = '#0f1117'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  }

  return (
    <div className="flex flex-col gap-3 items-center">
      {/* Mode + Preset Controls */}
      <div className="flex gap-2 items-center flex-wrap justify-center">
        <button
          onClick={() => setMode('preset')}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${mode === 'preset' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
        >
          Presets
        </button>
        <button
          onClick={() => { setMode('draw'); clearCanvas() }}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${mode === 'draw' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
        >
          ✏️ Draw
        </button>

        {mode === 'preset' && (
          <select
            value={selectedPreset}
            onChange={e => setSelectedPreset(e.target.value)}
            className="bg-slate-700 text-slate-200 text-sm px-3 py-1.5 rounded border border-slate-600"
          >
            <option value="airfoil">NACA Airfoil</option>
            <option value="wedge">Wedge</option>
            <option value="flatPlate">Flat Plate</option>
            <option value="bluntBody">Blunt Body</option>
          </select>
        )}

        {mode === 'draw' && (
          <button
            onClick={clearCanvas}
            className="px-3 py-1.5 rounded text-sm bg-slate-700 text-slate-300 hover:bg-slate-600"
          >
            🗑️ Clear
          </button>
        )}
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        className="rounded-lg border border-slate-700"
        style={{ cursor: mode === 'draw' ? 'crosshair' : 'default' }}
      />
      <p className="text-slate-500 text-xs">
        {mode === 'draw' ? 'Click and drag to draw your shape' : 'Select a preset shape above'}
      </p>
    </div>
  )
}