import {
  APIConnectionError,
  AuthenticationError,
  BadRequestError,
  InternalServerError,
  OverloadedError,
  PermissionDeniedError,
  RateLimitError,
} from '@anthropic-ai/sdk'
import type { TurnErrorCode } from '@gravitum/contracts/tutor'

import { ModelTimeoutError } from '#/deadlines.ts'

function errorCode(error: unknown): TurnErrorCode {
  if (error instanceof RateLimitError) return 'rate_limited'

  if (error instanceof OverloadedError) return 'overloaded'

  if (error instanceof AuthenticationError) return 'unauthorized'

  if (error instanceof PermissionDeniedError) return 'unauthorized'

  if (error instanceof BadRequestError) return 'bad_request'

  if (error instanceof ModelTimeoutError) return 'unavailable'

  if (error instanceof APIConnectionError) return 'unavailable'

  if (error instanceof InternalServerError) return 'unavailable'

  return 'failed'
}

export function describeModelError(error: unknown) {
  return { code: errorCode(error) }
}
