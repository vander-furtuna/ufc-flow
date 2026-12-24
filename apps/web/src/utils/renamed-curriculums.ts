type CurriculumKey = { courseSlug: string; curriculumSlug: string }

/**
 * Grades que mudaram de endereço. O endereço antigo continua em links, no curso
 * salvo e nas agendas dos alunos: não remova as entradas daqui.
 */
const RENAMED_CURRICULUMS: (CurriculumKey & { renamedTo: string })[] = [
  // A grade é a 2025.1; o endereço tinha saído com o ano errado
  {
    courseSlug: 'ciencias-economicas',
    curriculumSlug: '2005-1',
    renamedTo: '2025-1',
  },
  // O código no SIGAA é 2026.1; o Flow usava o período em que ela entrou em vigor
  {
    courseSlug: 'psicologia-ufc-sobral',
    curriculumSlug: '2025-1',
    renamedTo: '2026-1',
  },
]

/** O endereço atual da grade, ou `null` se ele não mudou */
export function getRenamedCurriculumSlug(
  courseSlug?: string,
  curriculumSlug?: string,
): string | null {
  return (
    RENAMED_CURRICULUMS.find(
      (renamed) =>
        renamed.courseSlug === courseSlug &&
        renamed.curriculumSlug === curriculumSlug,
    )?.renamedTo ?? null
  )
}

/** Troca o endereço antigo em um caminho como "/curso/grade/agenda" */
export function getRenamedPath(pathname: string): string | null {
  const [, courseSlug, curriculumSlug, ...rest] = pathname.split('/')
  const renamed = getRenamedCurriculumSlug(courseSlug, curriculumSlug)
  return renamed && ['', courseSlug, renamed, ...rest].join('/')
}
