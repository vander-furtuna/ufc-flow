'use client'

import { ArrowsClockwiseIcon, CaretUpDownIcon } from '@phosphor-icons/react'

import SelectSemesterDialog from '@/components/dialogs/select-semester-dialog'
import { useClass } from '@/contexts/class'
import { cn } from '@/lib/utils'

const HALF =
  'flex h-7 items-center gap-1 border border-border/50 bg-accent/50 transition-colors hover:bg-accent/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-70'

// Igual ao seletor da barra lateral da grade: abre o diálogo de semestre e
// tem o botão de atualizar as turmas ao lado, da mesma altura
export function SemesterSelector() {
  const {
    currentYear,
    currentSemester,
    isClassLoading,
    handleRefreshSubjectInformations,
  } = useClass()
  const term = `${currentYear ?? 2026}.${currentSemester ?? 2}`

  return (
    <div className="flex items-stretch gap-0.5">
      <SelectSemesterDialog
        // Remonta quando o semestre muda para o diálogo abrir no valor atual
        key={term}
        currentSemester={currentSemester ?? undefined}
        currentYear={currentYear ?? undefined}
      >
        <button
          type="button"
          aria-label={`Semestre letivo ${term}, alterar`}
          className={cn(HALF, 'rounded-l-full pr-1.5 pl-2.5')}
          disabled={isClassLoading}
        >
          <span className="text-sm leading-tight font-medium">{term}</span>
          <CaretUpDownIcon
            weight="bold"
            className="size-3.5 text-foreground/70"
            aria-hidden
          />
        </button>
      </SelectSemesterDialog>
      <button
        type="button"
        aria-label="Atualizar turmas"
        className={cn(HALF, 'rounded-r-full pr-2 pl-1.5')}
        disabled={isClassLoading}
        onClick={() => handleRefreshSubjectInformations()}
      >
        <ArrowsClockwiseIcon
          weight="bold"
          className={cn('size-4', isClassLoading && 'animate-spin')}
          aria-hidden
        />
      </button>
    </div>
  )
}
