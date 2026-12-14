import { LAB_RANGES } from '@gravitum/contracts/tutor'
import {
  circularSpeed,
  escapeSpeed,
  farthestDistance,
  fireCannon,
  MOUNTAIN_TOP,
  PLANET_RADIUS,
  type CannonShot,
} from '@gravitum/physics/cannon'
import { circularSpeed as orbitalCircularSpeed, EARTH } from '@gravitum/physics/gravitation'

import { clampTo, type Lab, type Patch, type Range } from '#/features/labs/lab.ts'
import type { Prediction } from '#/features/labs/prediction.ts'
import { formatQuantity } from '#/lib/format.ts'

const KILOMETRES_PER_SPEED_UNIT = orbitalCircularSpeed(EARTH.mass, EARTH.radius) / 1000

const KILOMETRES_PER_RADIUS = EARTH.radius / 1000

export const CIRCULAR_KMS = circularSpeed(MOUNTAIN_TOP) * KILOMETRES_PER_SPEED_UNIT

export const ESCAPE_KMS = escapeSpeed(MOUNTAIN_TOP) * KILOMETRES_PER_SPEED_UNIT

export const MOUNTAIN_KM = (MOUNTAIN_TOP - PLANET_RADIUS) * KILOMETRES_PER_RADIUS

export const SPEED_RANGE = { ...LAB_RANGES.cannonSpeed, step: 0.1 } as const satisfies Range

export type CannonLabState = { readonly speed: number }

export type CannonLabAction = { readonly type: 'set'; readonly params: Patch<CannonLabState> }

type CannonOutcome =
  | { readonly outcome: 'orbits' }
  | { readonly outcome: 'escapes' }
  | { readonly outcome: 'returns'; readonly apogeeAltitudeKm: number }
  | { readonly outcome: 'lands'; readonly landingDistanceKm: number }

export type CannonLabMeasurement = CannonOutcome & {
  readonly speedKmPerSecond: number
  readonly speedRatio: number
}

export function analyzeCannon({ speed }: CannonLabState) {
  const shot = fireCannon(speed / CIRCULAR_KMS)

  const measurement: CannonLabMeasurement = {
    speedKmPerSecond: speed,
    speedRatio: shot.speedRatio,
    ...outcomeOf(shot),
  }

  return { shot, measurement }
}

export const cannonLab = {
  concept: 'orbit',
  initial: { speed: 6 },
  reduce: (state, { params }) => ({ speed: clampTo(SPEED_RANGE, params.speed ?? state.speed) }),
  measure: state => analyzeCannon(state).measurement,
  predict: predictCannon,
} satisfies Lab<{ state: CannonLabState; action: CannonLabAction; measurement: CannonLabMeasurement }>

const OUTCOMES = ['lands', 'orbits', 'escapes'] as const satisfies readonly CannonOutcome['outcome'][]

export function predictCannon({ speed }: CannonLabState): Prediction {
  const { outcome: measured } = analyzeCannon({ speed }).measurement
  const outcome = measured === 'returns' ? 'orbits' : measured

  return {
    key: `speed-${speed}`,
    correctValue: outcome,
    speak: ({ t, locale }) => ({
      prompt: t('cannon.prompt', { speed: formatQuantity(speed, 3, locale) }),
      choices: OUTCOMES.map(value => ({ value, label: t(`cannon.choices.${value}`) })),
      explanation: t(`cannon.explanations.${outcome}`, {
        circular: formatQuantity(CIRCULAR_KMS, 2, locale),
        escape: formatQuantity(ESCAPE_KMS, 3, locale),
      }),
    }),
  }
}

function outcomeOf(shot: CannonShot): CannonOutcome {
  if (shot.outcome === 'orbits' || shot.outcome === 'escapes') return { outcome: shot.outcome }

  if (shot.outcome === 'returns') {
    const apogee = farthestDistance(shot.speedRatio)

    return { outcome: 'returns', apogeeAltitudeKm: (apogee - PLANET_RADIUS) * KILOMETRES_PER_RADIUS }
  }

  const landing = shot.path.at(-1) ?? { x: 0, y: PLANET_RADIUS }
  const angle = Math.atan2(landing.x, landing.y)

  return { outcome: 'lands', landingDistanceKm: (angle < 0 ? angle + 2 * Math.PI : angle) * KILOMETRES_PER_RADIUS }
}
