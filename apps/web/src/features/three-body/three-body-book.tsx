import { useTranslations } from 'next-intl'

import { Cite, References } from '#/features/bibliography/citations.tsx'
import { citeTag } from '#/features/bibliography/cite-tag.tsx'
import { defineSources } from '#/features/bibliography/sources.ts'
import { ActionLink } from '#/features/book/action-link.tsx'
import { Definition } from '#/features/book/definition.tsx'
import { Plate } from '#/features/book/plate.tsx'
import { Scholium } from '#/features/book/scholium.tsx'
import { MainContent } from '#/features/shell/main-content.tsx'
import { BinaryIntruder } from '#/features/three-body/binary-intruder.tsx'
import { LazyOrbitModel } from '#/features/three-body/lazy-orbit-model.tsx'
import { OrbitGallery } from '#/features/three-body/orbit-gallery.tsx'
import { OUTLINES } from '#/features/three-body/orbit-outlines.ts'

const BOOK_SOURCES = defineSources([
  'newton-principia',
  'musielak-quarles-2014',
  'lagrange-1772',
  'poincare-1890',
  'moore-1993',
  'suvakov-dmitrasinovic-2013',
  'li-liao-2017',
  'yoshida-1990',
  'euler-1767',
  'nasa-lagrange-points',
  'galle-1846',
  'sundman-1912',
  'chenciner-montgomery-2000',
])

type BookSource = (typeof BOOK_SOURCES)[number]

type Citation = { readonly sources: readonly BookSource[] }

const MILESTONES = [
  { key: 'newton', year: '1687', sources: ['newton-principia'] },
  { key: 'euler', year: '1767', sources: ['euler-1767'] },
  { key: 'lagrange', year: '1772', sources: ['lagrange-1772'] },
  { key: 'poincare', year: '1889', sources: ['poincare-1890'] },
  { key: 'sundman', year: '1912', sources: ['sundman-1912'] },
  { key: 'moore', year: '1993', sources: ['moore-1993'] },
  { key: 'chenciner', year: '2000', sources: ['chenciner-montgomery-2000'] },
  { key: 'suvakov', year: '2013', sources: ['suvakov-dmitrasinovic-2013'] },
  { key: 'liliao', year: '2017', sources: ['li-liao-2017'] },
] as const satisfies readonly (Citation & { key: string; year: string })[]

const CONSERVED = [
  { key: 'integrals', sources: ['musielak-quarles-2014'] },
  { key: 'bruns', sources: ['poincare-1890', 'musielak-quarles-2014', 'sundman-1912'] },
  { key: 'integrator', sources: ['yoshida-1990'] },
] as const satisfies readonly (Citation & { key: string })[]

const APPROACHES = [
  { key: 'exact', sources: ['euler-1767', 'lagrange-1772'] },
  { key: 'restricted', sources: ['nasa-lagrange-points'] },
  { key: 'perturbation', sources: ['musielak-quarles-2014', 'galle-1846'] },
  { key: 'series', sources: ['sundman-1912', 'musielak-quarles-2014'] },
  { key: 'stepwise', sources: ['yoshida-1990', 'li-liao-2017'] },
  {
    key: 'periodic',
    sources: ['moore-1993', 'chenciner-montgomery-2000', 'suvakov-dmitrasinovic-2013', 'li-liao-2017'],
  },
] as const satisfies readonly (Citation & { key: string })[]

const newtonCite = citeTag(BOOK_SOURCES, 'newton-principia')

const musielakCite = citeTag(BOOK_SOURCES, 'musielak-quarles-2014')

export function ThreeBodyBook() {
  const t = useTranslations('threeBody')

  return (
    <MainContent className="flex-1">
      <div className="mx-auto grid max-w-330 grid-cols-1 gap-10 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[1fr_27rem] lg:items-center lg:gap-16 lg:pt-12 lg:pb-16">
        <section aria-labelledby="book-title" className="flex flex-col gap-6">
          <h1 id="book-title" className="font-heading text-5xl leading-[1.05] text-balance md:text-6xl">
            {t('hero.title')}
          </h1>
          <p className="max-w-[58ch] text-xl leading-relaxed">{t('hero.lead')}</p>
          <p className="max-w-[58ch] text-xl leading-relaxed">{t('hero.detail')}</p>
          <a
            href="#gallery"
            className="inline-flex min-h-12 items-center self-start bg-ink px-6 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric"
          >
            {t('hero.cta')}
          </a>
        </section>
        <Plate figure={t('plates.one')} caption={t('hero.plateCaption')}>
          <div className="aspect-square w-full">
            <LazyOrbitModel slug="figure-eight" label={t('hero.modelLabel')} />
          </div>
        </Plate>
      </div>

      <section aria-labelledby="problem-title" className="border-t border-border">
        <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-20">
          <h2 id="problem-title" className="font-heading text-4xl leading-tight text-balance md:text-5xl">
            {t('problem.title')}
          </h2>
          <div className="grid grid-cols-1 items-start gap-x-16 gap-y-12 lg:grid-cols-2">
            <div className="flex flex-col gap-8">
              <div className="flex max-w-[62ch] flex-col gap-5 text-xl leading-relaxed">
                <p>
                  {t.rich('problem.intro', {
                    newton: newtonCite,
                    musielak: musielakCite,
                  })}
                </p>
                <p>{t('problem.steps')}</p>
              </div>
              <Definition term={t('problem.definitionTerm')}>{t('problem.definition')}</Definition>
              <Scholium title={t('rules.title')}>{t('rules.body')}</Scholium>
            </div>
            <ol aria-label={t('problem.history')} className="ml-1.5 flex flex-col border-l border-ink/40 lg:mt-2">
              {MILESTONES.map(milestone => (
                <li
                  key={milestone.year}
                  className="relative grid grid-cols-1 gap-1 pb-8 pl-8 last:pb-0 sm:grid-cols-[5.5rem_1fr] sm:gap-6"
                >
                  <span aria-hidden className="absolute top-3 -left-[5.5px] size-2.5 rounded-full bg-rubric" />
                  <span className="font-heading text-2xl text-rubric">{milestone.year}</span>
                  <p className="max-w-[62ch] text-lg leading-relaxed">
                    <CitedText text={t(`milestones.${milestone.key}`)} sources={milestone.sources} />
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section aria-labelledby="two-body-title" className="border-t border-border">
        <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-20">
          <h2 id="two-body-title" className="font-heading text-4xl leading-tight text-balance md:text-5xl">
            {t('twoBody.title')}
          </h2>
          <BinaryIntruder />
        </div>
      </section>

      <section id="gallery" aria-labelledby="gallery-title" className="scroll-mt-8 border-t border-border">
        <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-20">
          <h2 id="gallery-title" className="font-heading text-4xl leading-tight md:text-5xl">
            {t('gallery.title')}
          </h2>
          <OrbitGallery outlines={OUTLINES} />
          <div className="flex flex-col gap-5 border-t border-border pt-10 md:flex-row md:items-center md:justify-between">
            <p className="max-w-[56ch] text-xl leading-relaxed">{t('gallery.invitation')}</p>
            <ActionLink href="/orbits/explorer">{t('gallery.invitationCta')}</ActionLink>
          </div>
        </div>
      </section>

      <section aria-labelledby="conserved-title" className="border-t border-border">
        <div className="mx-auto grid max-w-330 grid-cols-1 gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[5fr_6fr] lg:gap-16 lg:py-20">
          <h2 id="conserved-title" className="font-heading text-4xl leading-tight text-balance md:text-5xl">
            {t('conserved.title')}
          </h2>
          <div className="flex max-w-[62ch] flex-col gap-5 text-xl leading-relaxed">
            {CONSERVED.map(passage => (
              <p key={passage.key}>
                <CitedText text={t(`conserved.${passage.key}`)} sources={passage.sources} />
              </p>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="approaches-title" className="border-t border-border">
        <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-20">
          <div className="flex flex-col gap-4">
            <h2 id="approaches-title" className="font-heading text-4xl leading-tight text-balance md:text-5xl">
              {t('approaches.title')}
            </h2>
            <p className="max-w-[62ch] text-xl leading-relaxed">{t('approaches.intro')}</p>
          </div>
          <ol className="grid grid-cols-1 gap-x-14 gap-y-2 md:grid-cols-2">
            {APPROACHES.map((approach, position) => (
              <li key={approach.key} className="flex flex-col gap-3 border-t border-border py-6">
                <p className="flex items-baseline gap-3">
                  <span className="font-heading text-3xl text-rubric">{position + 1}.</span>
                  <span className="font-heading text-2xl">{t(`approaches.${approach.key}.title`)}</span>
                </p>
                <p className="text-base text-muted-foreground italic">{t(`approaches.${approach.key}.period`)}</p>
                <p className="max-w-[56ch] text-lg leading-relaxed">
                  <CitedText text={t(`approaches.${approach.key}.text`)} sources={approach.sources} />
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <References sources={BOOK_SOURCES} />
    </MainContent>
  )
}

function CitedText({ text, sources }: { text: string; sources: readonly BookSource[] }) {
  return (
    <>
      {text}
      <Cite sources={BOOK_SOURCES} ids={sources} />
    </>
  )
}
