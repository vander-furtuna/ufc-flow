import { cn } from '@/lib/utils'
import { AllergenTag } from './allergen-tag'
import type { CategoryListProps } from './types'

interface AccompanimentListProps extends CategoryListProps {
  title?: string
}

/**
 * O restante da refeição como num cardápio impresso: o nome da categoria numa
 * coluna fixa à esquerda e os itens à direita, sem caixa por categoria.
 */
export function AccompanimentList({
  categories,
  title,
  className,
}: AccompanimentListProps) {
  if (!categories.length) return null

  return (
    <section className={cn('flex flex-col', className)}>
      {title && (
        <h3 className="mb-2 font-clash text-base font-semibold text-foreground">
          {title}
        </h3>
      )}

      <dl className="divide-y divide-border border-t border-border">
        {categories.map((category) => (
          <div
            key={category.category}
            className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 py-2.5 lg:grid-cols-[7.5rem_minmax(0,1fr)] lg:gap-x-3"
          >
            <dt className="text-[13px] leading-5 break-words text-muted-foreground">
              {category.category}
            </dt>
            <dd className="m-0 flex flex-col gap-1">
              {category.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1"
                >
                  <span className="text-sm leading-5 text-foreground/90">
                    {item.name}
                  </span>
                  {item.hasGluten && <AllergenTag type="gluten" />}
                  {item.hasLactose && <AllergenTag type="lactose" />}
                </div>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
