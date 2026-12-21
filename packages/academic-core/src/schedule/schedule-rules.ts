import { gradeSlotOf, type GradeRules } from './grade-slot'
import { findConflictingSections, hasTimeConflict } from './time-conflict'
import type { ScheduleSection, ScheduleViolation } from './types'

// Regras do agregado de agenda: no máximo uma turma por disciplina e nenhum
// conflito de horário. Com as regras da EC, uma equivalente também ocupa o
// lugar da disciplina que ela cumpre. Lista vazia quando a agenda é válida.
export function validateSchedule(
  sections: readonly ScheduleSection[],
  rules?: GradeRules,
): ScheduleViolation[] {
  const violations: ScheduleViolation[] = []

  const bySubject = new Map<string, string[]>()
  for (const section of sections) {
    const ids = bySubject.get(section.subjectCode) ?? []
    ids.push(section.id)
    bySubject.set(section.subjectCode, ids)
  }
  for (const [subjectCode, sectionIds] of bySubject) {
    if (sectionIds.length > 1) {
      violations.push({
        code: 'SCHEDULE_DUPLICATE_SUBJECT',
        subjectCode,
        sectionIds,
      })
    }
  }

  if (rules) {
    const bySlot = new Map<string, ScheduleSection[]>()
    for (const section of sections) {
      const slot = gradeSlotOf(section.subjectCode, rules)
      bySlot.set(slot, [...(bySlot.get(slot) ?? []), section])
    }
    for (const [subjectCode, group] of bySlot) {
      if (new Set(group.map((section) => section.subjectCode)).size > 1) {
        violations.push({
          code: 'SCHEDULE_EQUIVALENT_SUBJECT',
          subjectCode,
          sectionIds: group.map((section) => section.id),
        })
      }
    }
  }

  sections.forEach((a, index) => {
    for (const b of sections.slice(index + 1)) {
      if (hasTimeConflict(a.slots, b.slots)) {
        violations.push({
          code: 'SCHEDULE_TIME_CONFLICT',
          sectionIds: [a.id, b.id],
        })
      }
    }
  })

  return violations
}

// O que impede acrescentar a turma à agenda. A própria turma, se já estiver
// na agenda, não é contada.
export function checkScheduleAddition(
  sections: readonly ScheduleSection[],
  candidate: ScheduleSection,
  rules?: GradeRules,
): ScheduleViolation[] {
  const others = sections.filter((section) => section.id !== candidate.id)
  const violations: ScheduleViolation[] = []

  const sameSubject = others.filter(
    (section) => section.subjectCode === candidate.subjectCode,
  )
  if (sameSubject.length > 0) {
    violations.push({
      code: 'SCHEDULE_DUPLICATE_SUBJECT',
      subjectCode: candidate.subjectCode,
      sectionIds: [...sameSubject.map((section) => section.id), candidate.id],
    })
  }

  if (rules) {
    const slot = gradeSlotOf(candidate.subjectCode, rules)
    const sameSlot = others.filter(
      (section) =>
        section.subjectCode !== candidate.subjectCode &&
        gradeSlotOf(section.subjectCode, rules) === slot,
    )
    if (sameSlot.length > 0) {
      violations.push({
        code: 'SCHEDULE_EQUIVALENT_SUBJECT',
        subjectCode: slot,
        sectionIds: [...sameSlot.map((section) => section.id), candidate.id],
      })
    }
  }

  for (const section of findConflictingSections(candidate, others)) {
    violations.push({
      code: 'SCHEDULE_TIME_CONFLICT',
      sectionIds: [section.id, candidate.id],
    })
  }

  return violations
}
