import { cn } from '@/lib/utils'
import { getCategoryMeta, isVegetarianCategory } from './category-meta'
import { AllergenTag } from './allergen-tag'
import type { CategoryListProps } from './types'

/**
 * Pratos principais e vegetarianos num bloco só: é a escolha do dia, então o
 * nome do prato é o maior texto da lista.
 */
export function DishesCard({ categories, className }: CategoryListProps) {
  const dishes = categories.flatMap((category) =>
    category.items.map((item) => ({ category: category.category, item })),
  )

  if (!dishes.length) return null

  return (
    <ul
      aria-label="Pratos do dia"
      className={cn(
        'border-border bg-card/50 divide-border divide-y rounded-2xl border',
        className,
      )}
    >
      {dishes.map(({ category, item }) => {
        const meta = getCategoryMeta(category)
        const Icon = meta.icon
        const isVeg = isVegetarianCategory(category)

        return (
          <li key={item.id} className="flex items-start gap-3 px-3.5 py-3">
            <span
              aria-hidden
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-full',
                isVeg
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-orange-500/15 text-orange-700 dark:text-orange-400',
              )}
            >
              <Icon weight="bold" className="size-4.5" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-foreground text-base leading-snug font-semibold">
                {item.name}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span
                  className={cn(
                    isVeg
                      ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                      : 'text-muted-foreground',
                  )}
                >
                  {category}
                </span>
                {item.hasGluten && <AllergenTag type="gluten" />}
                {item.hasLactose && <AllergenTag type="lactose" />}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
