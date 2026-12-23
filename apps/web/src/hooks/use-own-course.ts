import { useCourse } from '@/contexts/course'
import { useCurrentEnrollment } from '@/lib/academic-record/use-academic'
import {
  findCurriculumByPath,
  type CurriculumMatch,
} from '@/utils/find-curriculum-by-path'

export type OwnCourse = Partial<CurriculumMatch> & {
  /** O caminho da grade, como "/medicina-ufc-sobral/2024-1" */
  path?: string
  /** Vem da matrícula, que só muda na Minha área */
  isEnrolled: boolean
}

/** O curso do estudante: o da matrícula ou, sem ela, o salvo no navegador */
export function useOwnCourse(savedCoursePath?: string): OwnCourse {
  const { courses } = useCourse()
  const { enrollment } = useCurrentEnrollment()

  const enrolledPath =
    enrollment && `/${enrollment.course.slug}/${enrollment.curriculum.slug}`
  const enrolled = enrolledPath && findCurriculumByPath(courses, enrolledPath)
  if (enrolled) return { path: enrolledPath, isEnrolled: true, ...enrolled }

  const saved = findCurriculumByPath(courses, savedCoursePath)
  return saved
    ? { path: savedCoursePath, isEnrolled: false, ...saved }
    : { isEnrolled: false }
}
