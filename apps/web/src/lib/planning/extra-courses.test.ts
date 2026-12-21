import { gradeSlotOf } from '@ufc-flow/academic-core'
import { describe, expect, it } from 'vitest'

import type { ClassSection, StorageClass } from '@/types/class'
import type { Course, Subject } from '@/types/course'
import type { Schedule } from '@/types/schedule'

import {
  courseAbbreviation,
  findSubjectInCourses,
  gradeRulesOf,
  mergeCourseClassGroups,
  migrateSchedule,
  needsMigration,
  SCHEDULE_SCHEMA_VERSION,
} from './extra-courses'

const subject = (code: string, rest: Partial<Subject> = {}) =>
  ({ code, equivalences: [], ...rest }) as unknown as Subject

const curriculum = {
  subjects: [
    subject('SBL0057'),
    subject('SBL0080', { equivalences: ['EEL0072', 'EEL0073'] }),
    subject('SBL0090', {
      equivalences: ['EEL0001', 'EEL0002'],
      equivalenceExpr: {
        kind: 'and',
        items: [
          { kind: 'subject', code: 'EEL0001' },
          { kind: 'subject', code: 'EEL0002' },
        ],
      },
    }),
  ],
}

const section = (
  sectionId: string,
  id: string,
  reservedSeats = 20,
): ClassSection => ({
  id,
  term: '2026.2',
  sectionId,
  instructors: [],
  reservedSeats,
  schedule: [],
  validity: { startDate: '', endDate: '' },
  code: 'SBL0057',
  name: 'CÁLCULO I',
})

const listOf = (
  classes: ClassSection[],
  source?: StorageClass['source'],
): StorageClass => ({
  year: 2026,
  semester: 2,
  classGroup: [{ code: 'SBL0057', name: 'CÁLCULO I', classes }],
  ...(source ? { source } : {}),
})

describe('gradeRulesOf', () => {
  it('a lista vale como OU, e a equivalência com E não ocupa a vaga sozinha', () => {
    const rules = gradeRulesOf(curriculum)
    expect(gradeSlotOf('EEL0072', rules)).toBe('SBL0080')
    expect(gradeSlotOf('EEL0073', rules)).toBe('SBL0080')
    expect(gradeSlotOf('EEL0001', rules)).toBe('EEL0001')
    expect(gradeSlotOf('PSI0001', rules)).toBe('PSI0001')
  })
})

describe('mergeCourseClassGroups', () => {
  it('junta as listas sem repetir a turma e guarda as reservas', () => {
    const own = listOf([section('01', 'a'), section('03', 'c', 20)], 'api')
    const [group, ...rest] = mergeCourseClassGroups([
      { courseId: 'ec', data: own },
      {
        courseId: 'ee',
        data: listOf([section('02', 'b'), section('03', 'c', 5)], 'api'),
      },
    ])
    expect(rest).toEqual([])
    expect(
      group!.classes.map((cls) => [cls.sectionId, cls.offeringCourseId]),
    ).toEqual([
      ['01', 'ec'],
      ['03', 'ec'],
      ['02', 'ee'],
    ])
    expect(group!.classes[1]!.offers).toEqual([
      { courseId: 'ec', reservedSeats: 20 },
      { courseId: 'ee', reservedSeats: 5 },
    ])
    // As listas em cache não mudam
    expect(own.classGroup[0]!.classes[1]).toEqual(section('03', 'c', 20))
  })

  it('lista antiga do SIGAA com lista da API: uma turma só, com o id da API', () => {
    const [group] = mergeCourseClassGroups([
      { courseId: 'ec', data: listOf([section('01', 'aleatorio')]) },
      { courseId: 'ee', data: listOf([section('01', 'da-api')], 'api') },
    ])
    expect(group!.classes).toHaveLength(1)
    expect(group!.classes[0]).toMatchObject({
      id: 'da-api',
      source: 'api',
      offeringCourseId: 'ec',
    })
  })
})

describe('migrateSchedule', () => {
  const legacy: Schedule = {
    id: '1',
    courseId: 'ec',
    year: 2026,
    semester: 2,
    name: 'Minha agenda',
    createdAt: 1,
    updatedAt: 2,
    classes: [
      { ...section('01', 'a'), color: 'teal' },
      { ...section('01', 'b'), code: 'EEL0072', color: 'red' },
    ],
  }
  const migrated = migrateSchedule(legacy, curriculum)

  it('marca o que cada turma conta e não mexe no resto', () => {
    expect(migrated).toEqual({
      ...legacy,
      schemaVersion: SCHEDULE_SCHEMA_VERSION,
      extraCourseIds: [],
      classes: [
        { ...legacy.classes[0], countsAs: { kind: 'curriculum' } },
        {
          ...legacy.classes[1],
          countsAs: { kind: 'equivalent', forCode: 'SBL0080' },
        },
      ],
    })
    expect(legacy.schemaVersion).toBeUndefined()
  })

  it('é idempotente', () => {
    expect(needsMigration(legacy)).toBe(true)
    expect(needsMigration(migrated)).toBe(false)
    expect(migrateSchedule(migrated, curriculum)).toBe(migrated)
  })
})

describe('findSubjectInCourses', () => {
  const place = (id: string, codes: string[], isCurrent = true) => ({
    id,
    curriculumStructures: [
      { isCurrent, subjects: codes.map((code) => subject(code)) },
    ],
  })
  const courses = [
    place('ec', ['SBL0057']),
    place('ee', ['SBL0057', 'EEL0072'], false),
  ] as unknown as Course[]

  it('prefere a EC aberta e acha a disciplina de outro curso', () => {
    const preferred = {
      course: courses[1]!,
      curriculum: courses[1]!.curriculumStructures[0]!,
    }
    expect(findSubjectInCourses('SBL0057', courses, preferred)?.course.id).toBe(
      'ee',
    )
    expect(findSubjectInCourses('SBL0057', courses)?.course.id).toBe('ec')
    expect(findSubjectInCourses('EEL0072', courses)?.course.id).toBe('ee')
    expect(findSubjectInCourses('XYZ9999', courses)).toBeNull()
  })
})

describe('courseAbbreviation', () => {
  it('usa as iniciais, ou três letras em nome de uma palavra', () => {
    expect(courseAbbreviation('Engenharia de Computação')).toBe('EC')
    expect(courseAbbreviation('Psicologia')).toBe('PSI')
  })
})
