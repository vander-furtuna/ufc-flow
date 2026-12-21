'use client'

import { useCourse } from '@/contexts/course'
import { useSchedule } from '@/contexts/schedule'
import { cn } from '@/lib/utils'
import { SemesterSelector } from './semester-selector'

/**
 * Cabeçalho compacto do curso na agenda: nome numa linha e, ao lado do
 * semestre, a grade usada e quantos cursos extras a agenda tem.
 */
export function CourseHeader({
  isMobile = false,
  onShowExtras,
}: {
  isMobile?: boolean
  onShowExtras?: () => void
}) {
  const { selectedCourse, selectedCurriculum } = useCourse()
  const { currentSchedule } = useSchedule()
  const extraCount = currentSchedule?.extraCourseIds?.length ?? 0

  return (
    <div
      className="flex w-full min-w-0 flex-col gap-2.5"
      id="tour-course-header"
    >
      <h2
        className={cn(
          'text-foreground/90 font-clash truncate font-semibold',
          isMobile ? 'text-xl' : 'text-2xl',
        )}
        title={selectedCourse?.name}
      >
        {selectedCourse?.name}
      </h2>
      <div className="flex flex-wrap items-center gap-1.5">
        <SemesterSelector />
        {selectedCurriculum?.period && (
          <span className="bg-accent/70 border-border/70 text-muted-foreground flex h-7 items-center rounded-full border px-2.5 text-xs font-medium">
            Grade {selectedCurriculum.period}
          </span>
        )}
        {extraCount > 0 && (
          <button
            type="button"
            onClick={onShowExtras}
            className="flex h-7 items-center rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 text-xs font-medium text-cyan-800 transition-colors hover:bg-cyan-500/25 dark:text-cyan-300"
          >
            +{extraCount} {extraCount === 1 ? 'curso' : 'cursos'}
          </button>
        )}
      </div>
    </div>
  )
}
