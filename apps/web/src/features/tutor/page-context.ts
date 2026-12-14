import { ChapterIdSchema, type LabState, type PageContext } from '@gravitum/contracts/tutor'
import { ORBIT_SLUGS } from '@gravitum/physics/orbits'
import { z } from 'zod'

import { isLabsPageActive, readLabState } from '#/features/labs/api.ts'

const OrbitPathSchema = z.templateLiteral(['/orbits/', z.enum(ORBIT_SLUGS)])

const READING_LINE = 0.4

function visibleChapter() {
  const chapters = document.querySelectorAll<HTMLElement>('[data-tutor-target^="chapter:"]')
  const line = window.innerHeight * READING_LINE
  let visible = 'chapter-1'

  for (const chapter of chapters) {
    if (chapter.getBoundingClientRect().top <= line) visible = chapter.id
  }

  return ChapterIdSchema.catch('chapter-1').parse(visible)
}

function labStates(): LabState[] {
  if (!isLabsPageActive()) return []

  return [
    { labId: 'mutual-pull', ...readLabState('mutual-pull') },
    { labId: 'force-lab', ...readLabState('force-lab') },
    { labId: 'cannon-lab', ...readLabState('cannon-lab') },
    { labId: 'weight-elsewhere', ...readLabState('weight-elsewhere') },
  ]
}

export function currentPageContext(pathname: string): PageContext {
  if (pathname === '/gravity') return { page: 'gravity', visibleChapterId: visibleChapter(), labs: labStates() }

  if (pathname === '/orbits' || pathname === '/orbits/explorer') return { page: 'three-body' }

  if (pathname === '/bibliography') return { page: 'bibliography' }

  const orbit = OrbitPathSchema.safeParse(pathname)

  if (orbit.success) return { page: 'orbit', slug: z.enum(ORBIT_SLUGS).parse(orbit.data.slice('/orbits/'.length)) }

  return { page: 'home' }
}
