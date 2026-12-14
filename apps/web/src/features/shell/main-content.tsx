import type { ComponentProps } from 'react'

import { MAIN_CONTENT_ID } from '#/features/shell/main-content-id.ts'

export function MainContent(props: Omit<ComponentProps<'main'>, 'id' | 'tabIndex'>) {
  return <main id={MAIN_CONTENT_ID} tabIndex={-1} {...props} />
}
