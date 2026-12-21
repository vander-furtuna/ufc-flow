'use client'

import SelectSemesterDialog from '@/components/dialogs/select-semester-dialog'
import { useClass } from '@/contexts/class'
import { cn } from '@/lib/utils'
import { ArrowsClockwiseIcon, CaretUpDownIcon } from '@phosphor-icons/react'

/**
 * Seletor de semestre igual ao da barra lateral da disciplina na grade:
 * abre o diálogo de semestre e tem o botão de atualizar as turmas ao lado.
 */
export function SemesterSelector() {
  const {
    currentYear,
    currentSemester,
    isClassLoading,
    handleRefreshSubjectInformations,
  } = useClass()

  return (
    <div className="flex items-stretch gap-0.5" id="tour-semester-selector">
      <SelectSemesterDialog
        // Remonta quando o semestre muda para o diálogo abrir no valor atual
        key={`${currentYear}-${currentSemester}`}
        currentSemester={currentSemester ?? undefined}
        currentYear={currentYear ?? undefined}
      >
        <button
          className="bg-accent/50 border-border/50 hover:bg-accent/80 flex items-center gap-1 rounded-l-full border py-1 pr-1.5 pl-2.5 transition-colors disabled:opacity-70"
          disabled={isClassLoading}
          aria-label="Alterar semestre letivo"
        >
          <span className="text-sm leading-tight font-medium">{`${currentYear}.${currentSemester}`}</span>

          <CaretUpDownIcon
            weight="bold"
            className="text-foreground/70 size-3.5"
          />
        </button>
      </SelectSemesterDialog>

      <button
        className="bg-accent/50 border-border/50 hover:bg-accent/80 flex items-center gap-1 rounded-r-full border py-1 pr-2 pl-1.5 disabled:opacity-70"
        disabled={isClassLoading}
        onClick={handleRefreshSubjectInformations}
        aria-label="Atualizar turmas"
      >
        <ArrowsClockwiseIcon
          weight="bold"
          className={cn('size-4', isClassLoading && 'animate-spin')}
        />
      </button>
    </div>
  )
}
