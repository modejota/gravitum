'use client'

import type { LabId } from '@gravitum/contracts/tutor'
import { useTranslations } from 'next-intl'
import { useRef, useState, type ReactNode } from 'react'

import { ChoiceGroup } from '#/features/book/choice-group.tsx'
import { useLabPrediction, useLabRevealed } from '#/features/labs/labs-context.ts'
import type { PredictionText } from '#/features/labs/prediction.ts'

export function PredictionPrompt({ labId }: { labId: LabId }) {
  const t = useTranslations('labs.prediction')
  const { prediction, text, resolution, revealed, log, commit } = useLabPrediction(labId)
  const verdictRef = useRef<HTMLOutputElement>(null)

  if (!prediction || !text) return null

  return (
    <section aria-label={`${t('label')}: ${text.prompt}`} className="flex flex-col gap-4 border border-ink/40 p-5">
      {!revealed && (
        <PredictionForm
          key={prediction.key}
          labId={labId}
          text={text}
          onCommit={value => {
            commit(value)
            verdictRef.current?.focus()
          }}
        />
      )}
      <output ref={verdictRef} tabIndex={-1} className="flex flex-col gap-2 outline-offset-4">
        {resolution?.correct !== undefined && revealed && (
          <Verdict correct={resolution.correct} explanation={text.explanation} asked={log.asked} right={log.right} />
        )}
      </output>
    </section>
  )
}

export function Concealed({ labId, cue = false, children }: { labId: LabId; cue?: boolean; children: ReactNode }) {
  const t = useTranslations('labs.prediction')
  const revealed = useLabRevealed(labId)

  return (
    <div className="relative">
      <div
        inert={!revealed}
        className={
          revealed ? 'transition-[filter] duration-300' : 'blur-md transition-[filter] duration-300 select-none'
        }
      >
        {children}
      </div>
      {!revealed && cue && (
        <p
          aria-hidden
          className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center font-heading text-xl text-balance"
        >
          {t('concealedCue')}
        </p>
      )}
    </div>
  )
}

type PredictionFormProps = {
  labId: LabId
  text: PredictionText
  onCommit: (value: string) => void
}

function PredictionForm({ labId, text, onCommit }: PredictionFormProps) {
  const t = useTranslations('labs.prediction')
  const [pick, setPick] = useState<string>()

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={event => {
        event.preventDefault()

        if (pick !== undefined) onCommit(pick)
      }}
    >
      <p className="font-heading text-rubric">{t('heading')}</p>
      <ChoiceGroup
        legend={text.prompt}
        name={`prediction-${labId}`}
        choices={text.choices}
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
  )
}

type VerdictProps = { correct: boolean; explanation: string; asked: number; right: number }

function Verdict({ correct, explanation, asked, right }: VerdictProps) {
  const t = useTranslations('labs.prediction')

  return (
    <>
      <p className="font-heading text-xl">{correct ? t('correct') : t('incorrect')}</p>
      <p className="text-lg leading-relaxed">{explanation}</p>
      <p className="text-base text-muted-foreground italic">{t('tally', { asked, right })}</p>
    </>
  )
}
