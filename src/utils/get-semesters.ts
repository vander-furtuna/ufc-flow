import type { Subject } from '@/types/course'

/** Semestres que têm disciplina na grade, em ordem crescente */
export function getSemesters(
  subjects: Pick<Subject, 'semester'>[] = [],
): number[] {
  return [...new Set(subjects.map((subject) => subject.semester))].sort(
    (a, b) => a - b,
  )
}
