import { isIPv6 } from 'node:net'

const IPV6_GROUPS = 8

const PREFIX_BITS = 56

const GROUP_BITS = 16

const MAPPED_PREFIX = [0, 0, 0, 0, 0, 0xffff]

function expandedGroups(address: string) {
  const [bare = ''] = address.split('%')
  const embedded = /(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(bare)

  const text = embedded
    ? `${bare.slice(0, embedded.index)}${((Number(embedded[1]) << 8) | Number(embedded[2])).toString(16)}:${((Number(embedded[3]) << 8) | Number(embedded[4])).toString(16)}`
    : bare

  const [head = '', tail] = text.split('::')
  const leading = head ? head.split(':') : []
  const trailing = tail ? tail.split(':') : []

  const zeros =
    tail === undefined ? [] : Array.from({ length: IPV6_GROUPS - leading.length - trailing.length }, () => '0')

  return [...leading, ...zeros, ...trailing].map(group => Number.parseInt(group, 16))
}

export function visitorKey(address: string) {
  if (!isIPv6(address)) return address

  const groups = expandedGroups(address)

  if (MAPPED_PREFIX.every((group, index) => groups[index] === group)) {
    const [high = 0, low = 0] = groups.slice(6)

    return `${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`
  }

  const wholeGroups = Math.floor(PREFIX_BITS / GROUP_BITS)
  const partialBits = PREFIX_BITS % GROUP_BITS
  const partialMask = (0xffff << (GROUP_BITS - partialBits)) & 0xffff
  const partial = (groups[wholeGroups] ?? 0) & partialMask

  return `${[...groups.slice(0, wholeGroups), partial].map(group => group.toString(16)).join(':')}::/${PREFIX_BITS}`
}
