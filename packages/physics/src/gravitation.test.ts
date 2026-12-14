import { describe, expect, it } from 'vitest'

import {
  circularSpeed,
  EARTH,
  escapeSpeed,
  fallTime,
  gravitationalForce,
  kineticEnergy,
  mechanicalEnergy,
  MOON,
  moonTest,
  orbitalPeriodDays,
  PLANETS,
  potentialEnergy,
  SUN,
  surfaceGravity,
} from '#/gravitation.ts'

describe('gravitationalForce', () => {
  it('GIVEN two masses, WHEN the distance doubles, THEN the force drops to a quarter', () => {
    expect(gravitationalForce(70, 70, 2) / gravitationalForce(70, 70, 1)).toBeCloseTo(0.25)
  })

  it('GIVEN two masses, WHEN one of them doubles, THEN the force doubles', () => {
    expect(gravitationalForce(140, 70, 1) / gravitationalForce(70, 70, 1)).toBeCloseTo(2)
  })
})

describe('surfaceGravity', () => {
  it('GIVEN the Earth, WHEN measured at its mean radius, THEN it is about 9.8 m/s²', () => {
    expect(surfaceGravity(EARTH)).toBeCloseTo(9.82, 1)
  })
})

describe('fallTime', () => {
  it('GIVEN a two-metre drop on Earth, WHEN released from rest, THEN it lands in about 0.64 s', () => {
    expect(fallTime(2, surfaceGravity(EARTH))).toBeCloseTo(0.64, 2)
  })
})

describe('orbitalPeriodDays', () => {
  it.each(PLANETS)('GIVEN $id, WHEN its period follows from the law, THEN it matches the measured one', planet => {
    const predicted = orbitalPeriodDays(planet.semiMajorAxis, SUN.mass)

    expect(Math.abs(predicted / planet.measuredPeriodDays - 1)).toBeLessThan(0.01)
  })
})

describe('moonTest', () => {
  it("GIVEN the Moon's orbit, WHEN compared with an apple's fall, THEN both give the same acceleration", () => {
    const { predicted, measured } = moonTest()

    expect(Math.abs(predicted / measured - 1)).toBeLessThan(0.02)
  })
})

describe('kineticEnergy', () => {
  it('GIVEN a body, WHEN its speed doubles, THEN its kinetic energy quadruples', () => {
    expect(kineticEnergy(10, 6) / kineticEnergy(10, 3)).toBeCloseTo(4)
  })
})

describe('potentialEnergy', () => {
  it('GIVEN a body near the Earth, WHEN measured, THEN it is negative', () => {
    expect(potentialEnergy(EARTH.mass, 1, EARTH.radius)).toBeLessThan(0)
  })

  it('GIVEN a body, WHEN it moves infinitely far away, THEN its potential energy tends to zero', () => {
    expect(potentialEnergy(EARTH.mass, 1, 1e30)).toBeCloseTo(0, 12)
  })

  it('GIVEN a body, WHEN the distance doubles, THEN its potential energy halves', () => {
    expect(potentialEnergy(EARTH.mass, 1, 2 * EARTH.radius) / potentialEnergy(EARTH.mass, 1, EARTH.radius)).toBeCloseTo(
      0.5,
    )
  })
})

describe('escapeSpeed', () => {
  it('GIVEN the Earth, WHEN launched from the surface, THEN the escape speed is about 11.2 km/s', () => {
    expect(escapeSpeed(EARTH.mass, EARTH.radius) / 1000).toBeCloseTo(11.19, 2)
  })

  it('GIVEN the Moon, WHEN launched from the surface, THEN the escape speed is about 2.38 km/s', () => {
    expect(escapeSpeed(MOON.mass, MOON.radius) / 1000).toBeCloseTo(2.38, 2)
  })

  it('GIVEN any distance, WHEN compared with the circular speed, THEN it is the square root of two times larger', () => {
    expect(escapeSpeed(EARTH.mass, 7e6) / circularSpeed(EARTH.mass, 7e6)).toBeCloseTo(Math.SQRT2)
  })
})

describe('mechanicalEnergy', () => {
  it('GIVEN a launch at the escape speed, WHEN the energies are added, THEN the total is zero', () => {
    const speed = escapeSpeed(EARTH.mass, EARTH.radius)

    expect(mechanicalEnergy(EARTH.mass, 1, EARTH.radius, speed)).toBeCloseTo(0, 3)
  })

  it('GIVEN a launch slower than the escape speed, WHEN the energies are added, THEN the total is negative', () => {
    expect(mechanicalEnergy(EARTH.mass, 1, EARTH.radius, 9000)).toBeLessThan(0)
  })

  it('GIVEN a circular orbit, WHEN the energies are added, THEN the total is minus the kinetic energy', () => {
    const speed = circularSpeed(EARTH.mass, 7e6)

    expect(mechanicalEnergy(EARTH.mass, 1, 7e6, speed)).toBeCloseTo(-kineticEnergy(1, speed), 3)
  })
})
