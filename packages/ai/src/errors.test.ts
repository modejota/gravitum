import {
  APIConnectionError,
  APIError,
  AuthenticationError,
  BadRequestError,
  InternalServerError,
  OverloadedError,
  PermissionDeniedError,
  RateLimitError,
} from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'

import { describeModelError } from '#/errors.ts'

function failure(status: number) {
  return APIError.generate(status, { type: 'error' }, 'boom', new Headers())
}

describe('describeModelError', () => {
  it.each([
    [429, RateLimitError, 'rate_limited'],
    [529, OverloadedError, 'overloaded'],
    [401, AuthenticationError, 'unauthorized'],
    [403, PermissionDeniedError, 'unauthorized'],
    [400, BadRequestError, 'bad_request'],
    [500, InternalServerError, 'unavailable'],
  ] as const)('GIVEN a provider answer %d, WHEN it is described, THEN it is %s', (status, kind, code) => {
    const error = failure(status)

    expect(error).toBeInstanceOf(kind)
    expect(describeModelError(error)).toEqual({ code })
  })

  it('GIVEN a connection that never reached the provider, WHEN it is described, THEN the service is unavailable', () => {
    expect(describeModelError(new APIConnectionError({ message: 'offline' }))).toEqual({ code: 'unavailable' })
  })

  it('GIVEN anything else, WHEN it is described, THEN it is a plain failure that leaks nothing', () => {
    expect(describeModelError(new Error('secret detail'))).toEqual({ code: 'failed' })
  })
})
