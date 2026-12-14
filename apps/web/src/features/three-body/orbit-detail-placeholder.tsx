import { useTranslations } from 'next-intl'

export function OrbitDetailPlaceholder() {
  const t = useTranslations('threeBody.detail')

  return (
    <div aria-busy className="mx-auto flex max-w-330 flex-col gap-10 px-5 pt-6 pb-16 sm:px-8 lg:pb-20">
      <p className="sr-only">{t('loading')}</p>
      <div aria-hidden className="h-11" />
      <div aria-hidden className="flex flex-col gap-4 border-t border-border pt-8">
        <div className="h-14 w-72 max-w-full bg-plate" />
        <div className="h-6 w-[min(36rem,100%)] bg-plate" />
      </div>
      <div aria-hidden className="grid grid-cols-1 gap-12 lg:grid-cols-[7fr_5fr] lg:gap-16">
        <div className="plate-mark aspect-square w-full" />
        <div className="flex flex-col gap-4">
          <div className="h-28 bg-plate" />
          <div className="h-64 bg-plate" />
        </div>
      </div>
    </div>
  )
}
