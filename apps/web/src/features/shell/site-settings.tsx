'use client'

import { LocaleSchema, LOCALES } from '@gravitum/contracts/locale'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@gravitum/ui/components/popover'
import { RadioGroup, RadioGroupItem } from '@gravitum/ui/components/radio-group'
import { Switch } from '@gravitum/ui/components/switch'
import { useLocale, useTranslations } from 'next-intl'
import { useId } from 'react'

import { setPredictionsEnabled, usePredictionsEnabled } from '#/features/shell/predictions-preference.ts'
import { useRouter } from '#/i18n/navigation.ts'
import { pathnameWithoutLocale } from '#/i18n/pathname.ts'

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M10.3 3h3.4l.5 2.6a7.5 7.5 0 0 1 1.8 1l2.5-.9 1.7 3-2 1.7a7.6 7.6 0 0 1 0 2.1l2 1.7-1.7 3-2.5-.9a7.5 7.5 0 0 1-1.8 1L13.7 21h-3.4l-.5-2.6a7.5 7.5 0 0 1-1.8-1l-2.5.9-1.7-3 2-1.7a7.6 7.6 0 0 1 0-2.1l-2-1.7 1.7-3 2.5.9a7.5 7.5 0 0 1 1.8-1z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function SiteSettings() {
  const t = useTranslations('shell.settings')
  const locale = useLocale()
  const router = useRouter()
  const legendId = useId()
  const predictionsId = useId()
  const predictions = usePredictionsEnabled()

  const choose = (value: unknown) => {
    const next = LocaleSchema.safeParse(value)

    if (next.success) {
      router.replace(`${pathnameWithoutLocale(window.location.pathname)}${window.location.search}`, {
        locale: next.data,
      })
    }
  }

  return (
    <Popover>
      <PopoverTrigger
        aria-label={t('open')}
        className="inline-flex size-9 items-center justify-center self-center text-ink/70 hover:text-rubric focus-visible:text-rubric"
      >
        <SettingsIcon className="size-5" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 gap-3 border border-ink/40 p-4 text-base">
        <PopoverTitle className="font-heading text-lg tracking-[0.12em] uppercase">{t('title')}</PopoverTitle>
        <span id={legendId} className="italic">
          {t('language')}
        </span>
        <RadioGroup value={locale} onValueChange={choose} aria-labelledby={legendId} className="gap-1">
          {LOCALES.map(code => (
            <label key={code} lang={code} className="flex min-h-10 cursor-pointer items-center gap-3 text-lg">
              <RadioGroupItem value={code} />
              {t(`languages.${code}`)}
            </label>
          ))}
        </RadioGroup>
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span id={predictionsId} className="italic">
            {t('predictions')}
          </span>
          <Switch checked={predictions} onCheckedChange={setPredictionsEnabled} aria-labelledby={predictionsId} />
        </div>
        <p className="text-sm text-muted-foreground">{t('predictionsHint')}</p>
      </PopoverContent>
    </Popover>
  )
}
