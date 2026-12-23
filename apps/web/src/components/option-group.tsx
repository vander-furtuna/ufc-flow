import { CheckIcon, XIcon } from '@phosphor-icons/react'
import { useId, type CSSProperties, type ReactNode } from 'react'

import { cn } from '@/lib/utils'
import {
  getGradientColor,
  getSelectedGradient,
} from '@/utils/get-gradient-color'

export type Option<T extends string | number> = {
  value: T
  label: string
  icon?: ReactNode
  /** Com cor, a opção vira um chip com a barrinha dos cards */
  color?: string
}

type OptionGroupProps<T extends string | number> = {
  title: string
  options: Option<T>[]
  selected: T[]
  onToggle: (value: T, checked: boolean) => void
  /** Escolha única: as opções funcionam como botões de rádio */
  isSingle?: boolean
  /** Opções por linha no grupo conectado (sem cor) */
  columns?: number
  onClear?: () => void
  /** No canto do título */
  action?: ReactNode
}

/** Grupo de opções dos painéis de filtros e de visualização */
export function OptionGroup<T extends string | number>({
  title,
  options,
  selected,
  onToggle,
  isSingle = false,
  columns = 3,
  onClear,
  action,
}: OptionGroupProps<T>) {
  const name = useId()
  const isConnected = options.every(({ color }) => !color)

  return (
    <div
      role={isSingle ? 'radiogroup' : 'group'}
      aria-labelledby={`${name}-title`}
      className="flex min-w-0 flex-col gap-2"
    >
      <div className="flex min-h-7 items-center justify-between gap-2 text-sm font-semibold">
        <span id={`${name}-title`}>{title}</span>
        {action}
        {onClear && selected.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            aria-label={`Limpar ${title.toLowerCase()}`}
            className="flex h-7 items-center gap-1.5 rounded-full bg-background/60 px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {selected.length}
            <XIcon weight="bold" className="size-3" />
          </button>
        )}
      </div>

      <div
        className={cn(isConnected ? 'grid gap-[3px]' : 'flex flex-wrap gap-2')}
        style={
          isConnected
            ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
            : undefined
        }
      >
        {options.map(({ value, label, icon, color }, index) => (
          <label
            key={value}
            style={
              {
                '--bar': color && getGradientColor(color),
                '--fill': getSelectedGradient(color),
                borderRadius: isConnected
                  ? getConnectedRadius(index, options.length, columns)
                  : undefined,
              } as CSSProperties
            }
            className={cn(
              'relative isolate flex min-h-11 cursor-pointer items-center overflow-hidden rounded-sm border bg-background text-sm font-medium transition-[border-radius] duration-300 ease-smooth select-none has-checked:rounded-[22px]! has-checked:border-transparent has-checked:text-[#020618] has-focus-visible:ring-2 has-focus-visible:ring-ring dark:bg-accent',
              isConnected
                ? 'justify-center bg-origin-border px-1 text-center has-checked:bg-(image:--fill) has-checked:font-semibold'
                : 'py-1.5 pr-4 pl-9.5 leading-tight sm:min-h-10',
              icon && 'min-h-15 flex-col gap-1 text-[13px]',
            )}
          >
            <input
              type={isSingle ? 'radio' : 'checkbox'}
              name={name}
              checked={selected.includes(value)}
              onChange={(event) => onToggle(value, event.target.checked)}
              className="peer sr-only"
            />
            {!isConnected && (
              <>
                {/* A barrinha do card cresce e preenche a opção marcada */}
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 left-3 -z-1 h-2 w-4 -translate-y-1/2 rounded-full bg-(image:--bar) transition-all duration-300 ease-smooth peer-checked:left-0 peer-checked:h-full peer-checked:w-full peer-checked:rounded-none peer-checked:bg-(image:--fill)"
                />
                <CheckIcon
                  weight="bold"
                  aria-hidden="true"
                  className="absolute left-3 size-4 opacity-0 transition-opacity duration-300 peer-checked:opacity-100"
                />
              </>
            )}
            {icon}
            {label}
          </label>
        ))}
      </div>
    </div>
  )
}

/** Só os cantos de fora do grupo são redondos; os de dentro quase se tocam */
export function getConnectedRadius(
  index: number,
  count: number,
  columns: number,
) {
  const column = index % columns
  const isFirstRow = index < columns
  const isRowEnd = column === columns - 1 || index === count - 1
  const hasBelow = index + columns < count

  return [
    isFirstRow && column === 0,
    isFirstRow && isRowEnd,
    isRowEnd && !hasBelow,
    column === 0 && !hasBelow,
  ]
    .map((isOuter) => (isOuter ? '16px' : '6px'))
    .join(' ')
}
