import { useTranslations } from 'next-intl'

const GROUND = 430

const APPLE = { x: 292, radius: 8.5 }

const STEM = { x: APPLE.x, y: 222 }

const START = STEM.y + APPLE.radius + 5

const HEAD_TOP = 334

const LANDING = HEAD_TOP - APPLE.radius

const FALL = LANDING - START

const STROBE = [0, 1, 2, 3, 4, 5].map(step => ({ step, y: START + FALL * (step / 5) ** 2 }))

const CROWN = { x: 160, y: 150, rx: 124, ry: 94 }

const LOBES = Array.from({ length: 22 }, (_, index) => {
  const angle = (index / 22) * Math.PI * 2
  const swell = Math.sin(index * 2.4) * 5 + Math.cos(index * 1.3) * 3

  return {
    x: Math.round(CROWN.x + Math.cos(angle) * (CROWN.rx - 16 + swell)),
    y: Math.round(CROWN.y + Math.sin(angle) * (CROWN.ry - 14 + swell * 0.6)),
    r: 22 + Math.round(Math.abs(Math.sin(index * 1.7)) * 9),
  }
})

const LEAF_TUFTS = [
  [92, 104],
  [130, 82],
  [178, 78],
  [222, 96],
  [252, 132],
  [74, 150],
  [116, 132],
  [162, 118],
  [206, 140],
  [246, 176],
  [96, 194],
  [140, 176],
  [186, 172],
  [222, 206],
  [64, 196],
  [170, 214],
  [118, 222],
  [262, 210],
] as const

const FALL_DISTANCE = { '--fall': `${FALL}px` }

const LINE = { stroke: 'var(--ink)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function ApplePlate() {
  const t = useTranslations('home.applePlate')

  return (
    <svg role="img" aria-label={t('label')} viewBox="0 0 420 470" className="w-full" fill="none">
      <defs>
        <pattern id="apple-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <path d="M0 0v3.2" stroke="var(--ink)" strokeWidth="0.7" />
        </pattern>
        <pattern id="apple-dense" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <path d="M0 0v2.2" stroke="var(--ink)" strokeWidth="0.75" />
        </pattern>
        <pattern id="apple-ground" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-50)">
          <path d="M0 0v6" stroke="var(--ink)" strokeWidth="0.7" />
        </pattern>
        <mask id="crown-shade">
          {LOBES.map(lobe => (
            <circle key={`lit-${lobe.x}-${lobe.y}`} cx={lobe.x} cy={lobe.y} r={lobe.r} fill="white" />
          ))}
          <ellipse cx={CROWN.x} cy={CROWN.y} rx={CROWN.rx - 20} ry={CROWN.ry - 18} fill="white" />
          <ellipse cx={CROWN.x - 34} cy={CROWN.y - 40} rx={CROWN.rx - 4} ry={CROWN.ry - 6} fill="black" />
        </mask>
        <mask id="trunk-shade">
          <rect x="138" y="200" width="60" height="232" fill="white" />
        </mask>
      </defs>

      <path d={`M24 ${GROUND}H396`} stroke="var(--ink)" strokeWidth="1.4" />
      <rect x="24" y={GROUND + 1} width="372" height="16" fill="url(#apple-ground)" />
      <path
        d="M44 430l3-7 2 7M58 430l2-6 3 6M332 430l2-7 3 7M378 430l3-6 2 6M196 430l2-6 2 6"
        strokeWidth="0.9"
        {...LINE}
      />

      <path
        d="M112 430C126 424 136 410 138 384C141 340 136 300 128 262C124 246 112 232 98 222M190 430C176 424 168 410 166 384C163 344 166 306 176 276C184 256 204 240 228 230"
        strokeWidth="1.5"
        {...LINE}
      />
      <path
        d="M112 430C126 424 136 410 138 384C141 340 136 300 128 262L176 276C166 306 163 344 166 384C168 410 176 424 190 430Z"
        fill="url(#apple-hatch)"
        mask="url(#trunk-shade)"
      />
      <path d="M150 402C152 372 150 340 146 312M158 420C160 396 158 366 156 344" strokeWidth="0.8" {...LINE} />
      <path
        d={`M246 214C262 212 276 214 ${STEM.x} ${STEM.y - 2}M${STEM.x} ${STEM.y - 2}v4`}
        strokeWidth="1.5"
        {...LINE}
      />
      <path
        d={`M${STEM.x - 2} ${STEM.y - 2}c4-7 10-8 14-5c-4 5-9 6-14 5Z`}
        fill="var(--plate)"
        strokeWidth="1"
        {...LINE}
      />

      {LOBES.map(lobe => (
        <circle
          key={`edge-${lobe.x}-${lobe.y}`}
          cx={lobe.x}
          cy={lobe.y}
          r={lobe.r}
          stroke="var(--ink)"
          strokeWidth="2.2"
        />
      ))}
      {LOBES.map(lobe => (
        <circle key={`fill-${lobe.x}-${lobe.y}`} cx={lobe.x} cy={lobe.y} r={lobe.r - 1.1} fill="var(--plate)" />
      ))}
      <ellipse cx={CROWN.x} cy={CROWN.y} rx={CROWN.rx - 20} ry={CROWN.ry - 18} fill="var(--plate)" />
      <g mask="url(#crown-shade)">
        <rect x="20" y="40" width="300" height="230" fill="url(#apple-hatch)" />
      </g>
      {LEAF_TUFTS.map(([x, y]) => (
        <path key={`tuft-${x}-${y}`} d={`M${x} ${y}a13 13 0 0 1 22 -4a10 10 0 0 1 12 6`} strokeWidth="1.1" {...LINE} />
      ))}

      <g strokeWidth="1.3" {...LINE}>
        <path
          d="M286 372C279 386 277 400 281 414L286 430H326C322 424 320 418 318 410C316 394 310 380 300 372Z"
          fill="var(--plate)"
        />
        <path
          d="M286 372C279 386 277 400 281 414L286 430H326C322 424 320 418 318 410C316 394 310 380 300 372Z"
          fill="url(#apple-hatch)"
          stroke="none"
        />
        <path d="M250 386C246 398 242 410 240 422L252 422C254 412 258 402 262 392Z" fill="var(--plate)" />
        <path d="M245 404C249 405 254 404 257 402M243 413C247 414 251 413 254 411" strokeWidth="0.6" />
        <path d="M298 408L260 380C252 375 245 383 250 391L300 430H310C312 420 306 412 298 408Z" fill="var(--plate)" />
        <path d="M268 392L290 410" strokeWidth="0.6" />
        <path d="M236 430C233 424 240 420 252 422L257 430Z" fill="var(--ink)" />
        <path d="M292 378C290 392 284 404 272 409L264 399C272 396 279 388 283 377Z" fill="var(--plate)" />
        <path
          d="M292 378C290 392 284 404 272 409L264 399C272 396 279 388 283 377Z"
          fill="url(#apple-hatch)"
          stroke="none"
        />
        <path
          d="M264 399C262 395 266 391 270 393C268 396 268 400 272 409C268 409 265 404 264 399Z"
          fill="var(--plate)"
          strokeWidth="0.9"
        />
        <path d="M265 394C260 390 254 389 252 393C254 397 260 398 264 398" fill="var(--plate)" strokeWidth="1.1" />
        <path d="M278 366C276 372 278 380 284 384C288 378 290 372 288 366Z" fill="var(--plate)" strokeWidth="1" />
        <path d="M280 370c2 3 5 4 7 3M280 376c2 3 5 4 6 3" strokeWidth="0.7" />
        <path
          d="M285 338C277 338 272 344 272 350L267 356L271 358L270 361L273 363C274 366 277 367 281 366L285 364"
          fill="var(--plate)"
        />
        <path d="M273 352h3" strokeWidth="1" />
        <path
          d="M276 342C278 334 290 330 298 336C306 340 308 350 306 360C310 366 308 374 304 380C306 386 300 392 294 388C290 392 284 388 286 382C282 378 284 370 288 366C284 360 284 350 280 346C278 344 276 344 276 342Z"
          fill="var(--plate)"
        />
        <path
          d="M276 342C278 334 290 330 298 336C306 340 308 350 306 360C310 366 308 374 304 380C306 386 300 392 294 388C290 392 284 388 286 382C282 378 284 370 288 366C284 360 284 350 280 346C278 344 276 344 276 342Z"
          fill="url(#apple-hatch)"
          stroke="none"
        />
        <path
          d="M290 344c4 2 6 6 5 10M296 352c3 3 4 7 2 10M292 362c3 3 4 7 2 10M300 368c2 3 2 7 0 9"
          strokeWidth="0.9"
        />
      </g>

      {STROBE.slice(1).map(position => (
        <circle
          key={position.step}
          cx={APPLE.x}
          cy={position.y}
          r={APPLE.radius}
          stroke="var(--ink)"
          strokeWidth="0.8"
          strokeDasharray="2 2"
        />
      ))}

      <g className="falling-apple" style={FALL_DISTANCE}>
        <circle
          cx={APPLE.x}
          cy={START}
          r={APPLE.radius}
          fill="var(--rubric)"
          fillOpacity="0.85"
          stroke="var(--ink)"
          strokeWidth="1.2"
        />
        <path d={`M${APPLE.x} ${START - APPLE.radius}v-4`} stroke="var(--ink)" strokeWidth="1.1" />
      </g>

      <path d={`M372 ${START}V${LANDING}`} stroke="var(--ink)" strokeWidth="0.9" />
      {STROBE.slice(1).map(position => (
        <g key={position.step}>
          <path d={`M367 ${position.y}H377`} stroke="var(--ink)" strokeWidth="0.9" />
          <text x="384" y={position.y + 4} fontSize="12" fill="var(--ink)" className="font-sans italic">
            {position.step ** 2}
          </text>
        </g>
      ))}

      <text x={APPLE.x + 16} y={START + 5} fontSize="16" fill="var(--ink)" className="font-heading">
        A
      </text>
      <text x={APPLE.x + 16} y={LANDING + 5} fontSize="16" fill="var(--ink)" className="font-heading">
        B
      </text>
    </svg>
  )
}
