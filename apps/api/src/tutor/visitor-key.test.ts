import { describe, expect, it } from 'vitest'

import { visitorKey } from '#/tutor/visitor-key.ts'

describe('visitorKey', () => {
  it.each([
    ['an IPv4 address', '203.0.113.7', '203.0.113.7'],
    ['an IPv4-mapped IPv6 address', '::ffff:203.0.113.7', '203.0.113.7'],
    ['an IPv4-mapped IPv6 address in hex', '::ffff:cb00:7107', '203.0.113.7'],
    ['an IPv6 address', '2001:db8:aaaa:bbcc:1:2:3:4', '2001:db8:aaaa:bb00::/56'],
    ['a compressed IPv6 address', '2001:db8:aaaa:bbcc::1', '2001:db8:aaaa:bb00::/56'],
    ['an IPv6 address with a short prefix', '2001:db8::1', '2001:db8:0:0::/56'],
    ['the IPv6 loopback', '::1', '0:0:0:0::/56'],
    ['an IPv6 address with a zone', 'fe80::1%eth0', 'fe80:0:0:0::/56'],
  ])('GIVEN %s, WHEN keyed, THEN the visitor is %s', (_scenario, address, expected) => {
    expect(visitorKey(address)).toBe(expected)
  })

  it('GIVEN addresses in one /56 but different /64 networks, WHEN keyed, THEN they are the same visitor', () => {
    expect(visitorKey('2001:db8:1:200::1')).toBe(visitorKey('2001:db8:1:2ff:ffff:ffff:ffff:ffff'))
    expect(visitorKey('2001:db8:1:2a::1')).toBe(visitorKey('2001:db8:1:2b::1'))
  })

  it('GIVEN addresses on either side of a /56 boundary, WHEN keyed, THEN they are different visitors', () => {
    expect(visitorKey('2001:db8:1:2ff::1')).not.toBe(visitorKey('2001:db8:1:300::1'))
    expect(visitorKey('2001:db8:1:1ff::1')).not.toBe(visitorKey('2001:db8:1:200::1'))
  })

  it('GIVEN addresses in different /48 networks, WHEN keyed, THEN they are different visitors', () => {
    expect(visitorKey('2001:db8:1:2::1')).not.toBe(visitorKey('2001:db8:2:2::1'))
  })
})
