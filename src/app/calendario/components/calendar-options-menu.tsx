'use client'

import {
  ArrowSquareOutIcon,
  ArrowsClockwiseIcon,
  DotsThreeIcon,
} from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ThemeMenuItems } from '@/components/theme-menu-items'
import { cn } from '@/lib/utils'

export const ufcCalendarUrl = (year: number) =>
  `https://ufc2012.ufc.br/calendario-universitario/${year}`

/** "Atualizado em 20/12 às 14:32" */
export function formatLastUpdated(date: Date | null): string | null {
  if (!date) return null
  const day = date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })
  const time = date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `Atualizado em ${day} às ${time}`
}

type CalendarOptionsMenuProps = {
  year: number
  isFetching: boolean
  lastUpdatedAt: Date | null
  onRefresh: () => void
}

/**
 * Menu ⋯ do cabeçalho do calendário ("Calendar Options Menu" no Figma).
 * Guarda o que se usa pouco: atualizar, abrir o site da UFC e o tema.
 */
export function CalendarOptionsMenu({
  year,
  isFetching,
  lastUpdatedAt,
  onRefresh,
}: CalendarOptionsMenuProps) {
  const updated = formatLastUpdated(lastUpdatedAt)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Mais opções"
          className="text-foreground hover:bg-accent data-[state=open]:bg-accent flex size-11 items-center justify-center rounded-xl transition-colors"
        >
          <DotsThreeIcon weight="bold" className="size-6" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-68 p-1.5">
        <DropdownMenuItem
          className="cursor-pointer gap-2.5 py-2.5"
          disabled={isFetching}
          onClick={onRefresh}
        >
          <ArrowsClockwiseIcon
            weight="bold"
            className={cn('size-4.5', isFetching && 'animate-spin')}
          />
          <span className="flex flex-col">
            <span>
              {isFetching ? 'Atualizando calendário…' : 'Atualizar calendário'}
            </span>
            {updated && !isFetching && (
              <span className="text-muted-foreground text-xs">{updated}</span>
            )}
          </span>
        </DropdownMenuItem>

        <DropdownMenuItem asChild className="cursor-pointer gap-2.5 py-2.5">
          <a
            href={ufcCalendarUrl(year)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ArrowSquareOutIcon weight="bold" className="size-4.5" />
            <span className="flex-1">Ver no site da UFC</span>
          </a>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <ThemeMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
