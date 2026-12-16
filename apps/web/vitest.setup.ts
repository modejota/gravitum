import '@testing-library/jest-dom/vitest'
import { TextDecoderStream, TransformStream } from 'node:stream/web'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

Object.assign(globalThis, { TextDecoderStream, TransformStream })

afterEach(() => cleanup())
