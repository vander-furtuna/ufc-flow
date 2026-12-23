import type { CurriculumStructure, Subject } from '@/types/course'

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
const isElective = ({ nature, type, branchRelations }: ElectiveInfo) =>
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
