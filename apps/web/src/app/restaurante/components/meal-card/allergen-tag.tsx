import { DIETARY_ITEMS_MAP } from '../dietary-badge'

const ALLERGEN_LABELS = {
  gluten: 'contém glúten',
  lactose: 'contém lactose',
} as const

interface AllergenTagProps {
  type: keyof typeof ALLERGEN_LABELS
}

/**
 * Aviso de alérgeno sempre escrito por extenso. O ponto usa a mesma cor do
 * filtro correspondente, mas o texto deixa claro que o prato *contém* o item.
 */
export function AllergenTag({ type }: AllergenTagProps) {
  const color = DIETARY_ITEMS_MAP[type].color

  return (
    <span className="inline-flex h-5.5 items-center gap-1.5 rounded-full bg-accent px-2 text-xs font-medium whitespace-nowrap text-slate-600 dark:text-slate-300">
      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      {ALLERGEN_LABELS[type]}
    </span>
  )
}
