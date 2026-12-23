import type { CurriculumStructure } from '../types/course.ts'

type Curriculum = Pick<
  CurriculumStructure,
  'slug' | 'effectiveTerm' | 'isCurrent'
>

/** O semestre antes de "2024.1" é "2023.2" */
function getPreviousTerm(term: string) {
  const [year, semester] = term.split('.').map(Number)
  return semester === 1 ? `${year - 1}.2` : `${year}.1`
}

/**
 * Quando a grade valeu, como "Em vigor de 2017.1 a 2023.2". Sem a data de
 * entrada em vigor da grade, retorna `null`: o nome dela não serve de base,
 * porque a "2012.2B" de Odontologia, por exemplo, só entrou em vigor em 2018.2.
 */
export function getEffectivePeriod(
  curriculum: Curriculum,
  curriculums: Curriculum[],
): string | null {
  const start = curriculum.effectiveTerm
  if (!start) return null

  const others = curriculums.filter(({ slug }) => slug !== curriculum.slug)
  // Uma grade sem data pode ter vindo logo depois desta, se ela não é a vigente
  if (
    !curriculum.isCurrent &&
    others.some(({ effectiveTerm }) => !effectiveTerm)
  )
    return null

  const [next] = others
    .flatMap(({ effectiveTerm }) => effectiveTerm ?? [])
    .filter((term) => term > start)
    .sort()

  return next
    ? `Em vigor de ${start} a ${getPreviousTerm(next)}`
    : `Em vigor desde ${start}`
}
