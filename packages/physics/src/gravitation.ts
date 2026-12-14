export const G = 6.674_30e-11

export const SECONDS_PER_DAY = 86_400

export const ASTRONOMICAL_UNIT = 1.495_978_707e11

export type BodyId = 'sun' | 'earth' | 'moon' | 'mars' | 'jupiter' | 'mercury' | 'venus' | 'saturn'

export type CelestialBody = {
  readonly id: BodyId
  readonly mass: number
  readonly radius: number
}

export type Planet = CelestialBody & {
  readonly semiMajorAxis: number
  readonly measuredPeriodDays: number
}

export const SUN: CelestialBody = { id: 'sun', mass: 1.9885e30, radius: 6.957e8 }

export const EARTH: CelestialBody = { id: 'earth', mass: 5.9722e24, radius: 6.371e6 }

export const MOON = {
  id: 'moon',
  mass: 7.342e22,
  radius: 1.7374e6,
  semiMajorAxis: 3.844e8,
  measuredPeriodDays: 27.3217,
} as const satisfies Planet

export const MARS: CelestialBody = { id: 'mars', mass: 6.4171e23, radius: 3.3895e6 }

export const JUPITER: CelestialBody = { id: 'jupiter', mass: 1.8982e27, radius: 6.9911e7 }

export const PLANETS: readonly Planet[] = [
  { id: 'mercury', mass: 3.3011e23, radius: 2.4397e6, semiMajorAxis: 5.7909e10, measuredPeriodDays: 87.969 },
  { id: 'venus', mass: 4.8675e24, radius: 6.0518e6, semiMajorAxis: 1.08209e11, measuredPeriodDays: 224.701 },
  { ...EARTH, semiMajorAxis: 1.495_98e11, measuredPeriodDays: 365.256 },
  { ...MARS, semiMajorAxis: 2.279_39e11, measuredPeriodDays: 686.98 },
  { ...JUPITER, semiMajorAxis: 7.785_7e11, measuredPeriodDays: 4332.59 },
  { id: 'saturn', mass: 5.6834e26, radius: 5.8232e7, semiMajorAxis: 1.433_53e12, measuredPeriodDays: 10_759.22 },
]

export function gravitationalForce(firstMass: number, secondMass: number, distance: number) {
  return (G * firstMass * secondMass) / distance ** 2
}

export function surfaceGravity(body: CelestialBody) {
  return (G * body.mass) / body.radius ** 2
}

export function kineticEnergy(mass: number, speed: number) {
  return (mass * speed ** 2) / 2
}

export function potentialEnergy(centralMass: number, mass: number, distance: number) {
  return (-G * centralMass * mass) / distance
}

export function mechanicalEnergy(centralMass: number, mass: number, distance: number, speed: number) {
  return kineticEnergy(mass, speed) + potentialEnergy(centralMass, mass, distance)
}

export function circularSpeed(centralMass: number, distance: number) {
  return Math.sqrt((G * centralMass) / distance)
}

export function escapeSpeed(centralMass: number, distance: number) {
  return Math.sqrt((2 * G * centralMass) / distance)
}

export function fallTime(height: number, gravity: number) {
  return Math.sqrt((2 * height) / gravity)
}

export function orbitalPeriodDays(semiMajorAxis: number, centralMass: number) {
  return (2 * Math.PI * Math.sqrt(semiMajorAxis ** 3 / (G * centralMass))) / SECONDS_PER_DAY
}

export function moonTest() {
  const period = MOON.measuredPeriodDays * SECONDS_PER_DAY
  const distanceInEarthRadii = MOON.semiMajorAxis / EARTH.radius

  return {
    distanceInEarthRadii,
    predicted: surfaceGravity(EARTH) / distanceInEarthRadii ** 2,
    measured: (4 * Math.PI ** 2 * MOON.semiMajorAxis) / period ** 2,
  }
}
