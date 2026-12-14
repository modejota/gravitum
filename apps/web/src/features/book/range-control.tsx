'use client'

import { Slider } from '@gravitum/ui/components/slider'
import { useId, useMemo, type ReactNode } from 'react'

type RangeControlProps = {
  label: ReactNode
  valueText: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
}

export function RangeControl({ label, valueText, min, max, step, value, onChange }: RangeControlProps) {
  const labelId = useId()
  const values = useMemo(() => [value], [value])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <span id={labelId} className="text-lg">
          {label}
        </span>
        <span className="font-heading text-xl italic">{valueText}</span>
      </div>
      <Slider
        aria-labelledby={labelId}
        min={min}
        max={max}
        step={step}
        value={values}
        onValueChange={next => onChange(Array.isArray(next) ? (next[0] ?? min) : next)}
      />
    </div>
  )
}
