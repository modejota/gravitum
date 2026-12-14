import { describe, expect, it } from 'vitest'

import { pathnameWithoutLocale } from '#/i18n/pathname.ts'

describe('pathnameWithoutLocale', () => {
  it.each([
    ['/en', '/'],
    ['/es/gravity', '/gravity'],
    ['/en/orbits/figure-eight', '/orbits/figure-eight'],
    ['/espacio', '/espacio'],
  ])('GIVEN the path %s, WHEN removing the locale, THEN it is %s', (pathname, expected) => {
    expect(pathnameWithoutLocale(pathname)).toBe(expected)
  })
})
