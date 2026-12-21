'use client'

import { NotificationBell } from '@/components/notifications/notification-bell'
import { UserMenu } from '@/components/user-menu'
import { useCourse } from '@/contexts/course'
import { useSchedule } from '@/contexts/schedule'
import { cn } from '@/lib/utils'

import { SemesterSelector } from './semester-selector'

// Cabeçalho compacto da agenda (Figma "Schedule Planner v2 — Cabeçalho"):
// o nome do curso numa linha e, embaixo, o semestre, a grade usada e quantos
// cursos extras a agenda tem. No celular, o sino e a conta ficam ao lado do
// nome, porque a barra de baixo não tem espaço para eles.
export function CourseHeader({
  isMobile = false,
  onShowExtras,
}: {
  isMobile?: boolean
  onShowExtras: () => void
}) {
  const { selectedCourse, selectedCurriculum } = useCourse()
  const { currentSchedule } = useSchedule()
  const extraCount = currentSchedule?.extraCourseIds?.length ?? 0

  return (
    <div
      className="flex w-full min-w-0 shrink-0 flex-col gap-2.5"
      id="tour-course-header"
    >
      <div className="flex w-full min-w-0 items-center gap-2">
        <h1
          className={cn(
            'min-w-0 flex-1 truncate font-clash font-semibold',
            isMobile ? 'text-xl' : 'text-2xl',
          )}
          title={selectedCourse?.name}
        >
          {selectedCourse?.name}
        </h1>
        {isMobile && (
          <>
            <NotificationBell />
            <UserMenu />
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <SemesterSelector />
        {selectedCurriculum?.period && (
          <span className="flex h-7 items-center rounded-full border border-border/70 bg-accent/70 px-2.5 text-xs font-medium text-muted-foreground">
            Grade {selectedCurriculum.period}
          </span>
        )}
        {extraCount > 0 && (
          <button
            type="button"
            onClick={onShowExtras}
            className="flex h-7 items-center rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 text-xs font-medium text-cyan-800 transition-colors hover:bg-cyan-500/25 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-cyan-300"
          >
            +{extraCount} {extraCount === 1 ? 'curso' : 'cursos'}
          </button>
        )}
      </div>
    </div>
  )
}
