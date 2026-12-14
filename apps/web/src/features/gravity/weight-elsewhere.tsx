'use client'

import { useTranslations } from 'next-intl'

import { RangeControl } from '#/features/book/range-control.tsx'
import { useLab } from '#/features/labs/labs-context.ts'
import { Concealed, PredictionPrompt } from '#/features/labs/prediction-panel.tsx'
import { DROP_HEIGHT, MASS_RANGE, WORLDS, weightElsewhere } from '#/features/labs/weight-elsewhere.ts'
import { AskTutorButton } from '#/features/tutor/ask-tutor-button.tsx'
import { useAppLocale } from '#/i18n/app-locale.ts'
import { ArrowIcon } from '#/lib/arrow-icon.tsx'
import { formatQuantity } from '#/lib/format.ts'

const SLOW_MOTION = 5

const FALLS = WORLDS.map(world => ({
  id: world.id,
  seconds: world.fallSeconds,
  timing: { '--requested-duration': `${world.fallSeconds * SLOW_MOTION}s` },
}))

export function WeightElsewhere() {
  const t = useTranslations('gravity.weightLab')
  const book = useTranslations('book')
  const bodies = useTranslations('bodies')
  const locale = useAppLocale()
  const format = (value: number) => formatQuantity(value, 3, locale)
  const { state, dispatch } = useLab('weight-elsewhere')
  const { mass, drops } = state
  const { worlds } = weightElsewhere.measure(state)

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <div className="flex flex-col gap-6">
        <RangeControl
          label={t('mass')}
          valueText={`${mass} kg`}
          {...MASS_RANGE}
          value={mass}
          onChange={value => dispatch({ type: 'set', params: { mass: value } })}
        />
        <PredictionPrompt labId="weight-elsewhere" />
        <Concealed labId="weight-elsewhere" cue>
          <table className="w-full text-left text-lg">
            <caption className="sr-only">{t('table')}</caption>
            <thead>
              <tr className="border-b border-ink text-base text-muted-foreground">
                <th scope="col" className="py-2 font-normal">
                  {t('world')}
                </th>
                <th scope="col" className="py-2 text-right font-normal">
                  g (m/s²)
                </th>
                <th scope="col" className="py-2 text-right font-normal">
                  {t('weight')}
                </th>
                <th scope="col" className="py-2 text-right font-normal">
                  {t('feelsLike')}
                </th>
              </tr>
            </thead>
            <tbody>
              {worlds.map(world => (
                <tr key={world.id} className="border-b border-border">
                  <th scope="row" className="py-2.5 font-normal italic">
                    {bodies(world.id)}
                  </th>
                  <td className="py-2.5 text-right">{format(world.gravity)}</td>
                  <td className="py-2.5 text-right">{format(world.weight)} N</td>
                  <td className="py-2.5 text-right">{format(world.feelsLikeKg)} kg</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Concealed>
        <p className="max-w-[62ch] text-base text-muted-foreground italic">{t('note')}</p>
        <AskTutorButton question={t('ask')}>{book('askAboutThis')}</AskTutorButton>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-lg">{t('drop', { height: DROP_HEIGHT, slowdown: SLOW_MOTION })}</p>
          <button
            type="button"
            onClick={() => dispatch({ type: 'drop' })}
            className="inline-flex min-h-11 shrink-0 items-center gap-2.5 bg-ink px-5 text-lg text-paper hover:bg-rubric focus-visible:bg-rubric"
          >
            <ArrowIcon className="size-5 rotate-90" />
            {t('dropButton')}
          </button>
        </div>
        <ul className="grid grid-cols-4 gap-3">
          {FALLS.map(world => (
            <li key={world.id} className="flex flex-col items-center gap-2">
              <div className="plate-mark relative h-50 w-full">
                <span
                  key={drops}
                  aria-hidden
                  style={world.timing}
                  className={`absolute top-0 left-1/2 -ml-2 size-4 rounded-full border border-ink bg-rubric ${drops > 0 ? 'dropping-ball requested-motion' : ''}`}
                />
              </div>
              <span className="text-base italic">{bodies(world.id)}</span>
              <span className="text-sm text-muted-foreground">{format(world.seconds)} s</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
