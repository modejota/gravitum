import type { ReactNode } from 'react'

type FractionProps = { numerator: ReactNode; denominator: ReactNode }

export function Fraction({ numerator, denominator }: FractionProps) {
  return (
    <span className="inline-flex flex-col items-center align-middle leading-none">
      <span className="px-1.5 pb-1.5">{numerator}</span>
      <span className="w-full border-t-[1.5px] border-current pt-1.5 text-center">{denominator}</span>
    </span>
  )
}
