'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useEffect } from 'react'

import { useTutor } from '#/features/tutor/tutor-context.ts'

export function ConversationHistoryList({ onReopen }: { onReopen: () => void }) {
  const t = useTranslations('tutor.panel.history')
  const format = useFormatter()
  const { session, snapshot } = useTutor()

  useEffect(() => {
    void session.loadHistory()
  }, [session])

  return (
    <section aria-label={t('title')} className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-5 sm:px-5">
      <h3 className="font-heading text-lg tracking-[0.08em] uppercase">{t('title')}</h3>
      {snapshot.history.length === 0 ? (
        <p className="text-base text-muted-foreground italic">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {snapshot.history.map(conversation => (
            <li key={conversation.id} className="flex items-stretch border border-ink/30">
              <button
                type="button"
                onClick={() => {
                  session.reopen(conversation)
                  onReopen()
                }}
                className="flex min-h-12 min-w-0 flex-1 flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-plate focus-visible:bg-plate"
              >
                <span className="w-full truncate text-lg leading-snug">{conversation.title}</span>
                <span className="text-sm text-muted-foreground">
                  {format.relativeTime(new Date(conversation.updatedAt))}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void session.forget(conversation.id)}
                aria-label={t('delete', { title: conversation.title })}
                className="inline-flex w-11 shrink-0 items-center justify-center border-l border-ink/30 text-xl hover:bg-rubric hover:text-paper focus-visible:bg-rubric focus-visible:text-paper"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
