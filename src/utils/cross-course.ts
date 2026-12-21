import type {
  ClassSection,
  CountsAs,
  ScheduledClass,
  StorageClass,
  SubjectGroup,
} from '@/types/class'
import type { CurriculumStructure } from '@/types/course'
import type { Schedule } from '@/types/schedule'

// Regras da agenda com turmas de outros cursos. Nada aqui conhece um curso
// pelo nome: tudo sai da EC do estudante e das listas de turmas de cada curso.
// O módulo só importa tipos, para rodar nos testes com `node --test`.

export const SCHEDULE_SCHEMA_VERSION = 2

/**
 * O que uma disciplina conta para o estudante da EC informada:
 * - `curriculum`: o código está na EC;
 * - `equivalent`: a EC grava esse código como equivalente de uma disciplina
 *   dela (D22: só na direção gravada, sem encadear);
 * - `free-elective`: qualquer outra, conta como optativa livre.
 */
export function classifySubject(
  code: string,
  curriculum: Pick<CurriculumStructure, 'subjects'>,
): CountsAs {
  if (curriculum.subjects.some((subject) => subject.code === code)) {
    return { kind: 'curriculum' }
  }

  const target = curriculum.subjects.find((subject) =>
    subject.equivalences?.includes(code),
  )
  if (target) return { kind: 'equivalent', forCode: target.code }

  return { kind: 'free-elective' }
}

/**
 * Disciplina da grade que a turma ocupa na agenda. Uma agenda tem no máximo
 * uma turma por disciplina da grade: Cálculo I e um equivalente dele não
 * entram juntos. Optativas livres ocupam o próprio código.
 */
export function gradeSlotOf(
  cls: Pick<ScheduledClass, 'code' | 'countsAs'>,
): string {
  return cls.countsAs?.kind === 'equivalent' ? cls.countsAs.forCode : cls.code
}

/**
 * Chave natural de uma turma: a mesma turma aparece na lista de mais de um
 * curso (D12), e o `id` da coleta é aleatório.
 */
export function sectionKey(
  section: Pick<ClassSection, 'code' | 'sectionId' | 'term'>,
): string {
  return `${section.code}|${section.sectionId}|${section.term}`
}

export type CourseClassSource = {
  courseId: string
  data: StorageClass
}

/**
 * Junta as listas de turmas de vários cursos num só grupo por disciplina.
 * A primeira fonte vence quando a mesma turma aparece de novo, então passe o
 * curso da agenda primeiro. Cada turma guarda de qual curso veio
 * (`offeringCourseId`) e a reserva de vagas de cada curso que a lista
 * (`offers`).
 */
export function mergeCourseClassGroups(
  sources: CourseClassSource[],
): SubjectGroup[] {
  const groups = new Map<string, SubjectGroup>()
  const sections = new Map<string, ClassSection>()

  for (const { courseId, data } of sources) {
    for (const group of data.classGroup) {
      let merged = groups.get(group.code)
      if (!merged) {
        merged = { code: group.code, name: group.name, classes: [] }
        groups.set(group.code, merged)
      }

      for (const section of group.classes) {
        const key = sectionKey(section)
        const offer = { courseId, reservedSeats: section.reservedSeats }
        const existing = sections.get(key)

        if (existing) {
          if (!existing.offers?.some((o) => o.courseId === courseId)) {
            existing.offers = [...(existing.offers ?? []), offer]
          }
          continue
        }

        const tagged: ClassSection = {
          ...section,
          offeringCourseId: courseId,
          offers: [offer],
        }
        sections.set(key, tagged)
        merged.classes.push(tagged)
      }
    }
  }

  return [...groups.values()]
}

/**
 * Leva uma agenda para o formato 2: cada turma ganha o que conta para o
 * estudante, e a agenda ganha a lista de cursos extras. Não mexe em id,
 * nome, cores, ordem das turmas nem `updatedAt`. Agendas já migradas voltam
 * como estão.
 */
export function migrateSchedule(
  schedule: Schedule,
  curriculum: Pick<CurriculumStructure, 'subjects'>,
): Schedule {
  if ((schedule.schemaVersion ?? 1) >= SCHEDULE_SCHEMA_VERSION) return schedule

  return {
    ...schedule,
    schemaVersion: SCHEDULE_SCHEMA_VERSION,
    extraCourseIds: schedule.extraCourseIds ?? [],
    classes: schedule.classes.map((cls) => ({
      ...cls,
      countsAs: cls.countsAs ?? classifySubject(cls.code, curriculum),
    })),
  }
}

export function needsMigration(schedule: Schedule): boolean {
  return (schedule.schemaVersion ?? 1) < SCHEDULE_SCHEMA_VERSION
}
