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

export function modelErrorCode(error: unknown): TurnErrorCode {
  if (error instanceof RateLimitError) return 'rate_limited'

  if (error instanceof OverloadedError) return 'overloaded'

  if (error instanceof AuthenticationError || error instanceof PermissionDeniedError) return 'unauthorized'

  if (error instanceof BadRequestError) return 'bad_request'

  if (
    error instanceof ModelTimeoutError ||
    error instanceof APIConnectionError ||
    error instanceof InternalServerError
  ) {
    return 'unavailable'
  }

  return 'failed'
}
