import { CONCEPT_IDS, MASTERED_AT } from '@gravitum/contracts/tutor'
import { useTranslations } from 'next-intl'

import type { TutorSnapshot } from '#/features/tutor/tutor-session.ts'

export function MasteryStrip({ mastery }: { mastery: TutorSnapshot['mastery'] }) {
  const t = useTranslations('tutor.mastery')
  const mastered = CONCEPT_IDS.filter(concept => (mastery[concept] ?? 0) >= MASTERED_AT).length

  if (Object.keys(mastery).length === 0) return null

  return (
    <details className="border-b border-border px-5 py-2 text-base">
      <summary className="min-h-8 cursor-pointer">{t('summary', { mastered, total: CONCEPT_IDS.length })}</summary>
      <ul className="mt-2 grid grid-cols-2 gap-x-5 gap-y-2">
        {CONCEPT_IDS.map(concept => (
          <li key={concept}>
            <label className="flex flex-col gap-1">
              <span>{t(`concepts.${concept}`)}</span>
              <meter
                min={0}
                max={1}
                high={MASTERED_AT}
                optimum={1}
                value={mastery[concept] ?? 0}
                className="tutor-quota h-1.5 w-full"
              />
            </label>
          </li>
        ))}
      </ul>
    </details>
  )
}
