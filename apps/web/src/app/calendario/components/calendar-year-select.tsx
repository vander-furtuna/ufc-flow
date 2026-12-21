'use client'

import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

type CalendarYearSelectProps = {
  year: number
  years: number[]
  onYearChange: (year: number) => void
  disabled?: boolean
  className?: string
}

/**
 * Ano do calendário ao lado do título ("Year Select" no Figma). Ocupa pouco
 * no cabeçalho e abre a lista de anos publicados.
 */
export function CalendarYearSelect({
  year,
  years,
  onYearChange,
  disabled = false,
  className,
}: CalendarYearSelectProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          aria-label={`Ano do calendário: ${year}`}
          className={cn(
            'flex items-center gap-1 rounded-lg px-1.5 py-1 font-clash font-medium text-slate-500 transition-colors hover:bg-accent disabled:opacity-50 data-[state=open]:bg-accent dark:text-slate-400',
            className,
          )}
        >
          {year}
          <CaretDownIcon weight="bold" className="size-4.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-40 p-1.5">
        {years.map((option) => (
          <DropdownMenuItem
            key={option}
            className="cursor-pointer justify-between py-2.5"
            onClick={() => onYearChange(option)}
          >
            Calendário {option}
            {option === year && <CheckIcon weight="bold" className="size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
