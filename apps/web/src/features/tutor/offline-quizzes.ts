import type { ChapterId, PageContext, QuizItem } from '@gravitum/contracts/tutor'

import type { Translator } from '#/i18n/translator.ts'

type OfflineQuizItem = Exclude<QuizItem, { type: 'explain' }>

type PractisedChapterId = Exclude<ChapterId, 'history' | 'limits'>

export type OfflineQuizId = PractisedChapterId | 'three-body'

type OfflineQuizKey = ChapterId | 'three-body'

type QuizTranslator = Translator<'quizzes'>

const CHAPTER_ONE = (t: QuizTranslator): readonly OfflineQuizItem[] => [
  {
    type: 'concept_choice',
    prompt: t('chapter1.apple.prompt'),
    concept: 'mutual-attraction',
    choices: [t('chapter1.apple.nothing'), t('chapter1.apple.same'), t('chapter1.apple.less')],
    correctIndex: 1,
  },
  {
    type: 'predict',
    prompt: t('chapter1.ratio.prompt'),
    lab: { labId: 'mutual-pull', params: { ratio: 4 } },
  },
  {
    type: 'concept_choice',
    prompt: t('chapter1.earth.prompt'),
    concept: 'mutual-attraction',
    choices: [t('chapter1.earth.lessForce'), t('chapter1.earth.hugeMass'), t('chapter1.earth.neverMoves')],
    correctIndex: 1,
  },
]

const CHAPTER_TWO = (t: QuizTranslator): readonly OfflineQuizItem[] => [
  { type: 'ratio', prompt: t('chapter2.mass.prompt'), massFactor: 3, distanceFactor: 1 },
  { type: 'ratio', prompt: t('chapter2.distance.prompt'), massFactor: 1, distanceFactor: 2 },
  { type: 'numeric', prompt: t('chapter2.students.prompt'), firstMass: 60, secondMass: 70, distance: 1 },
]

const CHAPTER_THREE = (t: QuizTranslator): readonly OfflineQuizItem[] => [
  {
    type: 'concept_choice',
    prompt: t('chapter3.astronaut.prompt'),
    concept: 'mass',
    choices: [t('chapter3.astronaut.tenKg'), t('chapter3.astronaut.sixtyKg'), t('chapter3.astronaut.threeSixtyKg')],
    correctIndex: 1,
  },
  {
    type: 'predict',
    prompt: t('chapter3.drop.prompt'),
    lab: { labId: 'weight-elsewhere', params: { mass: 60 } },
  },
  {
    type: 'concept_choice',
    prompt: t('chapter3.vacuum.prompt'),
    concept: 'mass',
    choices: [t('chapter3.vacuum.bowlingBall'), t('chapter3.vacuum.feather'), t('chapter3.vacuum.together')],
    correctIndex: 2,
  },
]

const CHAPTER_FOUR = (t: QuizTranslator): readonly OfflineQuizItem[] => [
  {
    type: 'predict',
    prompt: t('chapter4.slow.prompt'),
    lab: { labId: 'cannon-lab', params: { speed: 4 } },
  },
  {
    type: 'predict',
    prompt: t('chapter4.fast.prompt'),
    lab: { labId: 'cannon-lab', params: { speed: 11 } },
  },
  {
    type: 'concept_choice',
    prompt: t('chapter4.station.prompt'),
    concept: 'orbit',
    choices: [t('chapter4.station.noGravity'), t('chapter4.station.fallTogether'), t('chapter4.station.field')],
    correctIndex: 1,
  },
]

const CHAPTER_FIVE = (t: QuizTranslator): readonly OfflineQuizItem[] => [
  {
    type: 'concept_choice',
    prompt: t('chapter5.year.prompt'),
    concept: 'kepler',
    choices: [t('chapter5.year.four'), t('chapter5.year.eight'), t('chapter5.year.sixteen')],
    correctIndex: 1,
  },
  {
    type: 'concept_choice',
    prompt: t('chapter5.uranus.prompt'),
    concept: 'kepler',
    choices: [t('chapter5.uranus.wrong'), t('chapter5.uranus.planet'), t('chapter5.uranus.massless')],
    correctIndex: 1,
  },
  {
    type: 'numeric',
    prompt: t('chapter5.moon.prompt'),
    firstMass: 5.97e24,
    secondMass: 7.34e22,
    distance: 3.84e8,
  },
]

const THREE_BODY = (t: QuizTranslator): readonly OfflineQuizItem[] => [
  {
    type: 'concept_choice',
    prompt: t('threeBody.superposition.prompt'),
    concept: 'superposition',
    choices: [
      t('threeBody.superposition.sum'),
      t('threeBody.superposition.nearest'),
      t('threeBody.superposition.heaviest'),
    ],
    correctIndex: 0,
  },
  {
    type: 'concept_choice',
    prompt: t('threeBody.twoBody.prompt'),
    concept: 'two-body',
    choices: [t('threeBody.twoBody.ellipse'), t('threeBody.twoBody.chaotic'), t('threeBody.twoBody.straight')],
    correctIndex: 0,
  },
  {
    type: 'concept_choice',
    prompt: t('threeBody.energy.prompt'),
    concept: 'energy',
    choices: [t('threeBody.energy.conserved'), t('threeBody.energy.decreases'), t('threeBody.energy.increases')],
    correctIndex: 0,
  },
  {
    type: 'concept_choice',
    prompt: t('threeBody.conservation.prompt'),
    concept: 'conservation',
    choices: [
      t('threeBody.conservation.momentum'),
      t('threeBody.conservation.speed'),
      t('threeBody.conservation.distance'),
    ],
    correctIndex: 0,
  },
  {
    type: 'concept_choice',
    prompt: t('threeBody.chaos.prompt'),
    concept: 'chaos',
    choices: [t('threeBody.chaos.together'), t('threeBody.chaos.apart'), t('threeBody.chaos.cancel')],
    correctIndex: 1,
  },
  {
    type: 'concept_choice',
    prompt: t('threeBody.stability.prompt'),
    concept: 'stability',
    choices: [t('threeBody.stability.unstable'), t('threeBody.stability.same'), t('threeBody.stability.nothing')],
    correctIndex: 0,
  },
  {
    type: 'concept_choice',
    prompt: t('threeBody.periodic.prompt'),
    concept: 'periodic-orbit',
    choices: [t('threeBody.periodic.repeats'), t('threeBody.periodic.never'), t('threeBody.periodic.one')],
    correctIndex: 0,
  },
]

const ENERGY = (t: QuizTranslator): readonly OfflineQuizItem[] => [
  {
    type: 'concept_choice',
    prompt: t('energy.sign.prompt'),
    concept: 'energy',
    choices: [t('energy.sign.negative'), t('energy.sign.positive'), t('energy.sign.zero')],
    correctIndex: 0,
  },
  {
    type: 'predict',
    prompt: t('energy.escape.prompt'),
    lab: { labId: 'energy-lab', params: { speed: 12 } },
  },
  {
    type: 'concept_choice',
    prompt: t('energy.well.prompt'),
    concept: 'energy',
    choices: [t('energy.well.rises'), t('energy.well.falls'), t('energy.well.constant')],
    correctIndex: 0,
  },
]

const QUIZZES = {
  'chapter-1': CHAPTER_ONE,
  'chapter-2': CHAPTER_TWO,
  'chapter-3': CHAPTER_THREE,
  'chapter-4': CHAPTER_FOUR,
  'chapter-5': CHAPTER_FIVE,
  energy: ENERGY,
  'three-body': THREE_BODY,
} as const satisfies Record<OfflineQuizId, (t: QuizTranslator) => readonly OfflineQuizItem[]>

export const OFFLINE_QUIZ_KEYS = Object.keys(QUIZZES).filter((key): key is OfflineQuizId => key in QUIZZES)

export function offlineQuizItems(key: string, t: QuizTranslator): readonly OfflineQuizItem[] | undefined {
  const id = OFFLINE_QUIZ_KEYS.find(known => known === key)

  return id ? QUIZZES[id](t) : undefined
}

export function offlineQuizKeyFor(context: PageContext): OfflineQuizKey | undefined {
  if (context.page === 'gravity') return context.visibleChapterId

  if (context.page === 'three-body' || context.page === 'orbit') return 'three-body'

  return undefined
}
