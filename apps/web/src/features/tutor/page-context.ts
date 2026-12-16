import { ChapterIdSchema, type PageContext } from '@gravitum/contracts/tutor'
import { ORBIT_SLUGS } from '@gravitum/physics/orbits'
import { z } from 'zod'

import { readAllLabStates } from '#/features/labs/api.ts'
import { APP_ROUTES } from '#/i18n/routes.ts'

const ORBIT_PREFIX = `${APP_ROUTES.orbits}/`

const OrbitSlugSchema = z.enum(ORBIT_SLUGS)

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

export function currentPageContext(pathname: string): PageContext {
  if (pathname === APP_ROUTES.gravity) {
    return { page: 'gravity', visibleChapterId: visibleChapter(), labs: readAllLabStates() }
  }

  if (pathname === APP_ROUTES.orbits || pathname === APP_ROUTES.explorer) return { page: 'three-body' }

  if (pathname === APP_ROUTES.bibliography) return { page: 'bibliography' }

  if (pathname.startsWith(ORBIT_PREFIX)) {
    const slug = OrbitSlugSchema.safeParse(pathname.slice(ORBIT_PREFIX.length))

    if (slug.success) return { page: 'orbit', slug: slug.data }
  }

  return { page: 'home' }
}
