'use client'

import { XIcon } from '@phosphor-icons/react'
import { DIETARY_ITEMS, type DietaryType } from './dietary-badge'

interface ActiveFiltersBarProps {
  isDietaryActive: (type: DietaryType) => boolean
  onToggleFilter: (type: DietaryType) => void
  onClearAll: () => void
  /** Itens escondidos pelos filtros; sem valor, o texto não aparece. */
  hiddenCount?: number
}

/**
 * Mostra os filtros de dieta ligados e quantos itens eles esconderam, para o
 * cardápio nunca encolher sem explicação.
 */
export function ActiveFiltersBar({
  isDietaryActive,
  onToggleFilter,
  onClearAll,
  hiddenCount,
}: ActiveFiltersBarProps) {
  const active = DIETARY_ITEMS.filter((item) => isDietaryActive(item.type))
  if (!active.length) return null

  return (
    <div className="flex flex-wrap items-center gap-2" aria-live="polite">
      {active.map((item) => (
        <button
          key={item.type}
          type="button"
          onClick={() => onToggleFilter(item.type)}
          aria-label={`Remover filtro ${item.filterLabel ?? item.label}`}
          className="flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {item.filterLabel ?? item.label}
          <XIcon weight="bold" className="size-3.5" />
        </button>
      ))}

      <p className="flex-1 text-[13px] text-slate-600 dark:text-slate-300">
        {hiddenCount === undefined
          ? null
          : hiddenCount === 0
            ? 'Nenhum item escondido'
            : hiddenCount === 1
              ? '1 item escondido'
              : `${hiddenCount} itens escondidos`}
      </p>

      {(hiddenCount === undefined || hiddenCount > 0) && (
        <button
          type="button"
          onClick={onClearAll}
          className="h-9 rounded-lg px-2 text-[13px] font-semibold text-foreground underline underline-offset-3"
        >
          {hiddenCount === undefined ? 'Limpar filtros' : 'Mostrar'}
        </button>
      )}
    </div>
  )
}
