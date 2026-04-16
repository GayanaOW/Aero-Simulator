interface SimParams {
  windSpeed: number
  angleOfAttack: number
  density: number
  viscosity: number
}

interface Props {
  params: SimParams
  onParamsChange: (params: SimParams) => void
  onRun: () => void
  onStop: () => void
  isRunning: boolean
}

export default function ControlPanel({ params, onParamsChange, onRun, onStop, isRunning }: Props) {
  const update = (key: keyof SimParams, value: number) => {
    onParamsChange({ ...params, [key]: value })
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">
          Flow Parameters
        </h2>
        <div className="flex flex-col gap-4">

          {/* Wind Speed */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Wind Speed</span>
              <span className="text-blue-400 font-mono">{params.windSpeed} m/s</span>
            </div>
            <input
              type="range" min={10} max={200} step={5}
              value={params.windSpeed}
              onChange={e => update('windSpeed', Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>10</span><span>200</span>
            </div>
          </div>

          {/* Angle of Attack */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Angle of Attack</span>
              <span className="text-blue-400 font-mono">{params.angleOfAttack}°</span>
            </div>
            <input
              type="range" min={-20} max={20} step={1}
              value={params.angleOfAttack}
              onChange={e => update('angleOfAttack', Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>-20°</span><span>20°</span>
            </div>
          </div>

          {/* Air Density */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Air Density</span>
              <span className="text-blue-400 font-mono">{params.density} kg/m³</span>
            </div>
            <input
              type="range" min={0.1} max={2.0} step={0.1}
              value={params.density}
              onChange={e => update('density', Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>0.1</span><span>2.0</span>
            </div>
          </div>

          {/* Viscosity */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Viscosity</span>
              <span className="text-blue-400 font-mono">{params.viscosity.toFixed(4)}</span>
            </div>
            <input
              type="range" min={0.0001} max={0.01} step={0.0001}
              value={params.viscosity}
              onChange={e => update('viscosity', Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-slate-600">
              <span>Low</span><span>High</span>
            </div>
          </div>

        </div>
      </div>

      {/* Reynolds Number Display */}
      <div className="bg-slate-800 rounded-lg p-3 border border-slate-700">
        <p className="text-xs text-slate-400 mb-1">Reynolds Number</p>
        <p className="text-lg font-mono text-green-400">
          {((params.density * params.windSpeed * 1) / params.viscosity).toExponential(2)}
        </p>
        <p className="text-[10px] text-slate-500 mt-1">Re = ρVL/μ</p>
      </div>

      {/* Presets */}
      <div>
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2">
          Quick Presets
        </h2>
        <div className="flex flex-col gap-2">
          {[
            { label: '🚗 Car at highway', windSpeed: 120, angleOfAttack: 0, density: 1.225, viscosity: 0.00183 },
            { label: '✈️ Aircraft cruise', windSpeed: 250, angleOfAttack: 3, density: 0.4, viscosity: 0.00163 },
            { label: '🚀 Rocket ascent', windSpeed: 150, angleOfAttack: 0, density: 0.9, viscosity: 0.00170 },
          ].map(preset => (
            <button
              key={preset.label}
              onClick={() => onParamsChange(preset)}
              className="text-left text-xs px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Run Button */}
      <button
        onClick={isRunning ? onStop : onRun}
        className={`mt-auto w-full py-3 rounded-lg font-semibold text-sm transition-all ${
          isRunning
            ? 'bg-red-700 hover:bg-red-600 text-white'
            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/40'
        }`}
      >
        {isRunning ? '⏹ Stop' : '▶ Run Simulation'}
      </button>
    </div>
  )
}