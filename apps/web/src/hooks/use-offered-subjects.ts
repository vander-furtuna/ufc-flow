import { useMemo } from 'react'

import { useClass } from '@/contexts/class'
import { useTools } from '@/contexts/tools'
import type { Subject } from '@/types/course'

/**
 * Aplica o filtro de disponibilidade e diz quais disciplinas têm turma no
 * semestre escolhido. As sem turma ficam esmaecidas na tela.
 */
export function useOfferedSubjects(subjects?: Subject[]) {
  const { availability, highlightUnavailable } = useTools()
  const { currentClassGroup } = useClass()

  return useMemo(() => {
    return subjects
      ?.map((subject) => {
        const subjectClass = currentClassGroup?.classGroup?.find(
          (s) => s.code === subject.code,
        )

        if (availability === 'available' && !subjectClass) {
          if (!subjectClass && !(subject.type !== 'DISCIPLINA')) {
            return null
          }
        }

        if (availability === 'unavailable') {
          if (subjectClass || subject.type !== 'DISCIPLINA') {
            return null
          }
        }

        const isUnavailable =
          currentClassGroup && !subjectClass && subject.type === 'DISCIPLINA'

        return {
          ...subject,
          isActive: !isUnavailable || !highlightUnavailable,
        }
      })
      .filter((subject) => subject !== null)
  }, [subjects, availability, currentClassGroup, highlightUnavailable])
}
