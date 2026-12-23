import type { Course } from '../types/course.ts'
import { normalizeWords } from './normalize-words.ts'

/** Cursos com todas as palavras da busca no nome, na cidade ou nas grades */
export function searchCourses(courses: Course[], query: string): Course[] {
  const words = normalizeWords(query).split(/\s+/).filter(Boolean)

  return courses.filter((course) => {
    if (!course.isActive) return false
    const text = normalizeWords(
      [
        course.name,
        ...course.curriculumStructures.flatMap(({ period, city }) => [
          period,
          city,
        ]),
      ].join(' '),
    )
    return words.every((word) => text.includes(word))
  })
}
