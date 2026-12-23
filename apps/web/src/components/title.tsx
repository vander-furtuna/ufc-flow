import { cn } from '@/lib/utils'
import { getGradientColor } from '@/utils/get-gradient-color'
import type { ReactNode } from 'react'

export type SemesterTitleProps = {
  children: ReactNode
  /** Cor da vertente, na mesma bolinha da legenda */
  color?: string
  side?: 'center' | 'left'
  size?: 'sm' | 'md' | 'lg'
} & React.HTMLAttributes<HTMLDivElement>

export function Line({ className }: { className?: string }) {
  return <div className={cn('h-0.5 w-full bg-foreground/10', className)} />
}

const TITLE_SIZES = {
  sm: 'text-[13px] leading-tight font-semibold',
  md: 'text-lg',
  lg: 'text-2xl',
}

export function SemesterTitle({
  children,
  color,
  side = 'center',
  size = 'lg',
  className,
  ...props
}: SemesterTitleProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-6',
        size === 'md' && 'gap-4',
        size === 'sm' && 'gap-2',
        className,
      )}
      {...props}
    >
      {side === 'center' && (
        <Line className={cn('min-w-6 flex-1', size === 'sm' && 'min-w-0')} />
      )}
      <strong
        className={cn(
          'text-center font-clash text-balance text-foreground/90',
          TITLE_SIZES[size],
          side === 'left' && 'text-left leading-tight',
        )}
      >
        {color && (
          <span
            aria-hidden="true"
            className="mr-2 inline-block size-3 rounded-full align-[-0.05em]"
            style={{ background: getGradientColor(color) }}
          />
        )}
        {children}
      </strong>
      <Line className={cn('min-w-6 flex-1', size === 'sm' && 'min-w-0')} />
    </div>
  )
}
