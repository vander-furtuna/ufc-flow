import {
  classifySubject,
  type GradeRules,
  type RequirementExpr,
} from '@ufc-flow/academic-core'

import type { ClassSection, StorageClass, SubjectGroup } from '@/types/class'
import type { CurriculumStructure } from '@/types/course'
import type { Schedule } from '@/types/schedule'

// Turmas de outros cursos na agenda (D107). As regras moram no academic-core;
// aqui ficam a ponte com o formato do front e a junção das listas de turmas.

// Formato das agendas do IndexedDB, o mesmo da v1: 2 = turmas de outros cursos
export const SCHEDULE_SCHEMA_VERSION = 2

type CurriculumSubjects = Pick<CurriculumStructure, 'subjects'>

export function gradeRulesOf(curriculum: CurriculumSubjects): GradeRules {
  return {
    subjectCodes: new Set(curriculum.subjects.map((subject) => subject.code)),
    equivalences: new Map(
      curriculum.subjects.flatMap((subject): [string, RequirementExpr][] => {
        // Só a equivalência com `E` traz a expressão; nas outras, qualquer
        // código da lista basta
        if (subject.equivalenceExpr) {
          return [[subject.code, subject.equivalenceExpr]]
        }
        const codes = subject.equivalences ?? []
        if (codes.length === 0) return []
        return [
          [
            subject.code,
            {
              kind: 'or',
              items: codes.map((code) => ({ kind: 'subject', code })),
            },
          ],
        ]
      }),
    ),
  }
}

// A mesma turma aparece na lista de mais de um curso (D12). Os ids só são
// iguais quando as duas listas vieram da API.
const naturalKey = (section: ClassSection) =>
  `${section.code}|${section.sectionId}|${section.term}`

export type CourseClassSource = { courseId: string; data: StorageClass }

// Junta as listas de turmas por disciplina, sem repetir turma. A primeira
// fonte vence, então o curso da agenda vem primeiro; a exceção é a turma que
// ele leu do SIGAA e outro curso tem da API, que fica com o id da API.
export function mergeCourseClassGroups(
  sources: readonly CourseClassSource[],
): SubjectGroup[] {
  const groups = new Map<string, SubjectGroup>()
  const sections = new Map<string, ClassSection>()

  for (const { courseId, data } of sources) {
    const source = data.source ?? 'sigaa'
    for (const group of data.classGroup) {
      const merged = groups.get(group.code) ?? {
        code: group.code,
        name: group.name,
        classes: [],
      }
      groups.set(group.code, merged)

      for (const section of group.classes) {
        const offer = { courseId, reservedSeats: section.reservedSeats }
        const existing = sections.get(naturalKey(section))
        if (!existing) {
          const tagged: ClassSection = {
            ...section,
            offeringCourseId: courseId,
            offers: [offer],
            source,
          }
          sections.set(naturalKey(section), tagged)
          merged.classes.push(tagged)
          continue
        }
        if (!existing.offers?.some((item) => item.courseId === courseId)) {
          existing.offers = [...(existing.offers ?? []), offer]
        }
        if (existing.source === 'sigaa' && source === 'api') {
          existing.id = section.id
          existing.source = 'api'
        }
      }
    }
  }

  return [...groups.values()]
}

export const needsMigration = (schedule: Schedule) =>
  (schedule.schemaVersion ?? 1) < SCHEDULE_SCHEMA_VERSION

// Leva uma agenda local para o formato 2, sem mexer em id, nome, cores, ordem
// das turmas nem data de edição. A já migrada (aqui ou na v1) volta como está.
export function migrateSchedule(
  schedule: Schedule,
  curriculum: CurriculumSubjects,
): Schedule {
  if (!needsMigration(schedule)) return schedule
  const rules = gradeRulesOf(curriculum)
  return {
    ...schedule,
    schemaVersion: SCHEDULE_SCHEMA_VERSION,
    extraCourseIds: schedule.extraCourseIds ?? [],
    classes: schedule.classes.map((cls) => ({
      ...cls,
      countsAs: classifySubject(cls.code, rules),
    })),
  }
}
