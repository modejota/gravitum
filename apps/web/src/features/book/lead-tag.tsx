import type { ReactNode } from 'react'

export const LEAD_TAG = {
  lead: (chunks: ReactNode) => <span className="font-heading text-rubric">{chunks}</span>,
}
