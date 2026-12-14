import { createTranslator } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { activateLabsStore, dispatchLabAction, measureLab, readLabState } from '#/features/labs/api.ts'
import { CIRCULAR_KMS, predictCannon } from '#/features/labs/cannon-lab.ts'
import { predictForce } from '#/features/labs/force-lab.ts'
import { predictMutualPull } from '#/features/labs/mutual-pull.ts'
import { isRevealed, type PredictionVoice } from '#/features/labs/prediction.ts'
import { LABS } from '#/features/labs/registry.ts'
import { createLabsStore } from '#/features/labs/store.ts'
import { predictWeightOnMars } from '#/features/labs/weight-elsewhere.ts'
import labs from '#messages/en/labs.json'

const voice: PredictionVoice = {
  t: createTranslator({ locale: 'en', messages: { labs }, namespace: 'labs' }),
  locale: 'en',
}

describe('labs store', () => {
  it('GIVEN a fresh store, WHEN reading, THEN every lab starts at its initial state', () => {
    const store = createLabsStore()

    expect(store.read('mutual-pull')).toEqual({ ratio: 4 })
    expect(store.read('force-lab')).toEqual({
      scenario: 'students',
      firstFactor: 1,
      secondFactor: 1,
      distanceFactor: 1,
    })
    expect(store.read('cannon-lab')).toEqual({ speed: 6 })
    expect(store.read('weight-elsewhere')).toEqual({ mass: 60, drops: 0 })
  })

  it('GIVEN a subscriber, WHEN an action is dispatched, THEN only that lab changes and the subscriber is told', () => {
    const store = createLabsStore()
    const listener = vi.fn<() => void>()
    store.subscribe(listener)

    store.dispatch('mutual-pull', { type: 'set', params: { ratio: 7 } })

    expect(store.read('mutual-pull')).toEqual({ ratio: 7 })
    expect(store.read('cannon-lab')).toEqual({ speed: 6 })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('GIVEN an unsubscribed listener, WHEN an action is dispatched, THEN it is not called', () => {
    const store = createLabsStore()
    const listener = vi.fn<() => void>()
    store.subscribe(listener)()

    store.dispatch('cannon-lab', { type: 'set', params: { speed: 9 } })

    expect(listener).not.toHaveBeenCalled()
  })

  it('GIVEN out-of-range parameters, WHEN set, THEN they are clamped to the lab range', () => {
    const store = createLabsStore()

    store.dispatch('mutual-pull', { type: 'set', params: { ratio: 99 } })
    store.dispatch('cannon-lab', { type: 'set', params: { speed: 0 } })
    store.dispatch('force-lab', { type: 'set', params: { distanceFactor: 10, firstFactor: 0.1 } })
    store.dispatch('weight-elsewhere', { type: 'set', params: { mass: 500 } })

    expect(store.read('mutual-pull')).toEqual({ ratio: 10 })
    expect(store.read('cannon-lab')).toEqual({ speed: 3.6 })
    expect(store.read('force-lab')).toMatchObject({ distanceFactor: 4, firstFactor: 0.5 })
    expect(store.read('weight-elsewhere')).toEqual({ mass: 120, drops: 0 })
  })

  it('GIVEN a partial set, WHEN dispatched, THEN omitted parameters keep their value', () => {
    const store = createLabsStore()

    store.dispatch('force-lab', { type: 'set', params: { scenario: 'moon' } })
    store.dispatch('force-lab', { type: 'set', params: { secondFactor: 2 } })

    expect(store.read('force-lab')).toEqual({ scenario: 'moon', firstFactor: 1, secondFactor: 2, distanceFactor: 1 })
  })

  it('GIVEN the weight lab, WHEN dropping twice, THEN the drop counter counts and the mass stays', () => {
    const store = createLabsStore()

    store.dispatch('weight-elsewhere', { type: 'drop' })
    store.dispatch('weight-elsewhere', { type: 'drop' })

    expect(store.read('weight-elsewhere')).toEqual({ mass: 60, drops: 2 })
  })
})

describe('labs measurements', () => {
  it('GIVEN the mutual pull, WHEN B is four times heavier, THEN the forces match and B accelerates four times less', () => {
    const store = createLabsStore()

    expect(store.measure('mutual-pull')).toEqual({ massRatio: 4, forceRatio: 1, accelerationRatio: 0.25 })
  })

  it('GIVEN the force lab, WHEN the distance doubles, THEN the force is a quarter of the initial one', () => {
    const store = createLabsStore()
    const initial = store.measure('force-lab')

    store.dispatch('force-lab', { type: 'set', params: { distanceFactor: 2 } })
    const doubled = store.measure('force-lab')

    expect(doubled.force).toBeCloseTo(initial.force / 4, 20)
    expect(doubled.relativeForce).toBe(0.25)
  })

  it.each([
    [3.6, 'lands'],
    [CIRCULAR_KMS + 1, 'orbits'],
    [10, 'returns'],
    [12, 'escapes'],
  ] as const)('GIVEN the cannon at %f km/s, WHEN measured, THEN the outcome is %s', (speed, outcome) => {
    const store = createLabsStore()

    store.dispatch('cannon-lab', { type: 'set', params: { speed } })

    expect(store.measure('cannon-lab').outcome).toBe(outcome)
  })

  it('GIVEN a landing shot, WHEN measured, THEN it reports a positive distance and is deterministic', () => {
    const store = createLabsStore()
    store.dispatch('cannon-lab', { type: 'set', params: { speed: 3.6 } })

    const first = store.measure('cannon-lab')

    expect(first).toMatchObject({ outcome: 'lands', speedKmPerSecond: 3.6 })
    expect(first).toEqual(store.measure('cannon-lab'))
    expect(first.outcome === 'lands' && first.landingDistanceKm).toBeGreaterThan(0)
  })

  it('GIVEN the weight lab, WHEN the mass changes, THEN weights scale and the fall times do not', () => {
    const store = createLabsStore()
    const light = store.measure('weight-elsewhere')

    store.dispatch('weight-elsewhere', { type: 'set', params: { mass: 120 } })
    const heavy = store.measure('weight-elsewhere')

    expect(heavy.worlds.map(world => world.weight)).toEqual(light.worlds.map(world => world.weight * 2))
    expect(heavy.worlds.map(world => world.fallSeconds)).toEqual(light.worlds.map(world => world.fallSeconds))
    expect(heavy.worlds[0]).toMatchObject({ id: 'earth', feelsLikeKg: 120 })
  })

  it('GIVEN the energy lab, WHEN the speed crosses escape speed, THEN total energy turns from bound to free', () => {
    const store = createLabsStore()

    expect(store.measure('energy-lab').free).toBe(false)
    store.dispatch('energy-lab', { type: 'set', params: { speed: 12 } })
    expect(store.measure('energy-lab').free).toBe(true)
  })
})

describe('lab predictions', () => {
  it('GIVEN a heavier B, WHEN predicting, THEN the lighter A is the one that accelerates more', () => {
    expect(predictMutualPull({ ratio: 5 })).toMatchObject({ correctValue: 'a' })
    expect(predictMutualPull({ ratio: 1 })).toMatchObject({ correctValue: 'equal' })
  })

  it('GIVEN the initial force setup, WHEN predicting, THEN there is nothing to predict', () => {
    expect(predictForce(LABS['force-lab'].initial)).toBeUndefined()
  })

  it('GIVEN a doubled distance, WHEN predicting, THEN the quarter is the correct choice among distinct options', () => {
    const prediction = predictForce({ scenario: 'students', firstFactor: 1, secondFactor: 1, distanceFactor: 2 })
    const values = prediction?.speak(voice).choices.map(choice => choice.value)

    expect(prediction?.correctValue).toBe('0.25')
    expect(values).toContain('0.25')
    expect(new Set(values).size).toBe(values?.length)
  })

  it.each([
    [3.6, 'lands'],
    [CIRCULAR_KMS + 1, 'orbits'],
    [10, 'orbits'],
    [12, 'escapes'],
  ] as const)('GIVEN the cannon at %f km/s, WHEN predicting, THEN the correct choice is %s', (speed, outcome) => {
    const prediction = predictCannon({ speed })

    expect(prediction.correctValue).toBe(outcome)
    expect(prediction.speak(voice).choices.map(choice => choice.value)).toContain(outcome)
  })

  it('GIVEN the weight lab, WHEN predicting for Mars, THEN you weigh less', () => {
    expect(predictWeightOnMars().correctValue).toBe('less')
  })

  it('GIVEN a prediction, WHEN the student commits, THEN the tally counts it and the result is revealed', () => {
    const store = createLabsStore()
    const prediction = predictMutualPull(store.read('mutual-pull'))

    store.commitPrediction('mutual-pull', prediction, prediction.correctValue)

    expect(store.readPredictions()).toMatchObject({ asked: 1, right: 1 })
    expect(isRevealed(prediction, store.readPredictions().resolutions['mutual-pull'])).toBe(true)
  })

  it('GIVEN a committed prediction, WHEN committing again for the same setup, THEN the first guess stands', () => {
    const store = createLabsStore()

    const prediction = predictCannon(store.read('cannon-lab'))

    store.commitPrediction('cannon-lab', prediction, 'escapes')
    store.commitPrediction('cannon-lab', prediction, 'lands')

    expect(store.readPredictions()).toMatchObject({ asked: 1, right: 0 })
  })

  it('GIVEN a revealed prediction, WHEN the setup changes, THEN the result is locked again', () => {
    const store = createLabsStore()
    store.commitPrediction('cannon-lab', predictCannon(store.read('cannon-lab')), 'lands')

    store.dispatch('cannon-lab', { type: 'set', params: { speed: 9 } })

    const prediction = predictCannon(store.read('cannon-lab'))

    expect(isRevealed(prediction, store.readPredictions().resolutions['cannon-lab'])).toBe(false)
  })

  it('GIVEN the tutor changes a lab through the api, WHEN reading, THEN the result is revealed and not counted', () => {
    const store = createLabsStore()
    const deactivate = activateLabsStore(store)

    try {
      dispatchLabAction('cannon-lab', { type: 'set', params: { speed: 10 } })

      const resolution = store.readPredictions().resolutions['cannon-lab']

      expect(isRevealed(predictCannon(readLabState('cannon-lab')), resolution)).toBe(true)
      expect(store.readPredictions()).toMatchObject({ asked: 0, right: 0 })
    } finally {
      deactivate()
    }
  })
})

describe('labs api', () => {
  afterEach(() => {
    activateLabsStore(createLabsStore())()
  })

  it('GIVEN no mounted provider, WHEN used, THEN it fails loudly', () => {
    expect(() => readLabState('force-lab')).toThrow('LabsProvider')
  })

  it('GIVEN an active store, WHEN dispatching through the api, THEN reads and measurements see the change', () => {
    const deactivate = activateLabsStore(createLabsStore())

    dispatchLabAction('mutual-pull', { type: 'set', params: { ratio: 2 } })

    expect(readLabState('mutual-pull')).toEqual({ ratio: 2 })
    expect(measureLab('mutual-pull').accelerationRatio).toBe(0.5)

    deactivate()

    expect(() => readLabState('mutual-pull')).toThrow('LabsProvider')
  })
})
