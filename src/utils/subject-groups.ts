import type { Branch, CurriculumStructure, Subject } from '@/types/course'

import { capitalizeWords } from './capitalize-words.ts'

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

type ElectiveInfo = Pick<Subject, 'nature' | 'type' | 'branchRelations'>

// O SIGAA também marca como optativa o que não é livre escolha: os internatos
// de Medicina e as obrigatórias de cada ênfase em Psicologia
export const isElective = ({ nature, type, branchRelations }: ElectiveInfo) =>
  nature === 'OPTATIVA' &&
  type !== 'ESTÁGIO' &&
  !branchRelations?.some((relation) => relation.nature === 'OBRIGATÓRIA')

/**
 * Códigos das optativas sem semestre sugerido. O SIGAA põe essas optativas no
 * último semestre da grade; se a maioria está lá, o semestre não diz nada
 * sobre quando cursar. Optativas em outros semestres mantêm o seu.
 */
export function getUnscheduledElectives(
  subjects: (ElectiveInfo & Pick<Subject, 'code' | 'semester'>)[] = [],
): Set<string> {
  const electives = subjects.filter(isElective)
  const lastSemester = Math.max(0, ...subjects.map((s) => s.semester))
  const inLast = electives.filter((s) => s.semester === lastSemester)

  if (inLast.length * 2 <= electives.length) return new Set()
  return new Set(inLast.map((subject) => subject.code))
}

/**
 * Horas de optativas que o curso exige. Fica indefinido quando o total do
 * SIGAA inclui internatos ou obrigatórias de ênfase.
 */
export function getRequiredElectiveHours(
  curriculum?: Pick<CurriculumStructure, 'optativeHours' | 'subjects'> | null,
): number | undefined {
  const includesMandatory = curriculum?.subjects.some(
    (subject) => subject.nature === 'OPTATIVA' && !isElective(subject),
  )
  return includesMandatory ? undefined : curriculum?.optativeHours || undefined
}

type Curriculum = Pick<
  CurriculumStructure,
  'branchs' | 'optativeHours' | 'subjects'
>

/**
 * Regra de um grupo de escolha, como "Escolha 2 de 4.". Fica indefinida nas
 * vertentes e ênfases, que não têm número de componentes a escolher.
 */
export function getChoiceRule(
  branch: Branch,
  curriculum: Pick<Curriculum, 'branchs' | 'subjects'>,
): string | undefined {
  const { id, minComponents, maxComponents, parentBranchId } = branch
  if (!minComponents) return undefined

  const total = curriculum.subjects.filter((s) => s.branch.includes(id)).length
  const atLeast = maxComponents === minComponents ? '' : 'pelo menos '
  const parent = curriculum.branchs.find((b) => b.id === parentBranchId)

  return [
    `Escolha ${atLeast}${minComponents} de ${total}.`,
    parent && `Só para a ênfase ${capitalizeWords(parent.name)}.`,
    branch.note,
  ]
    .filter(Boolean)
    .join(' ')
}

export type SubjectSection<T extends Subject> = {
  key: string
  kind: 'semester' | 'choice' | 'electives'
  title: string
  description?: string
  subjects: T[]
}

/**
 * Divide as disciplinas da visão por semestre: os semestres, depois os grupos
 * de escolha e, por fim, as optativas sem semestre sugerido. Cada disciplina
 * aparece em uma seção só. `subjects` pode vir filtrado; as regras saem da
 * grade inteira.
 */
export function getSemesterSections<T extends Subject>(
  subjects: T[],
  curriculum?: Curriculum | null,
): SubjectSection<T>[] {
  if (!curriculum) return []

  const remaining = new Set(subjects)
  const take = (matches: (subject: T) => boolean) => {
    const taken = [...remaining].filter(matches)
    taken.forEach((subject) => remaining.delete(subject))
    return taken
  }

  const choices = curriculum.branchs
    .filter((branch) => branch.minComponents)
    .map((branch) => ({
      key: `choice-${branch.id}`,
      kind: 'choice' as const,
      title: branch.name,
      description: getChoiceRule(branch, curriculum),
      subjects: take((subject) => subject.branch.includes(branch.id)),
    }))

  const unscheduled = getUnscheduledElectives(curriculum.subjects)
  const requiredHours = getRequiredElectiveHours(curriculum)
  const electives = {
    key: 'electives',
    kind: 'electives' as const,
    title: 'Optativas',
    description: requiredHours
      ? `O curso exige pelo menos ${requiredHours} h de optativas.`
      : undefined,
    subjects: take((subject) => unscheduled.has(subject.code)),
  }

  const semesters = getSemesters([...remaining]).map((period) => ({
    key: `semester-${period}`,
    kind: 'semester' as const,
    title: `${period}º Período`,
    subjects: take((subject) => subject.semester === period),
  }))

  return [...semesters, ...choices, electives].filter(
    (section) => section.subjects.length > 0,
  )
}
