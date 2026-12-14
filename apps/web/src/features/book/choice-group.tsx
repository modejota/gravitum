import { ButtonGroup, ButtonGroupSeparator } from '@gravitum/ui/components/button-group'
import { Fragment, useId } from 'react'

type Choice<Value extends string> = { readonly value: Value; readonly label: string }

type ChoiceGroupProps<Value extends string> = {
  legend: string
  name: string
  choices: readonly Choice<Value>[]
  value: Value | undefined
  onChange: (value: Value) => void
}

export function ChoiceGroup<Value extends string>({ legend, name, choices, value, onChange }: ChoiceGroupProps<Value>) {
  const legendId = useId()

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span id={legendId} className="text-base text-muted-foreground">
        {legend}
      </span>
      <ButtonGroup role="radiogroup" aria-labelledby={legendId} className="flex-wrap border border-ink/40">
        {choices.map((choice, index) => (
          <Fragment key={choice.value}>
            {index > 0 && <ButtonGroupSeparator aria-hidden role="presentation" className="bg-ink/40" />}
            <label className="flex min-h-9 cursor-pointer items-center px-3 text-base hover:bg-ink/10 has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-rubric has-checked:has-focus-visible:outline-paper pointer-coarse:min-h-11">
              <input
                type="radio"
                name={name}
                className="sr-only"
                checked={value === choice.value}
                onChange={() => onChange(choice.value)}
              />
              {choice.label}
            </label>
          </Fragment>
        ))}
      </ButtonGroup>
    </div>
  )
}
