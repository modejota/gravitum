import type { TutorError } from '@gravitum/contracts/tutor'
import { useTranslations } from 'next-intl'

export function FailureMessage({ failure }: { failure: TutorError }) {
  const t = useTranslations('errors')

  if (failure.error === 'rate_limited' && failure.retryAfter)
    return t('rate_limited_wait', { seconds: failure.retryAfter })

  return t(failure.error)
}
