'use client'

import { ListIcon } from '@phosphor-icons/react'

import { Tools } from '@/components/tools/tools'
import { groupByAlias, useTools } from '@/contexts/tools'
import { cn } from '@/lib/utils'

export function VisualSettings({ className }: { className?: string }) {
  const { groupBy } = useTools()

  return (
    <div
      className={cn(
        'flex w-full items-center justify-between gap-2 py-2',
        className,
      )}
    >
      <div className="flex items-center gap-1">
        <ListIcon weight="bold" className="text-muted-foreground size-5" />
        <strong className="font-clash text-lg font-medium">
          {groupByAlias(groupBy === 'map' ? 'semester' : groupBy)}
        </strong>
      </div>

      <Tools excludeMap isCompact />
    </div>
  )
}
