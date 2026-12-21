import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { ClassSection, StorageClass } from '@/types/class'
import type { Course, CurriculumStructure } from '@/types/course'
import type { Schedule } from '@/types/schedule'

import { COURSES_DATA } from '../data/courses.ts'
import {
  classifySubject,
  courseAbbreviation,
  findSubjectInCourses,
  gradeSlotOf,
  mergeCourseClassGroups,
  migrateSchedule,
  needsMigration,
  SCHEDULE_SCHEMA_VERSION,
  sectionKey,
} from './cross-course.ts'

const currentCurriculum = (course: Course): CurriculumStructure =>
  course.curriculumStructures.find((curriculum) => curriculum.isCurrent) ??
  course.curriculumStructures[0]!

const courseBySlug = (slug: string): Course =>
  COURSES_DATA.find((course) => course.slug === slug)!

const computacao = courseBySlug('engenharia-de-computacao-ufc-sobral')
const eletrica = courseBySlug('engenharia-eletrica-ufc-sobral')

describe('classifySubject', () => {
  const ec = currentCurriculum(computacao)

  it('reconhece a mesma disciplina em outro curso pelo código', () => {
    assert.deepEqual(classifySubject('SBL0057', ec), { kind: 'curriculum' })
  })

  it('reconhece a equivalência gravada na EC do estudante', () => {
    assert.deepEqual(classifySubject('EEL0072', ec), {
      kind: 'equivalent',
      forCode: 'SBL0080',
    })
  })

  it('trata o resto como optativa livre', () => {
    assert.deepEqual(classifySubject('XYZ9999', ec), { kind: 'free-elective' })
  })

  // Nada é fixo para Computação e Elétrica: todos os pares de cursos
  for (const home of COURSES_DATA) {
    for (const other of COURSES_DATA) {
      if (home === other) continue

      it(`classifica ${other.name} para quem é de ${home.name}`, () => {
        const homeCurriculum = currentCurriculum(home)
        const homeCodes = new Set(homeCurriculum.subjects.map((s) => s.code))

        for (const subject of currentCurriculum(other).subjects) {
          const result = classifySubject(subject.code, homeCurriculum)

          if (homeCodes.has(subject.code)) {
            assert.equal(result.kind, 'curriculum', subject.code)
          } else if (result.kind === 'equivalent') {
            const target = homeCurriculum.subjects.find(
              (s) => s.code === result.forCode,
            )
            assert.ok(target, `${subject.code} aponta para fora da EC`)
            assert.ok(target.equivalences.includes(subject.code))
          } else {
            assert.equal(result.kind, 'free-elective', subject.code)
            assert.ok(
              !homeCurriculum.subjects.some((s) =>
                s.equivalences?.includes(subject.code),
              ),
              `${subject.code} tinha equivalência e virou livre`,
            )
          }
        }
      })
    }
  }
})

describe('gradeSlotOf', () => {
  it('põe o equivalente no lugar da disciplina que ele cumpre', () => {
    assert.equal(
      gradeSlotOf({
        code: 'EEL0072',
        countsAs: { kind: 'equivalent', forCode: 'SBL0080' },
      }),
      'SBL0080',
    )
    assert.equal(
      gradeSlotOf({ code: 'SBL0057', countsAs: { kind: 'curriculum' } }),
      'SBL0057',
    )
    assert.equal(gradeSlotOf({ code: 'PSI0001' }), 'PSI0001')
  })
})

const section = (
  sectionId: string,
  reservedSeats: number,
  day: string,
  startTime: string,
  endTime: string,
): ClassSection => ({
  id: crypto.randomUUID(),
  term: '2026.2',
  sectionId,
  instructors: [],
  reservedSeats,
  schedule: [{ id: crypto.randomUUID(), day, startTime, endTime }],
  validity: { startDate: '2026-08-01', endDate: '2026-12-15' },
  code: 'SBL0057',
  name: 'CÁLCULO DIFERENCIAL E INTEGRAL I',
})

const listOf = (classes: ClassSection[]): StorageClass => ({
  year: 2026,
  semester: 2,
  classGroup: [
    { code: 'SBL0057', name: 'CÁLCULO DIFERENCIAL E INTEGRAL I', classes },
  ],
})

describe('mergeCourseClassGroups', () => {
  // Como o UFC Flow mostrou em 2026.2: a turma 02 só na lista da Elétrica,
  // a 03 nas duas
  const merged = mergeCourseClassGroups([
    {
      courseId: computacao.id,
      data: listOf([
        section('01', 63, 'TER', '15:30', '17:30'),
        section('03', 20, 'SEG', '08:00', '10:00'),
      ]),
    },
    {
      courseId: eletrica.id,
      data: listOf([
        section('02', 63, 'TER', '13:30', '15:30'),
        section('03', 20, 'SEG', '08:00', '10:00'),
      ]),
    },
  ])

  it('junta as turmas sem repetir a mesma turma', () => {
    assert.equal(merged.length, 1)
    const ids = merged[0]!.classes.map((cls) => cls.sectionId).sort()
    assert.deepEqual(ids, ['01', '02', '03'])
  })

  it('marca de qual curso veio cada turma', () => {
    const bySection = new Map(
      merged[0]!.classes.map((cls) => [cls.sectionId, cls]),
    )
    assert.equal(bySection.get('01')!.offeringCourseId, computacao.id)
    assert.equal(bySection.get('02')!.offeringCourseId, eletrica.id)
    assert.equal(bySection.get('03')!.offeringCourseId, computacao.id)
    assert.deepEqual(
      bySection
        .get('03')!
        .offers!.map((offer) => offer.courseId)
        .sort(),
      [computacao.id, eletrica.id].sort(),
    )
  })

  it('usa código, turma e semestre como chave', () => {
    const cls = merged[0]!.classes[0]!
    assert.equal(sectionKey(cls), `SBL0057|${cls.sectionId}|2026.2`)
  })
})

describe('migrateSchedule', () => {
  const ec = currentCurriculum(computacao)
  const legacy: Schedule = {
    id: '11111111-1111-4111-8111-111111111111',
    courseId: computacao.id,
    courseSlug: computacao.slug,
    curriculumSlug: ec.slug,
    year: 2026,
    semester: 2,
    name: 'Minha agenda',
    createdAt: 1,
    updatedAt: 2,
    classes: [
      { ...section('01', 63, 'TER', '15:30', '17:30'), color: 'fuschia' },
      {
        ...section('01', 30, 'QUA', '10:00', '12:00'),
        code: 'EEL0072',
        name: 'INTELIGÊNCIA COMPUTACIONAL APLICADA',
        color: 'teal',
      },
    ],
  }

  const migrated = migrateSchedule(legacy, ec)

  it('marca o que cada turma conta e o formato novo', () => {
    assert.equal(migrated.schemaVersion, SCHEDULE_SCHEMA_VERSION)
    assert.deepEqual(migrated.extraCourseIds, [])
    assert.deepEqual(migrated.classes[0]!.countsAs, { kind: 'curriculum' })
    assert.deepEqual(migrated.classes[1]!.countsAs, {
      kind: 'equivalent',
      forCode: 'SBL0080',
    })
  })

  it('não mexe em id, nome, cores, ordem nem data de edição', () => {
    assert.equal(migrated.id, legacy.id)
    assert.equal(migrated.name, legacy.name)
    assert.equal(migrated.updatedAt, legacy.updatedAt)
    assert.deepEqual(
      migrated.classes.map((cls) => [cls.id, cls.color]),
      legacy.classes.map((cls) => [cls.id, cls.color]),
    )
    assert.equal(legacy.schemaVersion, undefined, 'a original não muda')
  })

  it('é idempotente', () => {
    assert.equal(needsMigration(legacy), true)
    assert.equal(needsMigration(migrated), false)
    assert.equal(migrateSchedule(migrated, ec), migrated)
  })
})

describe('findSubjectInCourses', () => {
  it('acha a disciplina de outro curso e a EC dela', () => {
    const found = findSubjectInCourses('EEL0072', COURSES_DATA, {
      course: computacao,
      curriculum: currentCurriculum(computacao),
    })
    assert.equal(found?.course.id, eletrica.id)
    assert.equal(found?.subject.code, 'EEL0072')
  })

  it('prefere a EC aberta quando o código está nela', () => {
    const found = findSubjectInCourses('SBL0057', COURSES_DATA, {
      course: eletrica,
      curriculum: currentCurriculum(eletrica),
    })
    assert.equal(found?.course.id, eletrica.id)
  })

  it('devolve null para um código desconhecido', () => {
    assert.equal(findSubjectInCourses('XYZ9999', COURSES_DATA), null)
  })
})

describe('courseAbbreviation', () => {
  it('gera siglas para todos os cursos', () => {
    assert.equal(courseAbbreviation('Engenharia Elétrica'), 'EE')
    assert.equal(courseAbbreviation('Engenharia de Computação'), 'EC')
    assert.equal(courseAbbreviation('Psicologia'), 'PSI')
    for (const course of COURSES_DATA) {
      assert.ok(courseAbbreviation(course.name).length >= 2, course.name)
    }
  })
})
