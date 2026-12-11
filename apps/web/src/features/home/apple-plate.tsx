const BRANCH = { x: 286, y: 214 }

const APPLE_RADIUS = 9

const GROUND = 430

const FALL = GROUND - APPLE_RADIUS - (BRANCH.y + APPLE_RADIUS + 6)

const START = BRANCH.y + APPLE_RADIUS + 6

const STROBE = [0, 1, 2, 3, 4, 5].map(step => ({ step, y: START + FALL * (step / 5) ** 2 }))

const CANOPY = [
  { x: 96, y: 168, r: 46 },
  { x: 138, y: 120, r: 54 },
  { x: 196, y: 112, r: 50 },
  { x: 238, y: 158, r: 48 },
  { x: 182, y: 190, r: 52 },
  { x: 120, y: 206, r: 40 },
] as const

const FALL_DISTANCE = { '--fall': `${FALL}px` }

export function ApplePlate() {
  return (
    <svg
      role="img"
      aria-label="Grabado: una manzana cae de la rama de un árbol. Sus posiciones a intervalos iguales de tiempo están cada vez más separadas, porque cae cada vez más deprisa."
      viewBox="0 0 420 470"
      className="w-full"
      fill="none"
    >
      <defs>
        <pattern id="apple-hatch" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <path d="M0 0v3.4" stroke="var(--ink)" strokeWidth="0.75" />
        </pattern>
        <pattern id="apple-ground" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-50)">
          <path d="M0 0v6" stroke="var(--ink)" strokeWidth="0.7" />
        </pattern>
        <mask id="canopy-shade">
          {CANOPY.map(circle => (
            <circle key={`lit-${circle.x}-${circle.y}`} cx={circle.x} cy={circle.y} r={circle.r} fill="white" />
          ))}
          {CANOPY.map(circle => (
            <circle
              key={`shade-${circle.x}-${circle.y}`}
              cx={circle.x - 26}
              cy={circle.y - 28}
              r={circle.r * 0.9}
              fill="black"
            />
          ))}
        </mask>
        <mask id="trunk-shade">
          <rect x="124" y="200" width="44" height="232" fill="white" />
        </mask>
      </defs>

      <path d="M30 430H392" stroke="var(--ink)" strokeWidth="1.4" />
      <rect x="30" y="431" width="362" height="16" fill="url(#apple-ground)" />

      <path
        d="M104 430C116 378 118 300 112 226M148 430C138 380 136 300 144 226"
        stroke="var(--ink)"
        strokeWidth="1.4"
      />
      <path
        d="M104 430C116 378 118 300 112 226H144C136 300 138 380 148 430Z"
        fill="url(#apple-hatch)"
        mask="url(#trunk-shade)"
      />
      <path d="M226 196C252 200 268 204 288 212" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" />

      {CANOPY.map(circle => (
        <circle
          key={`outline-${circle.x}-${circle.y}`}
          cx={circle.x}
          cy={circle.y}
          r={circle.r}
          stroke="var(--ink)"
          strokeWidth="2.8"
        />
      ))}
      {CANOPY.map(circle => (
        <circle
          key={`fill-${circle.x}-${circle.y}`}
          cx={circle.x}
          cy={circle.y}
          r={circle.r - 1.2}
          fill="var(--plate)"
        />
      ))}
      <g mask="url(#canopy-shade)">
        <rect x="40" y="50" width="270" height="210" fill="url(#apple-hatch)" />
      </g>

      <path
        d="M128 236C130 214 146 196 168 186M126 240C120 222 108 210 92 204M132 230C140 208 150 168 146 140"
        stroke="var(--ink)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      <path d={`M${BRANCH.x} ${BRANCH.y}v6`} stroke="var(--ink)" strokeWidth="1.2" />

      {STROBE.slice(1).map(position => (
        <circle
          key={position.step}
          cx={BRANCH.x}
          cy={position.y}
          r={APPLE_RADIUS}
          stroke="var(--ink)"
          strokeWidth="0.8"
          strokeDasharray="2 2"
        />
      ))}

      <g className="falling-apple" style={FALL_DISTANCE}>
        <circle
          cx={BRANCH.x}
          cy={START}
          r={APPLE_RADIUS}
          fill="var(--rubric)"
          fillOpacity="0.85"
          stroke="var(--ink)"
          strokeWidth="1.2"
        />
      </g>

      <path d={`M332 ${START}V${STROBE.at(-1)?.y ?? GROUND}`} stroke="var(--ink)" strokeWidth="0.9" />
      {STROBE.slice(1).map(position => (
        <g key={position.step}>
          <path d={`M327 ${position.y}H337`} stroke="var(--ink)" strokeWidth="0.9" />
          <text x="344" y={position.y + 4} fontSize="12" fill="var(--ink)" className="font-sans italic">
            {position.step ** 2}
          </text>
        </g>
      ))}

      <text x={BRANCH.x - 30} y={START + 5} fontSize="16" fill="var(--ink)" className="font-heading">
        A
      </text>
      <text x={BRANCH.x - 30} y={GROUND - 4} fontSize="16" fill="var(--ink)" className="font-heading">
        B
      </text>
    </svg>
  )
}
