'use client'

import type { OrbitSlug, Stability } from '@gravitum/physics/orbits'
import { useTranslations } from 'next-intl'
import { useMemo, useRef, useState, type ReactNode } from 'react'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { setPredictionsEnabled, usePredictionsEnabled } from '#/features/shell/predictions-preference.ts'

const GUESSES = ['holds', 'lost'] as const

type Guess = (typeof GUESSES)[number]

function focusOnMount(node: HTMLElement | null) {
  node?.focus()
}

type NudgePredictionProps = { slug: OrbitSlug; stability: Stability; children: ReactNode }

export function NudgePrediction({ slug, stability, children }: NudgePredictionProps) {
  const t = useTranslations('threeBody.predict')
  const orbitText = useTranslations('orbits')
  const enabled = usePredictionsEnabled()
  const [pick, setPick] = useState<Guess>()
  const [guess, setGuess] = useState<Guess>()
  const [invited, setInvited] = useState(false)
  const verdictRef = useRef<HTMLOutputElement>(null)
  const name = orbitText(`${slug}.name`)
  const concealed = enabled && guess === undefined
  const choices = useMemo(() => GUESSES.map(value => ({ value, label: t(`choices.${value}`) })), [t])

  return (
    <div className="flex flex-col gap-8">
      {!enabled && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-lg">
          <p>{t('invite')}</p>
          <button
            type="button"
            onClick={() => {
              setInvited(true)
              setPredictionsEnabled(true)
            }}
            className="inline-flex min-h-11 items-center border border-ink px-5 text-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper"
          >
            {t('start')}
          </button>
        </div>
      )}
      {enabled && (
        <section
          ref={invited ? focusOnMount : undefined}
          tabIndex={-1}
          aria-label={`${t('label')}: ${t('prompt', { name })}`}
          className="flex max-w-[62ch] flex-col gap-4 border border-ink/40 p-5 outline-offset-4"
        >
          {guess === undefined && (
            <form
              className="flex flex-col gap-4"
              onSubmit={event => {
                event.preventDefault()
                setGuess(pick)
                verdictRef.current?.focus()
              }}
            >
              <p className="font-heading text-rubric">{t('heading')}</p>
              <ChoiceGroup
                legend={t('prompt', { name })}
                name="nudge-prediction"
                choices={choices}
                value={pick}
                onChange={setPick}
              />
              <button
                type="submit"
                disabled={pick === undefined}
                className="inline-flex min-h-11 items-center self-start bg-ink px-5 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric disabled:opacity-50"
              >
                {t('check')}
              </button>
            </form>
          )}
          <output ref={verdictRef} tabIndex={-1} className="flex flex-col gap-2 outline-offset-4">
            {guess !== undefined && (
              <>
                <p className="font-heading text-xl">
                  {(guess === 'holds') === (stability === 'stable') ? t('correct') : t('incorrect')}
                </p>
                <p className="text-lg leading-relaxed">{t(`explanation.${stability}`, { name })}</p>
              </>
            )}
          </output>
        </section>
      )}
      <div
        inert={concealed}
        className={
          concealed ? 'blur-md transition-[filter] duration-300 select-none' : 'transition-[filter] duration-300'
        }
      >
        {children}
      </div>
    </div>
  )
}
