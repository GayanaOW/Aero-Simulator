import { useState } from 'react'
import DrawingCanvas from './components/DrawingCanvas'
import SimulationCanvas from './components/SimulationCanvas'
import ControlPanel from './components/ControlPanel'

type Point = { x: number; y: number }
type ColorMode = 'velocity' | 'pressure' | 'vorticity'

export interface SimParams {
  windSpeed: number
  angleOfAttack: number
  density: number
  viscosity: number
}

const DEFAULT_PARAMS: SimParams = {
  windSpeed: 60,
  angleOfAttack: 5,
  density: 1.225,
  viscosity: 0.00183,
}

function App() {
  const [shapePoints, setShapePoints] = useState<Point[]>([])
  const [simParams, setSimParams] = useState<SimParams>(DEFAULT_PARAMS)
  const [isRunning, setIsRunning] = useState(false)
  const [hasRun, setHasRun] = useState(false)
  const [colorMode, setColorMode] = useState<ColorMode>('velocity')
  const [stats, setStats] = useState({ lift: 0, drag: 0 })

  const handleRun = () => {
    setIsRunning(true)
    setHasRun(true)
  }

  const handleStop = () => setIsRunning(false)

  return (
    <div className="min-h-screen bg-[#0f1117] text-slate-200 flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 border-b border-slate-700 flex items-center gap-3">
        <span className="text-2xl">🌬️</span>
        <h1 className="text-xl font-bold tracking-tight">AeroVisualizer</h1>
        <span className="text-slate-500 text-sm ml-2">2D Aerodynamics Simulator</span>
        {isRunning && (
          <span className="ml-auto flex items-center gap-2 text-green-400 text-sm">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Simulating
          </span>
        )}
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Control Panel */}
        <aside className="w-56 border-r border-slate-700 p-4 flex flex-col gap-4 overflow-y-auto">
          <ControlPanel
            params={simParams}
            onParamsChange={(p) => { setSimParams(p); setIsRunning(false) }}
            onRun={handleRun}
            onStop={handleStop}
            isRunning={isRunning}
          />
        </aside>

        {/* Center: Canvas */}
        <main className="flex-1 flex flex-col items-center justify-center gap-3 p-4">
          {/* Color mode tabs */}
          <div className="flex gap-2">
            {(['velocity', 'pressure', 'vorticity'] as ColorMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setColorMode(mode)}
                className={`px-3 py-1 rounded text-xs font-medium capitalize transition-colors ${
                  colorMode === mode
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Show drawing canvas before running, sim canvas after */}
          {!hasRun ? (
            <DrawingCanvas onShapeChange={setShapePoints} />
          ) : (
            <SimulationCanvas
              shapePoints={shapePoints}
              windSpeed={simParams.windSpeed}
              angleOfAttack={simParams.angleOfAttack}
              density={simParams.density}
              viscosity={simParams.viscosity}
              isRunning={isRunning}
              colorMode={colorMode}
              onStatsUpdate={(lift, drag) => setStats({ lift, drag })}
            />
          )}

          {hasRun && (
            <button
              onClick={() => { setHasRun(false); setIsRunning(false) }}
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
            >
              ← Back to shape editor
            </button>
          )}
        </main>

        {/* Right: Results Panel */}
        <aside className="w-56 border-l border-slate-700 p-4 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Results</h2>

          <div className="bg-slate-800 rounded-lg p-3 border border-slate-700">
            <p className="text-xs text-slate-400 mb-1">Lift Force</p>
            <p className="text-2xl font-mono text-blue-400">{stats.lift}</p>
            <p className="text-[10px] text-slate-500">normalized units</p>
          </div>

          <div className="bg-slate-800 rounded-lg p-3 border border-slate-700">
            <p className="text-xs text-slate-400 mb-1">Drag Force</p>
            <p className="text-2xl font-mono text-orange-400">{stats.drag}</p>
            <p className="text-[10px] text-slate-500">normalized units</p>
          </div>

          <div className="bg-slate-800 rounded-lg p-3 border border-slate-700">
            <p className="text-xs text-slate-400 mb-1">Lift / Drag Ratio</p>
            <p className="text-2xl font-mono text-green-400">
              {stats.drag !== 0 ? Math.abs(stats.lift / stats.drag).toFixed(2) : '—'}
            </p>
            <p className="text-[10px] text-slate-500">higher = more efficient</p>
          </div>

          {/* Color scale legend */}
          <div className="mt-auto">
            <p className="text-xs text-slate-400 mb-2 capitalize">{colorMode} scale</p>
            <div className="h-3 rounded w-full" style={{
              background: 'linear-gradient(to right, #00008b, #0000ff, #00ffff, #ffff00, #ff0000)'
            }} />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>Low</span><span>High</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default App