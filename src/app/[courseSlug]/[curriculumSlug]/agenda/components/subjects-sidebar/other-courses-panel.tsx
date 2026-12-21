'use client'

import { CourseDynamicIcon } from '@/components/course-dynamic-icon'
import { FloyCard } from '@/components/floy'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useClass } from '@/contexts/class'
import { useCourse } from '@/contexts/course'
import { useFilter } from '@/contexts/filter'
import { useSchedule } from '@/contexts/schedule'
import { cn } from '@/lib/utils'
import type { CountsAs, SubjectGroup } from '@/types/class'
import type { Course, Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'
import {
  classifySubject,
  currentCurriculumOf,
  gradeSlotOf,
} from '@/utils/cross-course'
import { normalizeWords } from '@/utils/normalize-words'
import { CalendarBlankIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { SelectedSubjectDialog } from '../selected-subject-dialog'

// Quantos cursos extras uma agenda pode ter
export const MAX_EXTRA_COURSES = 3

/**
 * Aba "Outros cursos": o estudante escolhe cursos extras para a agenda e vê
 * as disciplinas que eles oferecem no semestre, com o que cada uma conta
 * para ele. Funciona com qualquer curso do catálogo.
 */
export function OtherCoursesPanel() {
  const { courses, selectedCourse, selectedCurriculum } = useCourse()
  const { extraClassGroups, isExtraClassLoading } = useClass()
  const { currentSchedule, setScheduleExtraCourses } = useSchedule()
  const { normalizedQueryFilter } = useFilter()

  const extraCourseIds = currentSchedule?.extraCourseIds ?? []
  const extraCourses = extraCourseIds
    .map((id) => courses.find((course) => course.id === id))
    .filter((course): course is Course => !!course)

  const availableCourses = courses.filter(
    (course) =>
      course.id !== selectedCourse?.id && !extraCourseIds.includes(course.id),
  )

  const addCourse = (courseId: string) =>
    setScheduleExtraCourses([...extraCourseIds, courseId])
  const removeCourse = (courseId: string) =>
    setScheduleExtraCourses(extraCourseIds.filter((id) => id !== courseId))

  const freeElectiveHours = selectedCurriculum?.maxOptativeFreeHours

  return (
    <div className="flex w-full flex-col gap-4 md:pt-4">
      <div
        className="flex w-full flex-wrap items-center gap-2"
        id="tour-other-courses"
      >
        {extraCourses.map((course) => (
          <span
            key={course.id}
            className="bg-accent/70 border-border/70 flex h-8 items-center gap-1 rounded-full border pr-1 pl-3 text-xs font-medium"
          >
            {course.name}
            <button
              type="button"
              onClick={() => removeCourse(course.id)}
              className="hover:bg-foreground/10 rounded-full p-1 transition-colors"
              aria-label={`Tirar ${course.name} da agenda`}
            >
              <XIcon weight="bold" className="size-3.5" />
            </button>
          </span>
        ))}
        {extraCourseIds.length < MAX_EXTRA_COURSES &&
          availableCourses.length > 0 && (
            <CoursePicker courses={availableCourses} onPick={addCourse} />
          )}
      </div>

      {extraCourses.length === 0 && (
        <FloyCard state="oi" floySize={48}>
          <p>
            Escolha um curso para ver as turmas dele neste semestre. Disciplinas
            fora da sua grade contam como optativa livre
            {freeElectiveHours
              ? `, e o seu curso aceita até ${freeElectiveHours} h delas`
              : ''}
            . As equivalentes contam como a disciplina da sua grade.
          </p>
        </FloyCard>
      )}

      {isExtraClassLoading && (
        <div className="flex items-center justify-center gap-2 py-4">
          <div className="border-primary h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"></div>
          <span className="text-muted-foreground text-xs font-semibold">
            Carregando turmas dos outros cursos...
          </span>
        </div>
      )}

      {extraCourses.map((course) => (
        <OtherCourseSection
          key={course.id}
          course={course}
          classGroup={extraClassGroups[course.id]?.classGroup}
          query={normalizedQueryFilter}
        />
      ))}
    </div>
  )
}

function CoursePicker({
  courses,
  onPick,
}: {
  courses: Course[]
  onPick: (courseId: string) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="border-border/70 hover:bg-accent flex h-8 items-center gap-1 rounded-full border border-dashed px-3 text-xs font-medium transition-colors"
        >
          <PlusIcon weight="bold" className="size-3.5" />
          Curso
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-1">
        <ul className="flex flex-col">
          {courses.map((course) => (
            <li key={course.id}>
              <button
                type="button"
                className="hover:bg-accent group/course flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm transition-colors"
                onClick={() => {
                  onPick(course.id)
                  setOpen(false)
                }}
              >
                <CourseDynamicIcon
                  name={course.icon}
                  className="text-muted-foreground group-hover/course:text-foreground/90 size-4 shrink-0 transition-colors"
                />
                <span className="min-w-0">{course.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

const KIND_ORDER: Record<CountsAs['kind'], number> = {
  curriculum: 0,
  equivalent: 1,
  'free-elective': 2,
}

function OtherCourseSection({
  course,
  classGroup,
  query,
}: {
  course: Course
  classGroup?: SubjectGroup[]
  query: string
}) {
  const { selectedCurriculum } = useCourse()
  const curriculum = currentCurriculumOf(course)

  // As disciplinas vêm da lista de turmas do curso: assim aparecem também
  // as que não estão na grade dele
  const items = useMemo(() => {
    if (!classGroup || !selectedCurriculum) return []

    return classGroup
      .filter((group) => group.classes.length > 0)
      .map((group) => {
        const subject: Subject = curriculum?.subjects.find(
          (s) => s.code === group.code,
        ) ?? {
          id: group.code,
          code: group.code,
          name: group.name,
          semester: 0,
          duration: 0,
          nature: 'OUTRO',
          type: 'DISCIPLINA',
          branch: [],
          prerequisites: [],
          equivalences: [],
          corequisites: [],
          slug: '',
        }
        return {
          subject,
          countsAs: classifySubject(group.code, selectedCurriculum),
        }
      })
      .filter(({ subject }) => {
        if (!query) return true
        return (
          normalizeWords(subject.name).includes(query) ||
          normalizeWords(subject.code).includes(query)
        )
      })
      .sort(
        (a, b) =>
          KIND_ORDER[a.countsAs.kind] - KIND_ORDER[b.countsAs.kind] ||
          a.subject.name.localeCompare(b.subject.name, 'pt-BR'),
      )
  }, [classGroup, curriculum, selectedCurriculum, query])

  if (!classGroup) return null

  return (
    <section className="flex w-full flex-col gap-2">
      <h3 className="text-foreground/85 font-clash text-xl font-semibold tracking-wider uppercase">
        {course.name}
      </h3>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          {query
            ? 'Nenhuma disciplina com turma bate com a busca.'
            : 'Este curso não tem turmas neste semestre.'}
        </p>
      ) : (
        items.map(({ subject, countsAs }) => (
          <OtherCourseSubjectItem
            key={subject.code}
            subject={subject}
            countsAs={countsAs}
          />
        ))
      )}
    </section>
  )
}

function OtherCourseSubjectItem({
  subject,
  countsAs,
}: {
  subject: Subject
  countsAs: CountsAs
}) {
  const { selectedCurriculum } = useCourse()
  const { scheduleClasses } = useSchedule()

  const slot = gradeSlotOf({ code: subject.code, countsAs })
  const scheduled = scheduleClasses.find((cls) => cls.code === subject.code)
  const slotTaken =
    !scheduled && scheduleClasses.some((cls) => gradeSlotOf(cls) === slot)

  const slotName = selectedCurriculum?.subjects.find((s) => s.code === slot)

  return (
    <SelectedSubjectDialog subject={subject}>
      <button
        type="button"
        className={cn(
          'bg-accent/70 border-border/50 hover:border-border hover:bg-accent/90 text-foreground/90 flex w-full flex-col items-start gap-1 rounded-md border px-3 py-3 text-left transition-all',
          scheduled &&
            'border-blue-300 bg-blue-300/20 dark:border-blue-400/50 dark:bg-blue-400/30',
        )}
      >
        <span className="text-foreground text-sm">
          {capitalizeWords(subject.name)}
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground font-mono text-xs">
            {subject.code}
          </span>
          <CountsAsChip
            countsAs={countsAs}
            slotName={slotName ? capitalizeWords(slotName.name) : slot}
          />
        </span>
        {scheduled && (
          <span className="flex items-center gap-1 text-xs">
            <CalendarBlankIcon weight="bold" className="size-4" /> Agendado
          </span>
        )}
        {slotTaken && (
          <span className="text-muted-foreground text-xs">
            Você já tem uma turma de{' '}
            {slotName ? capitalizeWords(slotName.name) : slot} na agenda
          </span>
        )}
      </button>
    </SelectedSubjectDialog>
  )
}

function CountsAsChip({
  countsAs,
  slotName,
}: {
  countsAs: CountsAs
  slotName: string
}) {
  const styles: Record<CountsAs['kind'], string> = {
    curriculum:
      'border-blue-400/40 bg-blue-500/15 text-blue-800 dark:text-blue-300',
    equivalent:
      'border-emerald-400/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
    'free-elective':
      'border-violet-400/40 bg-violet-500/15 text-violet-800 dark:text-violet-300',
  }

  const label =
    countsAs.kind === 'curriculum'
      ? 'Da sua grade'
      : countsAs.kind === 'equivalent'
        ? `Equivale a ${slotName}`
        : 'Optativa livre'

  return (
    <span
      className={cn(
        'rounded-md border px-1.5 py-0.5 text-[11px] font-semibold',
        styles[countsAs.kind],
      )}
    >
      {label}
    </span>
  )
}
