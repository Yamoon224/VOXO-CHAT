'use client'

// Graphique SVG (barres, courbes, secteurs) décrit par l'agent. Les données ont été
// validées par le serveur ; ici on ne fait que dessiner, sans HTML injecté.
const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#db2777']
const W = 480
const H = 240
const PAD = { top: 12, right: 12, bottom: 44, left: 48 }

const fmt = value => (Math.abs(value) >= 1000 ? new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(value) : String(Math.round(value * 100) / 100))
const short = (label, max = 10) => (label.length > max ? `${label.slice(0, max - 1)}…` : label)

function Axes({ max, min, ticks = 4 }) {
  const innerH = H - PAD.top - PAD.bottom
  return Array.from({ length: ticks + 1 }, (_, index) => {
    const value = min + ((max - min) * index) / ticks
    const y = PAD.top + innerH - (innerH * index) / ticks
    return <g key={index}>
      <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="currentColor" strokeOpacity="0.12" />
      <text x={PAD.left - 6} y={y + 3} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.6">{fmt(value)}</text>
    </g>
  })
}

function XLabels({ labels, step }) {
  const innerW = W - PAD.left - PAD.right
  return labels.map((label, index) => (index % step === 0
    ? <text key={index} x={PAD.left + (innerW / labels.length) * (index + 0.5)} y={H - PAD.bottom + 14} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.7">{short(label)}</text>
    : null))
}

function Pie({ chart }) {
  const values = chart.series[0].values
  const total = values.reduce((sum, value) => sum + value, 0) || 1
  let angle = -Math.PI / 2
  const r = 80
  const cx = 110
  const cy = 120
  return <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.title}>
    {values.map((value, index) => {
      const slice = (value / total) * Math.PI * 2
      const start = angle
      angle += slice
      if (value <= 0) return null
      const large = slice > Math.PI ? 1 : 0
      const point = a => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`
      const d = values.filter(v => v > 0).length === 1
        ? `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0`
        : `M ${cx} ${cy} L ${point(start)} A ${r} ${r} 0 ${large} 1 ${point(start + slice)} Z`
      return <path key={index} d={d} fill={COLORS[index % COLORS.length]} fillOpacity={1 - Math.floor(index / COLORS.length) * 0.25} stroke="white" />
    })}
    {chart.labels.slice(0, 10).map((label, index) => <g key={index} transform={`translate(230 ${24 + index * 20})`}>
      <rect width="10" height="10" rx="2" fill={COLORS[index % COLORS.length]} fillOpacity={1 - Math.floor(index / COLORS.length) * 0.25} />
      <text x="16" y="9" fontSize="11" fill="currentColor">{short(label, 22)} · {Math.round((values[index] / total) * 100)}%</text>
    </g>)}
  </svg>
}

function Cartesian({ chart }) {
  const all = chart.series.flatMap(s => s.values)
  const max = Math.max(0, ...all)
  const min = Math.min(0, ...all)
  const span = max - min || 1
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const n = chart.labels.length
  const y = value => PAD.top + innerH - ((value - min) / span) * innerH
  const step = Math.ceil(n / 8)
  return <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.title}>
    <Axes max={max} min={min} />
    <XLabels labels={chart.labels} step={step} />
    {chart.type === 'bar'
      ? chart.series.map((serie, si) => serie.values.map((value, index) => {
        const group = innerW / n
        const barW = Math.max(2, (group * 0.7) / chart.series.length)
        const x = PAD.left + group * index + group * 0.15 + barW * si
        return <rect key={`${si}-${index}`} x={x} y={Math.min(y(value), y(0))} width={barW} height={Math.abs(y(value) - y(0))} rx="2" fill={COLORS[si]}><title>{`${chart.labels[index]} · ${serie.name}: ${fmt(value)}${chart.unit ? ` ${chart.unit}` : ''}`}</title></rect>
      }))
      : chart.series.map((serie, si) => {
        const point = (value, index) => `${PAD.left + (innerW / n) * (index + 0.5)},${y(value)}`
        return <g key={si}>
          <polyline fill="none" stroke={COLORS[si]} strokeWidth="2" points={serie.values.map(point).join(' ')} />
          {serie.values.map((value, index) => <circle key={index} cx={PAD.left + (innerW / n) * (index + 0.5)} cy={y(value)} r="3" fill={COLORS[si]}><title>{`${chart.labels[index]} · ${serie.name}: ${fmt(value)}${chart.unit ? ` ${chart.unit}` : ''}`}</title></circle>)}
        </g>
      })}
  </svg>
}

export function ChartView({ chart }) {
  return <figure className="mt-2 rounded-lg border bg-background p-3 text-foreground">
    {chart.title && <figcaption className="mb-1 text-sm font-medium">{chart.title}{chart.unit ? ` (${chart.unit})` : ''}</figcaption>}
    {chart.type === 'pie' ? <Pie chart={chart} /> : <Cartesian chart={chart} />}
    {chart.type !== 'pie' && chart.series.length > 1 && <div className="mt-1 flex flex-wrap gap-3 text-xs">
      {chart.series.map((serie, index) => <span key={index} className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[index] }} />{serie.name}</span>)}
    </div>}
  </figure>
}
