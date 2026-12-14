import { useTranslations } from 'next-intl'

const CENTER = { x: 210, y: 470 }

const EARTH_RADIUS = 170

const MOON = { x: 330, y: 60, r: 15 }

const APPLE = { x: 238, y: 254, r: 6.5 }

const ORBIT_RADIUS = Math.hypot(MOON.x - CENTER.x, MOON.y - CENTER.y)

const APPLE_TO_CENTER = towardCenter(APPLE)

const MOON_TO_CENTER = towardCenter(MOON)

const APPLE_FALL = APPLE_TO_CENTER.distance - EARTH_RADIUS - APPLE.r

const STROBE = [1, 2, 3, 4].map(step => {
  const travelled = APPLE_FALL * (step / 4) ** 2

  return { step, x: APPLE.x + APPLE_TO_CENTER.x * travelled, y: APPLE.y + APPLE_TO_CENTER.y * travelled }
})

const FALL_OFFSET = {
  '--fall-x': `${APPLE_TO_CENTER.x * APPLE_FALL}px`,
  '--fall-y': `${APPLE_TO_CENTER.y * APPLE_FALL}px`,
}

const PULL_END = { x: MOON.x + MOON_TO_CENTER.x * 62, y: MOON.y + MOON_TO_CENTER.y * 62 }

const VELOCITY_END = { x: MOON.x + MOON_TO_CENTER.y * 62, y: MOON.y - MOON_TO_CENTER.x * 62 }

const CANOPY = [
  { x: 168, y: 226, r: 22 },
  { x: 187, y: 203, r: 26 },
  { x: 212, y: 217, r: 24 },
  { x: 193, y: 235, r: 20 },
] as const

export function AppleAndMoonPlate() {
  const t = useTranslations('gravity.applePlate')

  return (
    <svg role="img" aria-label={t('label')} viewBox="0 0 420 500" className="w-full" fill="none">
      <defs>
        <pattern id="plate-hatch" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <path d="M0 0v3.4" stroke="var(--ink)" strokeWidth="0.7" />
        </pattern>
        <mask id="earth-night">
          <circle cx={CENTER.x} cy={CENTER.y} r={EARTH_RADIUS} fill="white" />
          <circle cx={CENTER.x - 60} cy={CENTER.y - 60} r={EARTH_RADIUS} fill="black" />
        </mask>
        <mask id="moon-night">
          <circle cx={MOON.x} cy={MOON.y} r={MOON.r} fill="white" />
          <circle cx={MOON.x - 6} cy={MOON.y - 6} r={MOON.r} fill="black" />
        </mask>
        <mask id="canopy-night">
          {CANOPY.map(circle => (
            <circle key={`lit-${circle.x}`} cx={circle.x} cy={circle.y} r={circle.r} fill="white" />
          ))}
          {CANOPY.map(circle => (
            <circle key={`shade-${circle.x}`} cx={circle.x - 12} cy={circle.y - 12} r={circle.r} fill="black" />
          ))}
        </mask>
        <marker id="pull-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 1L10 5L0 9Z" fill="var(--rubric)" />
        </marker>
        <marker id="velocity-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 1L10 5L0 9Z" fill="var(--ink)" />
        </marker>
      </defs>

      <circle
        cx={CENTER.x}
        cy={CENTER.y}
        r={ORBIT_RADIUS}
        pathLength="1"
        className="engraved-stroke"
        stroke="var(--ink)"
        strokeWidth="0.9"
      />

      <circle cx={CENTER.x} cy={CENTER.y} r={EARTH_RADIUS} fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.6" />
      <rect x="0" y="280" width="420" height="220" fill="url(#plate-hatch)" mask="url(#earth-night)" />

      <path
        d={`M${MOON.x} ${MOON.y}L${CENTER.x} ${CENTER.y}M${APPLE.x} ${APPLE.y}L${CENTER.x} ${CENTER.y}`}
        stroke="var(--ink)"
        strokeWidth="0.7"
        strokeDasharray="3 4"
      />
      <path
        d={`M${CENTER.x - 6} ${CENTER.y}h12M${CENTER.x} ${CENTER.y - 6}v12`}
        stroke="var(--ink)"
        strokeWidth="1.2"
      />
      <text
        x={CENTER.x}
        y={CENTER.y + 22}
        textAnchor="middle"
        fontSize="15"
        className="italic"
        fill="var(--ink)"
        stroke="var(--paper)"
        strokeWidth="4"
        paintOrder="stroke"
      >
        {t('centre')}
      </text>

      <path d="M190 302V246M190 262L174 246M190 256L204 240" stroke="var(--ink)" strokeWidth="2" />
      {CANOPY.map(circle => (
        <circle
          key={`outline-${circle.x}`}
          cx={circle.x}
          cy={circle.y}
          r={circle.r}
          fill="var(--plate)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
      ))}
      <rect x="140" y="170" width="100" height="90" fill="url(#plate-hatch)" mask="url(#canopy-night)" />
      <path d="M205 238C218 240 228 244 238 248" stroke="var(--ink)" strokeWidth="1.4" strokeLinecap="round" />

      {STROBE.map(position => (
        <circle
          key={position.step}
          cx={position.x}
          cy={position.y}
          r={APPLE.r}
          stroke="var(--ink)"
          strokeWidth="0.7"
          strokeDasharray="2 2"
        />
      ))}
      <g className="falling-toward" style={FALL_OFFSET}>
        <circle cx={APPLE.x} cy={APPLE.y} r={APPLE.r} fill="var(--rubric)" stroke="var(--ink)" strokeWidth="1.1" />
      </g>
      <text
        x={APPLE.x + 14}
        y={APPLE.y + 4}
        fontSize="15"
        className="italic"
        fill="var(--ink)"
        stroke="var(--plate)"
        strokeWidth="4"
        paintOrder="stroke"
      >
        {t('apple')}
      </text>

      <circle cx={MOON.x} cy={MOON.y} r={MOON.r} fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.3" />
      <circle cx={MOON.x} cy={MOON.y} r={MOON.r} fill="url(#plate-hatch)" mask="url(#moon-night)" />
      <path
        d={`M${MOON.x} ${MOON.y}L${PULL_END.x} ${PULL_END.y}`}
        stroke="var(--rubric)"
        strokeWidth="1.8"
        markerEnd="url(#pull-head)"
      />
      <path
        d={`M${MOON.x} ${MOON.y}L${VELOCITY_END.x} ${VELOCITY_END.y}`}
        stroke="var(--ink)"
        strokeWidth="1.4"
        markerEnd="url(#velocity-head)"
      />
      <text
        x={MOON.x - 22}
        y={MOON.y - 18}
        textAnchor="end"
        fontSize="15"
        className="italic"
        fill="var(--ink)"
        stroke="var(--plate)"
        strokeWidth="4"
        paintOrder="stroke"
      >
        {t('moon')}
      </text>
      <text
        x={PULL_END.x - 10}
        y={PULL_END.y + 4}
        textAnchor="end"
        fontSize="14"
        className="italic"
        fill="var(--rubric)"
      >
        {t('falls')}
      </text>
      <text
        x={VELOCITY_END.x}
        y={VELOCITY_END.y + 22}
        textAnchor="end"
        fontSize="14"
        className="italic"
        fill="var(--ink)"
        stroke="var(--plate)"
        strokeWidth="4"
        paintOrder="stroke"
      >
        {t('moves')}
      </text>
    </svg>
  )
}

function towardCenter(point: { readonly x: number; readonly y: number }) {
  const distance = Math.hypot(CENTER.x - point.x, CENTER.y - point.y)

  return { x: (CENTER.x - point.x) / distance, y: (CENTER.y - point.y) / distance, distance }
}
