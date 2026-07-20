const formatPeriodLabel = (period) => {
  if (!period) {
    return "-"
  }

  const date = new Date(period)
  if (Number.isNaN(date.getTime())) {
    return period
  }

  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    year: "2-digit",
  }).format(date)
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

function AcceptanceTrendChart({
  data = [],
  className = "",
  height = 240,
}) {
  const safeData = Array.isArray(data) ? data : []
  const viewBoxWidth = 420
  const padding = { top: 18, right: 20, bottom: 36, left: 24 }
  const innerWidth = viewBoxWidth - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom
  const maxTotal = Math.max(...safeData.map((item) => Number(item.totalCount || 0)), 1)
  const barSlot = safeData.length > 0 ? innerWidth / safeData.length : innerWidth
  const barWidth = Math.min(36, Math.max(barSlot * 0.42, 18))

  const points = safeData.map((item, index) => {
    const totalCount = Number(item.totalCount || 0)
    const acceptanceRate = clamp(Number(item.acceptanceRate || 0), 0, 100)
    const x = padding.left + barSlot * index + barSlot / 2
    const barHeight = (totalCount / maxTotal) * innerHeight
    const barY = padding.top + innerHeight - barHeight
    const lineY = padding.top + innerHeight - (acceptanceRate / 100) * innerHeight

    return {
      key: `${item.period}-${index}`,
      x,
      barY,
      barHeight,
      lineY,
      totalCount,
      acceptanceRate,
      acceptedCount: Number(item.acceptedCount || 0),
      rejectedCount: Number(item.rejectedCount || 0),
      pendingCount: Number(item.pendingCount || 0),
      label: formatPeriodLabel(item.period),
    }
  })

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.lineY}`)
    .join(" ")

  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${padding.top + innerHeight} L ${points[0].x} ${padding.top + innerHeight} Z`
    : ""

  return (
    <div className={`space-y-4 ${className}`.trim()}>
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
          Total pendaftar
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-4 rounded-full bg-emerald-500" />
          Acceptance rate
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-90 rounded-2xl border border-slate-200 bg-linear-to-b from-white to-slate-50 p-3 shadow-sm dark:border-slate-700 dark:bg-linear-to-b dark:from-slate-900/50 dark:to-slate-900">
          <svg viewBox={`0 0 ${viewBoxWidth} ${height}`} className="h-auto w-full" role="img" aria-label="Grafik tren penerimaan">
            {[0, 25, 50, 75, 100].map((tick) => {
              const y = padding.top + innerHeight - (tick / 100) * innerHeight

              return (
                <g key={tick}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={viewBoxWidth - padding.right}
                    y2={y}
                    stroke="rgba(148, 163, 184, 0.18)"
                    strokeDasharray="4 6"
                  />
                  <text x={4} y={y + 4} fontSize="10" fill="#64748b">
                    {tick}%
                  </text>
                </g>
              )
            })}

            {points.map((point) => (
              <g key={point.key}>
                <rect
                  x={point.x - barWidth / 2}
                  y={point.barY}
                  width={barWidth}
                  height={Math.max(point.barHeight, 6)}
                  rx="10"
                  fill="rgba(14, 165, 233, 0.22)"
                  stroke="rgba(14, 165, 233, 0.45)"
                />
                <text x={point.x} y={point.barY - 6} textAnchor="middle" fontSize="10" fill="#0f172a">
                  {point.totalCount}
                </text>
                <text x={point.x} y={height - 12} textAnchor="middle" fontSize="10" fill="#64748b">
                  {point.label}
                </text>
              </g>
            ))}

            {areaPath ? <path d={areaPath} fill="rgba(16, 185, 129, 0.12)" /> : null}
            {linePath ? (
              <path
                d={linePath}
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}

            {points.map((point) => (
              <g key={`${point.key}-dot`}>
                <circle cx={point.x} cy={point.lineY} r="4.5" fill="#10b981" stroke="white" strokeWidth="2" />
                <text x={point.x} y={point.lineY - 10} textAnchor="middle" fontSize="10" fill="#047857">
                  {point.acceptanceRate}%
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {points.map((point) => (
          <div key={`${point.key}-summary`} className="rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm shadow-sm dark:bg-slate-700 dark:text-white">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-slate-800 dark:text-slate-300">{point.label}</span>
              <span className="text-emerald-600 dark:text-emerald-300">{point.acceptanceRate}%</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-300">
              <span>Total {point.totalCount}</span>
              <span>Diterima {point.acceptedCount}</span>
              <span>Ditolak {point.rejectedCount}</span>
              <span>Pending {point.pendingCount}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AcceptanceTrendChart
