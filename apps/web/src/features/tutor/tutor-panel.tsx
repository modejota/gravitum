'use client'

import { TUTOR_LIMITS, type TutorMessage } from '@gravitum/contracts/tutor'
import { Button } from '@gravitum/ui/components/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@gravitum/ui/components/tooltip'
import { useFormatter, useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type SubmitEvent } from 'react'
import Markdown from 'react-markdown'

import { ConversationHistoryList } from '#/features/tutor/conversation-history-list.tsx'
import { FailureMessage } from '#/features/tutor/failure-message.tsx'
import { MasteryStrip } from '#/features/tutor/mastery-strip.tsx'
import { offlineQuizItems, offlineQuizKeyFor } from '#/features/tutor/offline-quizzes.ts'
import { currentPageContext } from '#/features/tutor/page-context.ts'
import { QuizCard } from '#/features/tutor/quiz-card.tsx'
import { useTutor } from '#/features/tutor/tutor-context.ts'
import { actionLabel, suggestionsFor } from '#/features/tutor/tutor-labels.ts'
import type { QuotaUsage } from '#/features/tutor/tutor-session.ts'
import { usePathname } from '#/i18n/navigation.ts'

const TOOLBAR_BUTTON_CLASS =
  'h-11 min-w-11 rounded-none border-ink/40 bg-transparent px-3 text-base text-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper sm:h-10 sm:min-w-10 disabled:opacity-40'

const UNSAFE_ELEMENTS = ['img', 'a']

const MESSAGE_KEYS = new WeakMap<TutorMessage, string>()

function keyOf(message: TutorMessage) {
  const known = MESSAGE_KEYS.get(message)

  if (known) return known

  const created = crypto.randomUUID()

  MESSAGE_KEYS.set(message, created)

  return created
}

export function TutorPanel() {
  const t = useTranslations('tutor.panel')
  const { session, snapshot, hide } = useTutor()
  const titleId = useId()
  const busy = snapshot.status.kind === 'thinking' || snapshot.status.kind === 'acting'
  const logRef = useRef<HTMLDivElement>(null)
  const [browsingHistory, setBrowsingHistory] = useState(false)

  const { messages, draft } = snapshot

  useEffect(() => {
    if (messages.length === 0 && !draft) return

    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [messages, draft])

  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') hide()
    }

    window.addEventListener('keydown', closeOnEscape)

    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [hide])

  return (
    <aside
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[78dvh] flex-col border-t-[3px] border-double border-ink/60 bg-paper shadow-[0_-12px_40px_-16px_rgb(28_25_21/0.5)] lg:inset-y-0 lg:right-0 lg:left-auto lg:h-auto lg:w-[min(34rem,40vw)] lg:border-t-0 lg:border-l-[3px] lg:shadow-[-12px_0_40px_-16px_rgb(28_25_21/0.5)] xl:shadow-none"
    >
      <header className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-heading text-2xl tracking-[0.12em] whitespace-nowrap uppercase">
            {t('title')}
          </h2>
          <Tooltip>
            <TooltipTrigger
              render={props => <CloseButton {...props} onClick={hide} label={t('close')} />}
            ></TooltipTrigger>
            <TooltipContent>{t('close')}</TooltipContent>
          </Tooltip>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={() => setBrowsingHistory(browsing => !browsing)}
            aria-pressed={browsingHistory}
            className={`${TOOLBAR_BUTTON_CLASS} w-full aria-pressed:bg-ink aria-pressed:text-paper`}
          >
            {t('history.open')}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setBrowsingHistory(false)
              session.reset()
            }}
            disabled={snapshot.messages.length === 0}
            className={`${TOOLBAR_BUTTON_CLASS} w-full`}
          >
            {t('newConversation')}
          </Button>
        </div>
      </header>

      {browsingHistory ? (
        <ConversationHistoryList onReopen={() => setBrowsingHistory(false)} />
      ) : (
        <>
          {snapshot.ai === 'off' && <NoAiNotice />}

          <MasteryStrip mastery={snapshot.mastery} />

          <div
            ref={logRef}
            role="log"
            aria-label={t('log')}
            aria-busy={busy}
            className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-5 sm:px-5"
          >
            {snapshot.messages.length === 0 && snapshot.ai !== 'off' && (
              <Welcome onAsk={text => void session.ask(text)} />
            )}
            {snapshot.messages.map(message => (
              <Message key={keyOf(message)} message={message} />
            ))}
            {snapshot.ai === 'off' && <OfflinePractice />}
            {snapshot.draft && <AssistantText text={snapshot.draft} />}
            {snapshot.status.kind === 'failed' && (
              <p role="alert" className="border-l-2 border-rubric pl-3 text-base text-rubric">
                <FailureMessage failure={snapshot.status.error} />
              </p>
            )}
          </div>

          <footer className="flex flex-col gap-3 border-t border-border px-4 pt-3 pb-4 sm:px-5">
            <output className="min-h-6 text-base text-muted-foreground italic">
              {snapshot.status.kind === 'thinking' && t('thinking')}
              {snapshot.status.kind === 'acting' && t('acting')}
            </output>
            <QuestionForm busy={busy} onAsk={text => void session.ask(text)} onStop={() => session.stop()} />
            {snapshot.quota && <QuotaMeter quota={snapshot.quota} />}
          </footer>
        </>
      )}
    </aside>
  )
}

function CloseButton({ label, ...props }: ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      {...props}
      variant="outline"
      size="icon"
      aria-label={label}
      aria-keyshortcuts="Escape"
      className={TOOLBAR_BUTTON_CLASS}
    >
      <CloseIcon className="size-4" />
    </Button>
  )
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <path d="M3 3l10 10M13 3L3 13" />
    </svg>
  )
}

function NoAiNotice() {
  const t = useTranslations('tutor.panel.noAi')

  return (
    <section
      aria-label={t('title')}
      className="flex flex-col gap-1 border-b-2 border-rubric bg-rubric/10 px-5 py-3 text-base leading-snug"
    >
      <p className="font-heading text-lg tracking-[0.08em] text-rubric uppercase">{t('title')}</p>
      <p>{t('body')}</p>
    </section>
  )
}

function OfflinePractice() {
  const t = useTranslations('tutor.panel')
  const quizzes = useTranslations('quizzes')
  const { practice, practise } = useTutor()
  const pathname = usePathname()
  const pageKey = offlineQuizKeyFor(currentPageContext(pathname))
  const items = practice ? offlineQuizItems(practice, quizzes) : undefined

  if (items) return <QuizCard key={practice} items={items} />

  if (!pageKey || !offlineQuizItems(pageKey, quizzes)) return null

  return (
    <button
      type="button"
      onClick={() => practise(pageKey, '')}
      className="min-h-10 self-start border border-ink/40 px-4 py-2 text-base hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper"
    >
      {t('practiceThisPage')}
    </button>
  )
}

function Welcome({ onAsk }: { onAsk: (text: string) => void }) {
  const t = useTranslations('tutor')
  const orbits = useTranslations('orbits')
  const pathname = usePathname()
  const suggestions = suggestionsFor(pathname, currentPageContext(pathname), t, orbits)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-lg leading-relaxed">{t('panel.welcome')}</p>
      <ul className="flex flex-col gap-2">
        {suggestions.map(suggestion => (
          <li key={suggestion}>
            <button
              type="button"
              onClick={() => onAsk(suggestion)}
              className="min-h-10 w-full border border-ink/30 px-3 py-2 text-left text-base italic hover:border-ink hover:bg-plate"
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Message({ message }: { message: TutorMessage }) {
  const t = useTranslations('tutor')
  const orbits = useTranslations('orbits')
  const chapters = useTranslations('chapters')

  if (message.role === 'user') {
    const text = message.content.flatMap(part => (part.type === 'text' ? [part.text] : []))

    if (text.length === 0) return null

    return (
      <p className="max-w-[85%] self-end bg-plate px-4 py-2.5 text-lg leading-snug whitespace-pre-wrap">
        <span className="sr-only">{t('panel.you')} </span>
        {text.join('\n')}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {message.content.map(part => {
        if (part.type === 'text') return <AssistantText key={part.text} text={part.text} />

        if (part.name === 'present_quiz') return <QuizCard key={part.id} items={part.input.items} />

        return (
          <p key={part.id} className="self-start border-l-2 border-rubric pl-3 text-base text-muted-foreground italic">
            {actionLabel(part, t, orbits, chapters)}
          </p>
        )
      })}
    </div>
  )
}

function AssistantText({ text }: { text: string }) {
  const t = useTranslations('tutor.panel')

  return (
    <div className="flex flex-col gap-3 text-lg leading-relaxed [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">
      <span className="sr-only">{t('tutorSays')}</span>
      <Markdown disallowedElements={UNSAFE_ELEMENTS} unwrapDisallowed>
        {text}
      </Markdown>
    </div>
  )
}

function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || event.shiftKey) return

  event.preventDefault()
  event.currentTarget.form?.requestSubmit()
}

function QuestionForm({ busy, onAsk, onStop }: { busy: boolean; onAsk: (text: string) => void; onStop: () => void }) {
  const t = useTranslations('tutor.panel')
  const [question, setQuestion] = useState('')
  const fieldRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => fieldRef.current?.focus(), [])

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setQuestion('')
    onAsk(question)
  }

  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <label className="sr-only" htmlFor="tutor-question">
        {t('yourQuestion')}
      </label>
      <textarea
        ref={fieldRef}
        id="tutor-question"
        name="question"
        rows={2}
        required
        value={question}
        onChange={event => setQuestion(event.target.value)}
        maxLength={TUTOR_LIMITS.question}
        onKeyDown={sendOnEnter}
        placeholder={t('placeholder')}
        className="min-h-12 flex-1 resize-none border border-input bg-paper px-3 py-2 text-lg"
      />
      {busy ? (
        <button
          type="button"
          onClick={onStop}
          className="min-h-12 border border-ink px-4 text-lg hover:bg-ink hover:text-paper"
        >
          {t('stop')}
        </button>
      ) : (
        <button
          type="submit"
          className="min-h-12 bg-ink px-4 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric"
        >
          {t('send')}
        </button>
      )}
    </form>
  )
}

function QuotaMeter({ quota }: { quota: QuotaUsage }) {
  const t = useTranslations('tutor.quota')
  const format = useFormatter()
  const used = Math.min(quota.used, quota.limit)
  const ratio = Math.round((used / quota.limit) * 100) / 100
  const time = quota.renewsAt && format.dateTime(quota.renewsAt, { hour: '2-digit', minute: '2-digit' })
  const summary = [used >= quota.limit ? t('spent') : t('used', { ratio }), ...(time ? [t('renews', { time })] : [])]

  return (
    <label className="flex flex-col gap-1.5 text-sm text-muted-foreground">
      <meter min={0} max={quota.limit} value={used} className="tutor-quota h-1.5 w-full" />
      {summary.join(' ')}
    </label>
  )
}
