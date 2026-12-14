import { useFormatter, useTranslations } from 'next-intl'

import { SOURCES, type SourceId } from '#/features/bibliography/sources.ts'
import { Link } from '#/i18n/navigation.ts'

type CiteProps<Ids extends readonly SourceId[]> = { sources: Ids } & (
  | { id: Ids[number] }
  | { ids: readonly Ids[number][] }
)

function numberOf(sources: readonly SourceId[], id: SourceId) {
  return sources.indexOf(id) + 1
}

export function Cite<const Ids extends readonly SourceId[]>(props: CiteProps<Ids>) {
  const t = useTranslations('bibliography')
  const { sources } = props
  const ids = 'id' in props ? [props.id] : props.ids
  const cited = ids.map(id => ({ id, position: numberOf(sources, id) })).toSorted((a, b) => a.position - b.position)

  return (
    <span className="whitespace-nowrap text-rubric not-italic">
      {' '}[
      {cited.map(({ id, position }, index) => (
        <span key={id}>
          {index > 0 && ', '}
          <a
            href={`#source-${id}`}
            aria-label={t('sourceNumber', { number: position })}
            className="underline decoration-rubric/40 underline-offset-2 hover:decoration-rubric"
          >
            {position}
          </a>
        </span>
      ))}
      ]
    </span>
  )
}

export function SourceEntry({ id }: { id: SourceId }) {
  const t = useTranslations('bibliography')
  const format = useFormatter()
  const source = SOURCES[id]
  const title = 'quoted' in source ? t('quotedTitle', { title: source.title }) : source.title

  return (
    <>
      {format.list(source.authors, { type: 'conjunction' })},{' '}
      <span lang={'language' in source ? source.language : 'en'} className="italic">
        {title}
      </span>
      . {t(`published.${id}`)}.
      {'url' in source && (
        <>
          {' '}
          <a
            href={source.url}
            className="break-all text-rubric underline decoration-rubric/40 underline-offset-4 hover:decoration-rubric"
          >
            {source.url.replace(/^https:\/\//, '')}
          </a>
        </>
      )}
    </>
  )
}

export function References({ sources }: { sources: readonly SourceId[] }) {
  const t = useTranslations('bibliography')

  return (
    <section aria-labelledby="sources-title" className="deferred-section border-t border-border">
      <div className="mx-auto flex max-w-330 flex-col gap-6 px-5 py-14 sm:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="sources-title" className="font-heading text-3xl md:text-4xl">
            {t('sources')}
          </h2>
          <Link href="/bibliography" className="text-lg italic underline-offset-4 hover:text-rubric hover:underline">
            {t('fullBibliography')}
          </Link>
        </div>
        <ol className="flex flex-col gap-3 text-base leading-relaxed">
          {sources.map(id => (
            <li key={id} id={`source-${id}`} className="grid scroll-mt-8 grid-cols-[3rem_1fr] target:bg-plate">
              <span className="font-heading text-rubric">[{numberOf(sources, id)}]</span>
              <span>
                <SourceEntry id={id} />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
