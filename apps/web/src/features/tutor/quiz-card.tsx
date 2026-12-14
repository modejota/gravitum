'use client'

import { LocaleSchema, type Locale } from '@gravitum/contracts/locale'
import {
  MisconceptionSchema,
  TUTOR_LIMITS,
  type Misconception,
  type QuizItem,
  type SetLabInput,
} from '@gravitum/contracts/tutor'
import { useLocale, useTranslations } from 'next-intl'
import { useState, type SubmitEvent } from 'react'

import { usePredictionVoice } from '#/features/labs/labs-context.ts'
import { tryInLab } from '#/features/tutor/client-tools.ts'
import { predictionFor } from '#/features/tutor/predictions.ts'
import { conceptsOf, expectedAnswer, isCorrect, parseAnswer, type NumericItem } from '#/features/tutor/quiz-answers.ts'
import { classifyExplanation } from '#/features/tutor/turn-stream.ts'
import { useTutorControls } from '#/features/tutor/tutor-context.ts'
import { formatQuantity } from '#/lib/format.ts'

type Verdict = {
  readonly correct: boolean | undefined
  readonly feedback: string
  readonly misconception?: Misconception | undefined
}

const FIELD = 'w-full border border-input bg-paper px-3 py-2 text-base'

const ACTION = 'inline-flex min-h-10 items-center self-start bg-ink px-4 text-base text-paper hover:bg-rubric'

export function QuizCard({ items }: { items: readonly QuizItem[] }) {
  const t = useTranslations('tutor.quiz')

  return (
    <section aria-label={t('label')} className="flex flex-col gap-4 border border-ink/40 bg-plate p-4">
      <h3 className="font-heading text-xl text-rubric">{t('title')}</h3>
      <ol className="flex flex-col gap-5">
        {items.map(item => (
          <li key={item.prompt}>
            <QuizQuestion item={item} />
          </li>
        ))}
      </ol>
    </section>
  )
}

function QuizQuestion({ item }: { item: QuizItem }) {
  const { session } = useTutorControls()
  const [verdict, setVerdict] = useState<Verdict>()

  const settle = (next: Verdict) => {
    setVerdict(next)

    if (next.correct === undefined) return

    for (const concept of conceptsOf(item)) session.recordAnswer(concept, next.correct, next.misconception)
  }

  return (
    <div className="flex flex-col gap-3">
      <fieldset disabled={verdict !== undefined} className="flex flex-col gap-3">
        <legend className="mb-2 text-lg leading-snug">{item.prompt}</legend>
        <QuizAnswer item={item} onSettle={settle} />
        {verdict && <VerdictNote verdict={verdict} />}
      </fieldset>
      {verdict && item.type === 'predict' && <LabFollowUp lab={item.lab} />}
    </div>
  )
}

function QuizAnswer({ item, onSettle }: { item: QuizItem; onSettle: (verdict: Verdict) => void }) {
  const t = useTranslations('tutor.quiz')

  if (item.type === 'ratio' || item.type === 'numeric') return <NumericAnswer item={item} onSettle={onSettle} />

  if (item.type === 'explain') return <ExplainAnswer item={item} onSettle={onSettle} />

  if (item.type === 'predict') return <PredictAnswer item={item} onSettle={onSettle} />

  const answer = item.choices[item.correctIndex] ?? ''

  return (
    <Choices
      choices={item.choices}
      onChoose={index => onSettle({ correct: index === item.correctIndex, feedback: t('answerIs', { answer }) })}
    />
  )
}

type PredictItem = Extract<QuizItem, { type: 'predict' }>

function PredictAnswer({ item, onSettle }: { item: PredictItem; onSettle: (verdict: Verdict) => void }) {
  const t = useTranslations('tutor.quiz')
  const voice = usePredictionVoice()
  const prediction = predictionFor(item.lab, voice)

  if (!prediction) return <p className="text-base">{t('nothingToPredict')}</p>

  return (
    <>
      <p className="text-base italic">{prediction.question}</p>
      <Choices
        choices={prediction.choices}
        onChoose={index => onSettle({ correct: index === prediction.correctIndex, feedback: prediction.explanation })}
      />
    </>
  )
}

function LabFollowUp({ lab }: { lab: SetLabInput }) {
  const t = useTranslations('tutor.quiz')
  const [missing, setMissing] = useState(false)

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => setMissing(!tryInLab(lab))} className={ACTION}>
        {t('tryInLab')}
      </button>
      {missing && <p className="text-base">{t('openBook')}</p>}
    </div>
  )
}

function Choices({ choices, onChoose }: { choices: readonly string[]; onChoose: (index: number) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {choices.map((choice, index) => (
        <button
          key={choice}
          type="button"
          onClick={() => onChoose(index)}
          className="min-h-10 border border-ink/40 bg-paper px-3 py-2 text-left text-base hover:border-ink hover:bg-paper/60 disabled:opacity-70"
        >
          {choice}
        </button>
      ))}
    </div>
  )
}

function NumericAnswer({ item, onSettle }: { item: NumericItem; onSettle: (verdict: Verdict) => void }) {
  const t = useTranslations('tutor.quiz')
  const locale = LocaleSchema.parse(useLocale())
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const unit = item.type === 'ratio' ? t('timesUnit') : 'N'

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const answer = parseAnswer(text, locale)

    if (answer === undefined) {
      setProblem(t('notANumber'))

      return
    }

    onSettle({
      correct: isCorrect(item, answer),
      feedback: t('newtonSays', { value: formatQuantity(expectedAnswer(item), 3, locale), unit }),
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-base">
        <span className="sr-only">{t('yourAnswer')}</span>
        <input
          value={text}
          onChange={event => setText(event.target.value)}
          inputMode="decimal"
          autoComplete="off"
          className={FIELD}
        />
        <span className="shrink-0 italic">{unit}</span>
      </label>
      {problem && <p className="text-base text-rubric">{problem}</p>}
      <button type="submit" className={ACTION}>
        {t('check')}
      </button>
    </form>
  )
}

type ExplainItem = Extract<QuizItem, { type: 'explain' }>

async function reviewExplanation(
  item: ExplainItem,
  explanation: string,
  locale: Locale,
  unreviewed: string,
): Promise<Verdict> {
  const result = await classifyExplanation({
    concept: item.concept,
    question: item.prompt,
    explanation,
    locale,
  }).catch(() => undefined)

  return result
    ? {
        correct: result.label === 'correct',
        feedback: result.feedback,
        misconception: MisconceptionSchema.safeParse(result.label).data,
      }
    : { correct: undefined, feedback: unreviewed }
}

function ExplainAnswer({ item, onSettle }: { item: ExplainItem; onSettle: (verdict: Verdict) => void }) {
  const t = useTranslations('tutor.quiz')
  const locale = LocaleSchema.parse(useLocale())
  const [explanation, setExplanation] = useState('')
  const [pending, setPending] = useState(false)

  const review = () => {
    setPending(true)
    void reviewExplanation(item, explanation, locale, t('unreviewed'))
      .then(onSettle)
      .finally(() => setPending(false))
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (explanation.trim()) review()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-base">
        {t('explainInYourWords')}
        <textarea
          value={explanation}
          onChange={event => setExplanation(event.target.value)}
          rows={3}
          maxLength={TUTOR_LIMITS.explanation}
          className={FIELD}
        />
      </label>
      <button type="submit" disabled={pending} className={ACTION}>
        {pending ? t('reviewing') : t('send')}
      </button>
    </form>
  )
}

function VerdictNote({ verdict }: { verdict: Verdict }) {
  const t = useTranslations('tutor.quiz')

  return (
    <output className="block text-base leading-snug">
      {verdict.correct === true && <strong>{t('correct')} </strong>}
      {verdict.correct === false && <strong className="text-rubric">{t('incorrect')} </strong>}
      {verdict.feedback}
    </output>
  )
}
