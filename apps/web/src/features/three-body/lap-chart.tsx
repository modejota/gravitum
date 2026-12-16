import type { ReactNode } from 'react'

import { LAP_PLOT } from '#/features/three-body/lap-chart.ts'

type LapChartProps = {
  ariaLabel: string
  cursor: number
  zeroY?: number | undefined
  showZeroLabel?: boolean
  oneLapLabel: string
  children: ReactNode
}

export function LapChart({ ariaLabel, cursor, zeroY, showZeroLabel, oneLapLabel, children }: LapChartProps) {
  return (
    <div className="plate-mark px-3 py-4 sm:px-5">
      <svg role="img" aria-label={ariaLabel} viewBox="0 0 600 230" className="w-full" fill="none">
        <path
          d={`M${LAP_PLOT.left} ${LAP_PLOT.top}V${LAP_PLOT.bottom}H${LAP_PLOT.right}`}
          stroke="var(--ink)"
          strokeWidth="1"
        />
        {zeroY !== undefined && (
          <>
            <path
              d={`M${LAP_PLOT.left} ${zeroY}H${LAP_PLOT.right}`}
              stroke="var(--ink)"
              strokeWidth="0.5"
              strokeDasharray="2 4"
            />
            {showZeroLabel && (
              <text x={LAP_PLOT.left - 8} y={zeroY + 5} textAnchor="end" fontSize="16" fill="var(--ink)">
                0
              </text>
            )}
          </>
        )}
        {children}
        <path
          d={`M${cursor} ${LAP_PLOT.top}V${LAP_PLOT.bottom}`}
          stroke="var(--rubric)"
          strokeWidth="1"
          opacity="0.6"
        />
        <text
          x={LAP_PLOT.right}
          y={LAP_PLOT.bottom + 26}
          textAnchor="end"
          fontSize="16"
          className="italic"
          fill="var(--ink)"
        >
          {oneLapLabel}
        </text>
      </svg>
    </div>
  )
}
