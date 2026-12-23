import type { Subject } from '@/types/course'

const uniqueSorted = (values: number[]) =>
  [...new Set(values)].sort((a, b) => a - b)

/** Semestres que têm disciplina na grade, em ordem crescente */
export function getSemesters(
  subjects: Pick<Subject, 'semester'>[] = [],
): number[] {
  return uniqueSorted(subjects.map((subject) => subject.semester))
}

/** Cargas horárias que aparecem na grade, em ordem crescente */
export function getDurations(
  subjects: Pick<Subject, 'duration'>[] = [],
): number[] {
  return uniqueSorted(subjects.map((subject) => subject.duration))
}
