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
        <h3 className="font-clash text-foreground mb-2 text-base font-semibold">
          {title}
        </h3>
      )}

      <dl className="border-border divide-border divide-y border-t">
        {categories.map((category) => (
          <div
            key={category.category}
            className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 py-2.5 sm:grid-cols-[7rem_minmax(0,1fr)]"
          >
            <dt className="text-muted-foreground text-[13px] leading-5">
              {category.category}
            </dt>
            <dd className="m-0 flex flex-col gap-1">
              {category.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1"
                >
                  <span className="text-foreground/90 text-sm leading-5">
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
