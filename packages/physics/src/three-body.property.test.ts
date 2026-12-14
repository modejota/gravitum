import { assert, double, property, record, tuple } from 'fast-check'
import { describe, expect, it } from 'vitest'

import { energy, phaseSpaceDistance, traceOrbit, type Body, type ThreeBodyState } from '#/three-body.ts'

const DURATION = 0.5

const MIN_SEPARATION = 0.8

const RUNS = { numRuns: 15, seed: 20_260_101 }

const coordinate = double({ min: -2, max: 2, noNaN: true })

const speed = double({ min: -0.5, max: 0.5, noNaN: true })

const body = record({ x: coordinate, y: coordinate, vx: speed, vy: speed }).map(({ x, y, vx, vy }): Body => ({
  position: { x, y },
  velocity: { x: vx, y: vy },
}))

const state = tuple(body, body, body).filter(([a, b, c]) =>
  [separation(a, b), separation(a, c), separation(b, c)].every(gap => gap > MIN_SEPARATION),
)

const angle = double({ min: -Math.PI, max: Math.PI, noNaN: true })

function separation(a: Body, b: Body) {
  return Math.hypot(b.position.x - a.position.x, b.position.y - a.position.y)
}

function integrate(initial: ThreeBodyState) {
  return traceOrbit(initial, DURATION).final
}

function momentum(current: ThreeBodyState) {
  return {
    x: current.reduce((sum, { velocity }) => sum + velocity.x, 0),
    y: current.reduce((sum, { velocity }) => sum + velocity.y, 0),
  }
}

function mapBodies(current: ThreeBodyState, change: (body: Body) => Body): ThreeBodyState {
  return [change(current[0]), change(current[1]), change(current[2])]
}

function rotated(current: ThreeBodyState, by: number) {
  const turn = ({ x, y }: { x: number; y: number }) => ({
    x: x * Math.cos(by) - y * Math.sin(by),
    y: x * Math.sin(by) + y * Math.cos(by),
  })

  return mapBodies(current, ({ position, velocity }) => ({ position: turn(position), velocity: turn(velocity) }))
}

function shifted(current: ThreeBodyState, by: { x: number; y: number }) {
  return mapBodies(current, ({ position, velocity }) => ({
    position: { x: position.x + by.x, y: position.y + by.y },
    velocity,
  }))
}

function reversed(current: ThreeBodyState) {
  return mapBodies(current, ({ position, velocity }) => ({ position, velocity: { x: -velocity.x, y: -velocity.y } }))
}

describe('three-body properties', () => {
  it('GIVEN any start, WHEN it evolves, THEN the total momentum does not change (third law)', () => {
    assert(
      property(state, initial => {
        const before = momentum(initial)
        const after = momentum(integrate(initial))

        expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(1e-12)
      }),
      RUNS,
    )
  })

  it('GIVEN any start, WHEN it evolves, THEN the total energy is conserved', () => {
    assert(
      property(state, initial => {
        expect(Math.abs(energy(integrate(initial)) - energy(initial))).toBeLessThan(1e-8)
      }),
      RUNS,
    )
  })

  it('GIVEN any start, WHEN it evolves and then runs backwards with flipped velocities, THEN it returns to the start', () => {
    assert(
      property(state, initial => {
        const back = integrate(reversed(integrate(initial)))

        expect(phaseSpaceDistance(reversed(back), initial)).toBeLessThan(1e-8)
      }),
      RUNS,
    )
  })

  it('GIVEN any start, WHEN the whole system is shifted, THEN it evolves into the shifted result', () => {
    assert(
      property(state, coordinate, coordinate, (initial, x, y) => {
        const by = { x, y }

        expect(phaseSpaceDistance(integrate(shifted(initial, by)), shifted(integrate(initial), by))).toBeLessThan(1e-8)
      }),
      RUNS,
    )
  })

  it('GIVEN any start, WHEN the whole system is rotated, THEN it evolves into the rotated result', () => {
    assert(
      property(state, angle, (initial, by) => {
        const turnedAfter = integrate(rotated(initial, by))
        const afterTurned = rotated(integrate(initial), by)

        expect(phaseSpaceDistance(turnedAfter, afterTurned)).toBeLessThan(1e-8)
      }),
      RUNS,
    )
  })
})
