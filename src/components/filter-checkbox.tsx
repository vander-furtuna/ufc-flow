import {
  type ChangeEvent,
  type ComponentProps,
  forwardRef,
  type ReactNode,
} from 'react'

import { cn } from '@/lib/utils'

import { Checkbox as BaseCheckbox } from './checkbox'

type CheckboxProps = Omit<ComponentProps<'input'>, 'children'> & {
  label?: string
  /** Conteúdo extra dentro da área clicável, depois do rótulo */
  children?: ReactNode
  onCheckedChange: (value: string, checked: boolean) => void
}

export const FilterCheckbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    { label, children, className, onCheckedChange, onChange, id, ...rest },
    ref,
  ) => {
    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      onCheckedChange(event.target.value, event.target.checked)
      onChange?.(event)
    }

    return (
      <BaseCheckbox.Root
        className={cn('w-full cursor-pointer justify-start', className)}
        id={id}
      >
        <BaseCheckbox.Element onChange={handleChange} ref={ref} {...rest} />
        <BaseCheckbox.Box className="shrink-0" />
        {label && <BaseCheckbox.Label>{label}</BaseCheckbox.Label>}
        {children}
      </BaseCheckbox.Root>
    )
  },
)

FilterCheckbox.displayName = 'Checkbox'
