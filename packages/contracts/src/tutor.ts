import { ORBIT_SLUGS } from '@gravitum/physics/orbits'
import { z } from 'zod'

import { LocaleSchema } from '#/locale.ts'

export const TUTOR_LIMITS = {
  messages: 40,
  contentParts: 12,
  text: 8000,
  question: 1000,
  toolResult: 8000,
  requestBytes: 256 * 1024,
  prompt: 600,
  choice: 240,
  explanation: 1200,
  feedback: 400,
  quizItems: 5,
} as const

export const CONCEPT_IDS = [
  'mutual-attraction',
  'mass',
  'inverse-square',
  'orbit',
  'kepler',
  'energy',
  'two-body',
  'superposition',
  'conservation',
  'chaos',
  'stability',
  'periodic-orbit',
] as const

export const ConceptIdSchema = z.enum(CONCEPT_IDS)

export const MASTERED_AT = 0.7

export const CHAPTER_IDS = [
  'chapter-1',
  'chapter-2',
  'chapter-3',
  'chapter-4',
  'chapter-5',
  'energy',
  'history',
  'limits',
] as const

export const ChapterIdSchema = z.enum(CHAPTER_IDS)

export const LAB_IDS = ['mutual-pull', 'force-lab', 'cannon-lab', 'weight-elsewhere', 'energy-lab'] as const

export const LabIdSchema = z.enum(LAB_IDS)

export const FORCE_LAB_SCENARIOS = ['students', 'apple', 'moon'] as const

export const LAB_RANGES = {
  mutualPull: { min: 1, max: 10 },
  forceFactor: { min: 0.5, max: 4 },
  cannonSpeed: { min: 3.6, max: 12 },
  weightMass: { min: 30, max: 120 },
  energySpeed: { min: 0, max: 13 },
} as const

const FactorSchema = z.number().min(LAB_RANGES.forceFactor.min).max(LAB_RANGES.forceFactor.max)

const LAB_STATES = {
  'mutual-pull': z.object({
    ratio: z.number().min(LAB_RANGES.mutualPull.min).max(LAB_RANGES.mutualPull.max),
  }),
  'force-lab': z.object({
    scenario: z.enum(FORCE_LAB_SCENARIOS),
    firstFactor: FactorSchema,
    secondFactor: FactorSchema,
    distanceFactor: FactorSchema,
  }),
  'cannon-lab': z.object({
    speed: z.number().min(LAB_RANGES.cannonSpeed.min).max(LAB_RANGES.cannonSpeed.max),
  }),
  'weight-elsewhere': z.object({
    mass: z.number().min(LAB_RANGES.weightMass.min).max(LAB_RANGES.weightMass.max),
    drops: z.number().int().min(0),
  }),
  'energy-lab': z.object({
    speed: z.number().min(LAB_RANGES.energySpeed.min).max(LAB_RANGES.energySpeed.max),
  }),
} as const

export const LabStateSchema = z.discriminatedUnion('labId', [
  LAB_STATES['mutual-pull'].extend({ labId: z.literal('mutual-pull') }),
  LAB_STATES['force-lab'].extend({ labId: z.literal('force-lab') }),
  LAB_STATES['cannon-lab'].extend({ labId: z.literal('cannon-lab') }),
  LAB_STATES['weight-elsewhere'].extend({ labId: z.literal('weight-elsewhere') }),
  LAB_STATES['energy-lab'].extend({ labId: z.literal('energy-lab') }),
])

export const SetLabInputSchema = z.discriminatedUnion('labId', [
  z.object({ labId: z.literal('mutual-pull'), params: LAB_STATES['mutual-pull'].partial() }),
  z.object({ labId: z.literal('force-lab'), params: LAB_STATES['force-lab'].partial() }),
  z.object({ labId: z.literal('cannon-lab'), params: LAB_STATES['cannon-lab'].partial() }),
  z.object({
    labId: z.literal('weight-elsewhere'),
    params: LAB_STATES['weight-elsewhere'].omit({ drops: true }).partial(),
  }),
  z.object({ labId: z.literal('energy-lab'), params: LAB_STATES['energy-lab'].partial() }),
])

export const HighlightTargetSchema = z.union([
  z.templateLiteral(['lab:', LabIdSchema]),
  z.templateLiteral(['chapter:', ChapterIdSchema]),
])

export type HighlightTarget = z.infer<typeof HighlightTargetSchema>

export function labTarget(labId: LabId): HighlightTarget {
  return `lab:${labId}`
}

export function chapterTarget(chapterId: ChapterId): HighlightTarget {
  return `chapter:${chapterId}`
}

export const MISCONCEPTIONS = [
  'heavier-falls-faster',
  'one-way-attraction',
  'no-gravity-in-space',
  'linear-distance',
  'mass-weight-confusion',
  'orbit-no-gravity',
  'centrifugal-balance',
] as const

export const MisconceptionSchema = z.enum(MISCONCEPTIONS)

export const LearnerProfileSchema = z.object({
  mastery: z.partialRecord(ConceptIdSchema, z.number().min(0).max(1)),
  misconceptions: z.partialRecord(ConceptIdSchema, z.array(MisconceptionSchema).max(MISCONCEPTIONS.length)).default({}),
})

export const PageContextSchema = z.discriminatedUnion('page', [
  z.object({ page: z.literal('home') }),
  z.object({
    page: z.literal('gravity'),
    visibleChapterId: ChapterIdSchema,
    labs: z.array(LabStateSchema).max(LAB_IDS.length),
  }),
  z.object({ page: z.literal('three-body') }),
  z.object({ page: z.literal('orbit'), slug: z.enum(ORBIT_SLUGS) }),
  z.object({ page: z.literal('bibliography') }),
])

export const ClassificationLabelSchema = z.enum([...MISCONCEPTIONS, 'correct', 'unclear'])

const QUIZ_CHOICES = z.array(z.string().min(1).max(TUTOR_LIMITS.choice)).min(2).max(5)

const QuizPromptSchema = z.string().min(1).max(TUTOR_LIMITS.prompt)

const PositiveFactorSchema = z.number().positive().max(1000)

export const QuizItemSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('ratio'),
    prompt: QuizPromptSchema,
    massFactor: PositiveFactorSchema,
    distanceFactor: PositiveFactorSchema,
  }),
  z.object({
    type: z.literal('numeric'),
    prompt: QuizPromptSchema,
    firstMass: z.number().positive(),
    secondMass: z.number().positive(),
    distance: z.number().positive(),
  }),
  z.object({
    type: z.literal('predict'),
    prompt: QuizPromptSchema,
    lab: SetLabInputSchema,
  }),
  z.object({
    type: z.literal('concept_choice'),
    prompt: QuizPromptSchema,
    concept: ConceptIdSchema,
    choices: QUIZ_CHOICES,
    correctIndex: z.number().int().min(0).max(4),
  }),
  z.object({ type: z.literal('explain'), prompt: QuizPromptSchema, concept: ConceptIdSchema }),
])

export const CLIENT_TOOL_INPUTS = {
  go_to_chapter: z.object({ chapterId: ChapterIdSchema }),
  set_lab: SetLabInputSchema,
  run_experiment: z.object({ labId: LabIdSchema }),
  highlight: z.object({ target: HighlightTargetSchema }),
  open_orbit: z.object({ slug: z.enum(ORBIT_SLUGS) }),
  present_quiz: z.object({ items: z.array(QuizItemSchema).min(1).max(TUTOR_LIMITS.quizItems) }),
} as const

export type ClientToolName = keyof typeof CLIENT_TOOL_INPUTS

export const BOOK_TOOL_NAMES = [
  'go_to_chapter',
  'highlight',
  'set_lab',
  'run_experiment',
] as const satisfies readonly ClientToolName[]

const ToolUseIdSchema = z.string().min(1).max(100)

function clientToolCall<Name extends ClientToolName>(name: Name) {
  return z.object({ id: ToolUseIdSchema, name: z.literal(name), input: CLIENT_TOOL_INPUTS[name] })
}

export const ClientToolCallSchema = z.discriminatedUnion('name', [
  clientToolCall('go_to_chapter'),
  clientToolCall('set_lab'),
  clientToolCall('run_experiment'),
  clientToolCall('highlight'),
  clientToolCall('open_orbit'),
  clientToolCall('present_quiz'),
])

const NOT_ON_THIS_PAGE_RESULT = z.strictObject({ error: z.literal('not_on_this_page') })

const LAB_MEASUREMENTS = {
  'mutual-pull': z.strictObject({
    massRatio: z.number(),
    forceRatio: z.literal(1),
    accelerationRatio: z.number(),
  }),
  'force-lab': z.strictObject({
    firstMass: z.number(),
    secondMass: z.number(),
    distance: z.number(),
    force: z.number(),
    relativeForce: z.number(),
  }),
  'cannon-lab': z.discriminatedUnion('outcome', [
    z.strictObject({
      outcome: z.enum(['orbits', 'escapes']),
      speedKmPerSecond: z.number(),
      speedRatio: z.number(),
    }),
    z.strictObject({
      outcome: z.literal('returns'),
      apogeeAltitudeKm: z.number(),
      speedKmPerSecond: z.number(),
      speedRatio: z.number(),
    }),
    z.strictObject({
      outcome: z.literal('lands'),
      landingDistanceKm: z.number(),
      speedKmPerSecond: z.number(),
      speedRatio: z.number(),
    }),
  ]),
  'weight-elsewhere': z.strictObject({
    mass: z.number(),
    worlds: z
      .array(
        z.strictObject({
          id: z.enum(['earth', 'moon', 'mars', 'jupiter']),
          gravity: z.number(),
          weight: z.number(),
          feelsLikeKg: z.number(),
          fallSeconds: z.number(),
        }),
      )
      .max(4),
  }),
  'energy-lab': z.strictObject({
    speedKmPerSecond: z.number(),
    kineticMJPerKg: z.number(),
    potentialMJPerKg: z.number(),
    totalMJPerKg: z.number(),
    free: z.boolean(),
  }),
} as const

function clientToolResultSchema(call: ClientToolCall) {
  if (call.name === 'go_to_chapter') {
    return z.union([z.strictObject({ shown: ChapterIdSchema }), NOT_ON_THIS_PAGE_RESULT])
  }

  if (call.name === 'highlight') {
    return z.union([z.strictObject({ shown: HighlightTargetSchema }), NOT_ON_THIS_PAGE_RESULT])
  }

  if (call.name === 'open_orbit') return z.strictObject({ opened: z.enum(ORBIT_SLUGS) })

  if (call.name === 'present_quiz') {
    return z.strictObject({ shown: z.int().min(1).max(TUTOR_LIMITS.quizItems) })
  }

  if (call.name === 'set_lab') {
    return z.union([z.strictObject(LAB_STATES[call.input.labId].shape), NOT_ON_THIS_PAGE_RESULT])
  }

  return z.union([LAB_MEASUREMENTS[call.input.labId], NOT_ON_THIS_PAGE_RESULT])
}

export function isClientToolResult(call: ClientToolCall, content: string) {
  try {
    return clientToolResultSchema(call).safeParse(JSON.parse(content)).success
  } catch {
    return false
  }
}

const TextPartSchema = z.object({ type: z.literal('text'), text: z.string().max(TUTOR_LIMITS.text) })

const ToolUsePartSchema = ClientToolCallSchema.and(z.object({ type: z.literal('tool_use') }))

const ToolResultPartSchema = z.object({
  type: z.literal('tool_result'),
  toolUseId: ToolUseIdSchema,
  content: z.string().max(TUTOR_LIMITS.toolResult),
  isError: z.boolean().default(false),
})

export const TutorMessageSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('user'),
    content: z
      .array(z.union([TextPartSchema, ToolResultPartSchema]))
      .min(1)
      .max(TUTOR_LIMITS.contentParts),
  }),
  z.object({
    role: z.literal('assistant'),
    content: z
      .array(z.union([TextPartSchema, ToolUsePartSchema]))
      .min(1)
      .max(TUTOR_LIMITS.contentParts),
  }),
])

export const SealSchema = z
  .string()
  .regex(/^[\w-]{1,16}\.[\w-]{43}$/)
  .describe('Server signature of the conversation up to its last assistant message')

export const TurnRequestSchema = z.object({
  messages: z.array(TutorMessageSchema).min(1).max(TUTOR_LIMITS.messages),
  seal: SealSchema.optional(),
  context: PageContextSchema,
  profile: LearnerProfileSchema,
  locale: LocaleSchema,
})

export const ClassifyRequestSchema = z.object({
  concept: ConceptIdSchema,
  question: z.string().min(1).max(TUTOR_LIMITS.prompt),
  explanation: z.string().min(1).max(TUTOR_LIMITS.explanation),
  locale: LocaleSchema,
})

export const ClassificationSchema = z.object({
  label: ClassificationLabelSchema,
  feedback: z.string().min(1).max(TUTOR_LIMITS.feedback),
})

export const TURN_ERROR_CODES = [
  'rate_limited',
  'overloaded',
  'unauthorized',
  'bad_request',
  'unavailable',
  'failed',
] as const

export const TurnEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text-delta'), text: z.string() }),
  z.object({ type: z.literal('seal'), seal: SealSchema }),
  z.object({ type: z.literal('tool-calls'), calls: z.array(ClientToolCallSchema).min(1) }),
  z.object({
    type: z.literal('done'),
    reason: z.enum(['end_turn', 'max_tokens', 'refusal', 'max_iterations', 'off_topic']),
  }),
  z.object({ type: z.literal('error'), code: z.enum(TURN_ERROR_CODES) }),
])

export const TUTOR_ERROR_CODES = [
  ...TURN_ERROR_CODES,
  'quota_exhausted',
  'global_quota_exhausted',
  'not_configured',
  'tampered',
  'classification_failed',
  'too_large',
] as const

export const TutorErrorSchema = z.object({
  error: z.enum(TUTOR_ERROR_CODES),
  retryAfter: z.int().positive().optional().describe('Seconds until the visitor may try again'),
})

export const TutorQuotaSchema = z.object({
  limit: z.int().positive().describe('Tokens each visitor may spend per window'),
  used: z.int().nonnegative().describe('Tokens spent in the current window'),
  resetsAt: z.iso.datetime().nullable().describe('When the current window ends; null before the first message'),
})

export const TutorStatusSchema = z.object({
  ai: z
    .enum(['live', 'off'])
    .describe('Whether a real model answers, or the tutor only explains that it is not connected'),
  quota: TutorQuotaSchema.nullable().describe('The visitor token budget; null when limits are disabled in development'),
})

export type ConceptId = z.infer<typeof ConceptIdSchema>

export type ChapterId = z.infer<typeof ChapterIdSchema>

export type LabId = z.infer<typeof LabIdSchema>

export type SetLabInput = z.infer<typeof SetLabInputSchema>

export type LabState = z.infer<typeof LabStateSchema>

export type Misconception = z.infer<typeof MisconceptionSchema>

export type LearnerProfile = z.infer<typeof LearnerProfileSchema>

export type PageContext = z.infer<typeof PageContextSchema>

export type ClassificationLabel = z.infer<typeof ClassificationLabelSchema>

export type Classification = z.infer<typeof ClassificationSchema>

export type ClassifyRequest = z.infer<typeof ClassifyRequestSchema>

export type QuizItem = z.infer<typeof QuizItemSchema>

export type ClientToolCall = z.infer<typeof ClientToolCallSchema>

export type TutorMessage = z.infer<typeof TutorMessageSchema>

export type TurnRequest = z.infer<typeof TurnRequestSchema>

export type TurnEvent = z.infer<typeof TurnEventSchema>

export type TutorError = z.infer<typeof TutorErrorSchema>

export type TutorQuota = z.infer<typeof TutorQuotaSchema>

export type TutorStatus = z.infer<typeof TutorStatusSchema>

export type TurnErrorCode = (typeof TURN_ERROR_CODES)[number]

export function assistantMessage(text: string, calls: readonly ClientToolCall[]): TutorMessage | undefined {
  const content = [
    ...(text ? [{ type: 'text' as const, text }] : []),
    ...calls.map(call => ({ type: 'tool_use' as const, ...call })),
  ]

  return content.length > 0 ? TutorMessageSchema.parse({ role: 'assistant', content }) : undefined
}
