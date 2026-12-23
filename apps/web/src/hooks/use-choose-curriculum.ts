import { useRouter } from 'next/navigation'

import { saveSlugToCookie } from '@/services/slug/save-slug'

import { useOwnCourse } from './use-own-course'

/** "/medicina-ufc-sobral/2024-1" e "/medicina-ufc-sobral/2017-1" são o mesmo */
export function isSameCourse(path: string, otherPath: string) {
  return path.split('/')[1] === otherPath.split('/')[1]
}

/**
 * Abre uma grade. A primeira escolhida, ou outra grade do próprio curso, vira o
 * curso salvo; as de outros cursos são só visita e não trocam o do estudante.
 */
export function useChooseCurriculum(savedCoursePath?: string) {
  const router = useRouter()
  const own = useOwnCourse(savedCoursePath)

  return async (path: string) => {
    if (!own.path || isSameCourse(path, own.path)) {
      try {
        await saveSlugToCookie(path)
      } catch (error) {
        console.error('Error saving slug to cookie:', error)
      }
    }
    router.push(path)
  }
}
