export { classifyExplanation, ClassificationFailedError } from '#/classify.ts'

export { describeModelError } from '#/errors.ts'

export {
  createModelClient,
  createModelPort,
  isModelConfigured,
  modelFor,
  providerProfile,
  type AiConfig,
  type ModelPort,
  type ModelPurpose,
  type ModelReply,
  type ModelRequest,
  type ModelStream,
  type ProviderProfile,
  type TokenUsage,
} from '#/model.ts'

export { TUTOR_PROMPT_VERSION } from '#/prompt.ts'

export { continuesToolRound, OFF_TOPIC_REPLY } from '#/scope.ts'

export { runTutorTurn } from '#/turn.ts'

export { nextStep, REVIEW_BELOW, type NextStep } from '#/adaptation.ts'
