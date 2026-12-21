import { SCHEDULE_MAX_EXTRA_COURSES } from '@ufc-flow/contracts'

import type { ScheduledClass } from '@/types/class'
import type { Course } from '@/types/course'
import type { Schedule } from '@/types/schedule'

import { termOf } from './schedule-mapper'

export type CourseOption = {
  courseSlug: string
  curriculumSlug: string
  courseName: string
  // Disciplinas da agenda que existem na EC desse curso
  matches: number
}

export type ImportCandidate = {
  schedule: Schedule
  term: string
  // A primeira é a sugerida
  options: CourseOption[]
  // Agenda antiga cuja EC existe em mais de um curso: o usuário confirma
  ambiguous: boolean
  // Slugs dos cursos extras da agenda, para a importação
  extraCourses: string[]
  // Outros cursos cujas listas podem ter turmas da agenda: os extras e os que
  // trouxeram cada turma (o curso extra pode ter saído da lista depois)
  otherCourses: { id: string; slug: string }[]
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Agendas locais que podem ir para a conta. Agendas antigas só sabiam o id da
// EC, que se repete entre cursos: aí as opções vêm ordenadas pelas turmas
// que batem, como no hotfix (resolve-schedule-course).
export function findImportCandidates(
  schedules: readonly Schedule[],
  courses: readonly Course[],
): ImportCandidate[] {
  return schedules.flatMap((schedule): ImportCandidate[] => {
    if (schedule.classes.length === 0 || !UUID.test(schedule.id)) return []
    const codes = new Set(schedule.classes.map((cls) => cls.code))
    const options = courses
      .flatMap((course) =>
        course.curriculumStructures
          .filter((curriculum) =>
            schedule.courseSlug && schedule.curriculumSlug
              ? course.slug === schedule.courseSlug &&
                curriculum.slug === schedule.curriculumSlug
              : curriculum.id === schedule.courseId,
          )
          .map((curriculum) => ({
            courseSlug: course.slug,
            curriculumSlug: curriculum.slug,
            courseName: course.name,
            matches: curriculum.subjects.filter((subject) =>
              codes.has(subject.code),
            ).length,
          })),
      )
      .sort(
        (a, b) =>
          b.matches - a.matches || a.courseName.localeCompare(b.courseName),
      )
    if (options.length === 0) return []
    const extraIds = schedule.extraCourseIds ?? []
    const otherIds = new Set([
      ...extraIds,
      ...schedule.classes.flatMap((cls) => cls.offeringCourseId ?? []),
    ])
    return [
      {
        schedule,
        term: termOf(schedule),
        options,
        ambiguous: options.length > 1,
        extraCourses: extraIds
          .flatMap((id) => courses.find((course) => course.id === id) ?? [])
          .map((course) => course.slug)
          .slice(0, SCHEDULE_MAX_EXTRA_COURSES),
        otherCourses: courses
          .filter((course) => otherIds.has(course.id))
          .map(({ id, slug }) => ({ id, slug })),
      },
    ]
  })
}

export const sectionKey = (code: string, sectionCode: string) =>
  `${code}|${sectionCode}`

// Turmas que as listas coletadas do semestre não têm
export function missingClasses(
  schedule: Schedule,
  available: ReadonlySet<string>,
): ScheduledClass[] {
  return schedule.classes.filter(
    (cls) => !available.has(sectionKey(cls.code, cls.sectionId)),
  )
}
