import { ORBITS } from '@gravitum/physics/orbits'
import { useTranslations } from 'next-intl'

import { ActionLink } from '#/features/book/action-link.tsx'
import { Plate } from '#/features/book/plate.tsx'
import { CHAPTERS } from '#/features/gravity/chapters.ts'
import { ApplePlate } from '#/features/home/apple-plate.tsx'
import { MainContent } from '#/features/shell/main-content.tsx'
import { Link } from '#/i18n/navigation.ts'

const LAW_TERMS = [
  ['F', 'force'],
  ['G', 'constant'],
  ['m₁, m₂', 'masses'],
  ['d', 'distance'],
] as const

export function Home() {
  const t = useTranslations('home')
  const book = useTranslations('book')
  const orbits = useTranslations('orbits')
  const chapters = useTranslations('chapters')

  return (
    <MainContent className="flex-1">
      <div className="mx-auto grid max-w-330 grid-cols-1 gap-8 px-5 pt-6 pb-10 sm:gap-10 sm:px-8 sm:pb-16 lg:grid-cols-[5fr_6fr] lg:gap-16 lg:pt-14 lg:pb-24">
        <section aria-labelledby="proposition" className="flex flex-col gap-6 sm:gap-8 lg:order-2 lg:pt-4">
          <p className="font-heading text-sm tracking-[0.18em] text-rubric uppercase sm:text-base">{t('kicker')}</p>
          <h1
            id="proposition"
            className="font-heading text-[1.65rem] leading-[1.15] text-balance sm:text-4xl lg:text-[2.75rem]"
          >
            <span className="text-rubric">{t('proposition.label')}</span> {t('proposition.statement')}
          </h1>

          <div className="flex flex-col gap-4 border-y border-border py-4 sm:flex-row sm:items-center sm:gap-10 sm:py-6">
            <p className="font-heading text-3xl whitespace-nowrap italic sm:text-5xl">
              <span className="sr-only">{t('formula.spoken')}</span>
              <span aria-hidden className="flex items-center gap-4">
                <span>F = G</span>
                <span className="inline-flex flex-col items-center leading-none">
                  <span className="px-2 pb-2">m₁ m₂</span>
                  <span className="w-full border-t-2 border-ink pt-2 text-center">d²</span>
                </span>
              </span>
            </p>
            <dl className="hidden grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base leading-snug sm:grid">
              {LAW_TERMS.map(([term, key]) => (
                <div key={term} className="contents">
                  <dt className="font-heading text-lg italic">{term}</dt>
                  <dd className="text-muted-foreground">{t(`terms.${key}`)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <div className="lg:order-1">
          <Plate figure={book('figure', { number: 1 })} caption={t('appleCaption')}>
            <ApplePlate />
          </Plate>
        </div>
      </div>

      <section aria-labelledby="contents" className="border-t border-border">
        <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-10 sm:px-8 sm:py-16 lg:py-24">
          <h2 id="contents" className="text-center font-heading text-2xl tracking-[0.24em] text-rubric uppercase">
            {t('contents')}
          </h2>

          <div className="grid grid-cols-1 gap-10 sm:gap-14 lg:grid-cols-2 lg:gap-0">
            <article
              aria-labelledby="book-one"
              className="flex flex-col gap-4 sm:gap-5 lg:border-r lg:border-border lg:pr-14"
            >
              <h3 id="book-one" className="font-heading text-3xl md:text-4xl">
                {t('bookOne.title')}
              </h3>
              <p className="max-w-[56ch] text-lg leading-relaxed">{t('bookOne.summary')}</p>
              <ol className="hidden flex-col sm:flex">
                {CHAPTERS.map(chapter => (
                  <li key={chapter.id} className="border-b border-border">
                    <Link
                      href={`/gravity#${chapter.id}`}
                      className="flex items-baseline gap-4 py-2.5 text-lg hover:text-rubric"
                    >
                      <span className="w-8 shrink-0 font-heading text-rubric">
                        {chapter.numeral && `${chapter.numeral}.`}
                      </span>
                      <span>
                        {chapters(chapter.id)}
                        <span className="block text-base text-muted-foreground italic">{t(`gists.${chapter.id}`)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
              <ActionLink href="/gravity">{t('openBookOne')}</ActionLink>
            </article>

            <article aria-labelledby="book-two" className="flex flex-col gap-4 sm:gap-5 lg:pl-14">
              <h3 id="book-two" className="font-heading text-3xl md:text-4xl">
                {t('bookTwo.title')}
              </h3>
              <p className="max-w-[56ch] text-lg leading-relaxed">{t('bookTwo.summary')}</p>
              <ol className="hidden flex-col sm:flex">
                {ORBITS.map(orbit => (
                  <li key={orbit.slug} className="border-b border-border">
                    <Link
                      href={`/orbits/${orbit.slug}`}
                      className="flex items-baseline gap-3 py-2.5 text-lg hover:text-rubric"
                    >
                      <span className="italic">{orbits(`${orbit.slug}.name`)}</span>
                      <span aria-hidden className="flex-1 border-b border-dotted border-ink/40" />
                      <span>{orbit.discoveredIn}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <ActionLink href="/orbits">{t('openBookTwo')}</ActionLink>
            </article>
          </div>
        </div>
      </section>
    </MainContent>
  )
}
