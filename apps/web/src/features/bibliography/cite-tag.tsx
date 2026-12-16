import { Cite } from '#/features/bibliography/citations.tsx'
import type { SourceId } from '#/features/bibliography/sources.ts'

export function citeTag(sources: readonly SourceId[], ...ids: readonly SourceId[]) {
  return function SourceCitation() {
    return <Cite sources={sources} ids={ids} />
  }
}
