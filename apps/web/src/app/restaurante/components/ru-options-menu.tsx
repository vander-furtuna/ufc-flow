'use client'

import {
  ArrowSquareOutIcon,
  CalendarBlankIcon,
  ColumnsIcon,
  CreditCardIcon,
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
import type { RUViewMode } from '@/types/ru'

export const RU_RECHARGE_URL =
  'https://si3.ufc.br/public/jsp/restaurante_universitario/consulta_comensal_ru.jsf'

interface RuOptionsMenuProps {
  viewMode: RUViewMode
  onSelectViewMode: (mode: RUViewMode) => void
}

/**
 * Menu ⋯ do cabeçalho do RU. Guarda o que se usa pouco: tema, recarga do
 * cartão e, no celular, a troca entre dia e semana.
 */
export function RuOptionsMenu({
  viewMode,
  onSelectViewMode,
}: RuOptionsMenuProps) {
  const isWeek = viewMode === 'week'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Mais opções"
          className="flex size-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent data-[state=open]:bg-accent"
        >
          <DotsThreeIcon weight="bold" className="size-6" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuItem
          className="cursor-pointer gap-2.5 py-2.5 sm:hidden"
          onClick={() => onSelectViewMode(isWeek ? 'day' : 'week')}
        >
          {isWeek ? (
            <CalendarBlankIcon weight="bold" className="size-4.5" />
          ) : (
            <ColumnsIcon weight="bold" className="size-4.5" />
          )}
          {isWeek ? 'Ver por dia' : 'Ver a semana inteira'}
        </DropdownMenuItem>

        <DropdownMenuItem asChild className="cursor-pointer gap-2.5 py-2.5">
          <a href={RU_RECHARGE_URL} target="_blank" rel="noopener noreferrer">
            <CreditCardIcon weight="bold" className="size-4.5" />
            <span className="flex-1">Recarregar cartão do RU</span>
            <ArrowSquareOutIcon
              weight="bold"
              className="size-4 text-muted-foreground"
            />
          </a>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <ThemeMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
