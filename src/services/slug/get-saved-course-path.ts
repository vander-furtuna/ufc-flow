import { cookies } from 'next/headers'

import {
  parseSavedCoursePath,
  SAVED_COURSE_COOKIE,
} from '@/config/saved-course'
import { findCurriculumByPath } from '@/utils/find-curriculum-by-path'

/**
 * O curso salvo do estudante, lido no servidor porque o cookie é httpOnly. Uma
 * grade que não existe mais conta como nenhuma, para a próxima ser salva.
 */
export async function getSavedCoursePath(): Promise<string | undefined> {
  const cookieStore = await cookies()
  const path = parseSavedCoursePath(cookieStore.get(SAVED_COURSE_COOKIE)?.value)
  return findCurriculumByPath(path) ? path : undefined
}
