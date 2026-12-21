'use client'

import { cn } from '@/lib/utils'
import type { AgendaFilter } from '../lib/agenda'

export const FILTER_OPTIONS: {
  value: AgendaFilter
  label: string
  shortLabel?: string
  dot?: string
}[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'importantes', label: 'Importantes', dot: 'bg-orange-500' },
  { value: 'graduacao', label: 'Graduação' },
  {
    value: 'pos',
    label: 'Pós-graduação',
    shortLabel: 'Pós',
    dot: 'bg-purple-500',
  },
  { value: 'ead', label: 'EAD', dot: 'bg-emerald-500' },
]

type CalendarFilterChipsProps = {
  value: AgendaFilter
  onValueChange: (value: AgendaFilter) => void
  counts: Record<AgendaFilter, number>
  className?: string
}

/**
 * Filtros da agenda ("Filter Chip" no Figma). Um por vez, com a contagem de
 * cada um; no celular a fileira rola para o lado.
 */
export function CalendarFilterChips({
  value,
  onValueChange,
  counts,
  className,
}: CalendarFilterChipsProps) {
  return (
    <div
      role="group"
      aria-label="Filtrar eventos"
      className={cn(
        '-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden',
        className,
      )}
    >
      {FILTER_OPTIONS.map((option) => {
        const isActive = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onValueChange(option.value)}
            className={cn(
              'focus-visible:ring-ring flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-hidden',
              isActive
                ? 'bg-primary border-primary text-primary-foreground'
                : 'border-border bg-background text-foreground hover:bg-accent',
            )}
          >
            {option.dot && (
              <span
                aria-hidden
                className={cn('size-1.5 rounded-full', option.dot)}
              />
            )}
            {option.shortLabel ? (
              <>
                <span className="md:hidden">{option.shortLabel}</span>
                <span className="hidden md:inline">{option.label}</span>
              </>
            ) : (
              option.label
            )}
            <span
              className={cn(
                'font-medium tabular-nums',
                isActive
                  ? 'text-primary-foreground/70'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {counts[option.value]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
