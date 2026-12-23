import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

export type SemesterTitleProps = {
  children: ReactNode
} & React.HTMLAttributes<HTMLDivElement>

export function Line({ className }: { className?: string }) {
  return <div className={cn('bg-foreground/10 h-0.5 w-full', className)} />
}

export function SemesterTitle({
  children,
  className,
  ...props
}: SemesterTitleProps) {
  return (
    <div className={cn('flex items-center gap-6', className)} {...props}>
      <Line className="min-w-6 flex-1" />
      <strong className="font-clash text-foreground/90 text-center text-2xl text-balance">
        {children}
      </strong>
      <Line className="min-w-6 flex-1" />
    </div>
  )
}
