import { fireCannon, MOUNTAIN_TOP, PLANET_RADIUS, type CannonShot } from '@gravitum/physics/cannon'

const SHOTS: readonly CannonShot[] = [0.55, 0.7, 0.82, 0.92, 1].map(fireCannon)

const LETTERS = ['D', 'E', 'F', 'G', 'H'] as const

const SCALE = 150

const CENTER = { x: 210, y: 250 }

const SECONDS_BETWEEN_SHOTS = 0.9

const SHOT_TIMING = SHOTS.map((_, index) => ({ animationDelay: `${0.4 + index * SECONDS_BETWEEN_SHOTS}s` }))

export function CannonPlate() {
  return (
    <svg
      role="img"
      aria-label="Grabado: cinco disparos desde la cima de una montaña. Los cuatro más lentos caen en los puntos D, E, F y G; el más rápido rodea la Tierra y vuelve a la montaña."
      viewBox="0 0 420 460"
      className="w-full"
      fill="none"
    >
      <defs>
        <pattern id="hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <path d="M0 0v3.2" stroke="var(--ink)" strokeWidth="0.7" />
        </pattern>
        <mask id="night-side">
          <circle cx={CENTER.x} cy={CENTER.y} r={PLANET_RADIUS * SCALE} fill="white" />
          <circle cx={CENTER.x - 46} cy={CENTER.y - 40} r={PLANET_RADIUS * SCALE} fill="black" />
        </mask>
      </defs>

      <circle cx={CENTER.x} cy={CENTER.y} r={PLANET_RADIUS * SCALE} fill="url(#hatch)" mask="url(#night-side)" />
      <circle cx={CENTER.x} cy={CENTER.y} r={PLANET_RADIUS * SCALE} stroke="var(--ink)" strokeWidth="1.4" />
      <path
        d={`M${CENTER.x - 16} ${CENTER.y - PLANET_RADIUS * SCALE + 3}L${CENTER.x} ${CENTER.y - MOUNTAIN_TOP * SCALE}L${CENTER.x + 16} ${CENTER.y - PLANET_RADIUS * SCALE + 3}`}
        stroke="var(--ink)"
        strokeWidth="1.2"
        fill="var(--paper)"
      />

      {SHOTS.map((shot, index) => (
        <path
          key={shot.speedRatio}
          d={pathData(shot)}
          pathLength="1"
          className="engraved-stroke"
          style={SHOT_TIMING[index]}
          stroke={shot.outcome === 'orbits' ? 'var(--rubric)' : 'var(--ink)'}
          strokeWidth={shot.outcome === 'orbits' ? 1.6 : 1}
        />
      ))}

      <text
        x={CENTER.x + 10}
        y={CENTER.y - MOUNTAIN_TOP * SCALE - 6}
        className="font-heading"
        fontSize="16"
        fill="var(--ink)"
      >
        V
      </text>
      {SHOTS.filter(shot => shot.outcome === 'lands').map((shot, index) => {
        const landing = shot.path.at(-1) ?? { x: 0, y: 0 }

        return (
          <text
            key={shot.speedRatio}
            x={CENTER.x + landing.x * SCALE * 1.17 - 5}
            y={CENTER.y - landing.y * SCALE * 1.17 + 5}
            className="font-heading"
            fontSize="16"
            fill="var(--ink)"
          >
            {LETTERS[index]}
          </text>
        )
      })}
      <text
        x={CENTER.x - MOUNTAIN_TOP * SCALE - 22}
        y={CENTER.y + 5}
        className="font-heading"
        fontSize="16"
        fill="var(--rubric)"
      >
        H
      </text>
    </svg>
  )
}

function pathData(shot: CannonShot) {
  return `M${shot.path.map(point => `${(CENTER.x + point.x * SCALE).toFixed(1)} ${(CENTER.y - point.y * SCALE).toFixed(1)}`).join('L')}`
}
