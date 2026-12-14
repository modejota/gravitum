import 'react'

declare module 'react' {
  interface CSSProperties {
    '--fall'?: string
    '--fall-x'?: string
    '--fall-y'?: string
    '--requested-duration'?: string
  }
}
