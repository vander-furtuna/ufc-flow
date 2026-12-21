'use client'

import { MoonIcon, SunHorizonIcon, SunIcon } from '@phosphor-icons/react'
import { useTheme } from 'next-themes'
import {
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'

/**
 * Itens de tema para os menus ⋯ dos cabeçalhos (RU e calendário). Vão dentro
 * de um `DropdownMenuContent`.
 */
export function ThemeMenuItems() {
  const { setTheme } = useTheme()

  return (
    <>
      <DropdownMenuLabel className="px-2 py-1 text-xs font-medium text-muted-foreground">
        Tema
      </DropdownMenuLabel>
      <DropdownMenuItem
        className="cursor-pointer gap-2.5"
        onClick={() => setTheme('light')}
      >
        <SunIcon weight="bold" className="size-4.5" />
        Claro
      </DropdownMenuItem>
      <DropdownMenuItem
        className="cursor-pointer gap-2.5"
        onClick={() => setTheme('dark')}
      >
        <MoonIcon weight="bold" className="size-4.5" />
        Escuro
      </DropdownMenuItem>
      <DropdownMenuItem
        className="cursor-pointer gap-2.5"
        onClick={() => setTheme('system')}
      >
        <SunHorizonIcon weight="bold" className="size-4.5" />
        Auto
      </DropdownMenuItem>
    </>
  )
}
