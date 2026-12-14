'use client'

import { useTranslations } from 'next-intl'
import { Component, type ReactNode } from 'react'

type BoundaryProps = {
  readonly message: string
  readonly children: ReactNode
}

type BoundaryState = {
  readonly failed: boolean
}

class StageBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  override render() {
    if (this.state.failed) {
      return (
        <output className="plate-mark flex size-full min-h-48 items-center justify-center p-6 text-center text-lg text-muted-foreground italic">
          <span className="max-w-[40ch]">{this.props.message}</span>
        </output>
      )
    }

    return this.props.children
  }
}

export function StageFallback({ children }: { readonly children: ReactNode }) {
  const t = useTranslations('shell')

  return <StageBoundary message={t('stageUnavailable')}>{children}</StageBoundary>
}
