'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { activateLabsStore } from '#/features/labs/api.ts'
import { LabsContext } from '#/features/labs/labs-context.ts'
import { createLabsStore } from '#/features/labs/store.ts'

export function LabsProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createLabsStore)

  useEffect(() => activateLabsStore(store), [store])

  return <LabsContext value={store}>{children}</LabsContext>
}
