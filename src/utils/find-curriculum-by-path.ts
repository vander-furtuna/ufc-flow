import { COURSES_DATA } from '@/data/courses'

import type { Course, CurriculumStructure } from '@/types/course'

export type CurriculumMatch = {
  course: Course
  curriculum: CurriculumStructure
}

/** O curso e a grade de um caminho como "/medicina-ufc-sobral/2024-1" */
export function findCurriculumByPath(path?: string): CurriculumMatch | null {
  const [, courseSlug, curriculumSlug] = path?.split('/') ?? []
  const course = COURSES_DATA.find(({ slug }) => slug === courseSlug)
  const curriculum = course?.curriculumStructures.find(
    ({ slug }) => slug === curriculumSlug,
  )
  return course && curriculum ? { course, curriculum } : null
}
