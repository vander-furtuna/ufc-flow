import type { ReactNode } from 'react'
import { Floy, type FloyProps } from '@/components/floy'
import { cn } from '@/lib/utils'

type NoResultCardProps = {
  title?: string
  /** Texto de apoio abaixo do título. */
  description?: ReactNode
  /** Botão com a saída, como "Limpar filtros". */
  action?: ReactNode
  state?: FloyProps['state']
  className?: string
}

/** Estado vazio com o Floy no centro, usado nas buscas sem resultado. */
export function NoResultCard({
  title = 'Nenhum resultado encontrado',
  description,
  action,
  state = 'ops',
  className,
}: NoResultCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-center',
        className,
      )}
    >
      <Floy state={state} size={96} decorative />
      <span className={cn(description && 'font-semibold text-foreground')}>
        {title}
      </span>
      {description && (
        <p className="-mt-1.5 max-w-xs text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="pt-1">{action}</div>}
    </div>
  )
}
