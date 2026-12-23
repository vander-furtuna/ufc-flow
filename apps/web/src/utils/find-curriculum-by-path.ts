import type { Course, CurriculumStructure } from '@/types/course'

export type CurriculumMatch = {
  course: Course
  curriculum: CurriculumStructure
}

/** O curso e a grade de um caminho como "/medicina-ufc-sobral/2024-1" */
export function findCurriculumByPath(
  courses: Course[],
  path?: string,
): CurriculumMatch | null {
  const [, courseSlug, curriculumSlug] = path?.split('/') ?? []
  const course = courses.find(({ slug }) => slug === courseSlug)
  const curriculum = course?.curriculumStructures.find(
    ({ slug }) => slug === curriculumSlug,
  )
  return course && curriculum ? { course, curriculum } : null
}
