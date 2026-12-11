import type { ReactNode } from 'react'

type PlateProps = { figure: string; caption: string; children: ReactNode }

export function Plate({ figure, caption, children }: PlateProps) {
  return (
    <figure className="flex flex-col gap-4">
      <div className="plate-mark p-6 sm:p-10">{children}</div>
      <figcaption className="max-w-[56ch] text-lg leading-snug">
        <span className="font-heading text-rubric">{figure}.</span> <span className="italic">{caption}</span>
      </figcaption>
    </figure>
  )
}
