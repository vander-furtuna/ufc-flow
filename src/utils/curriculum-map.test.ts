import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { COURSES_DATA } from '../data/courses.ts'
import {
  buildCurriculumMap,
  getMapSubjects,
  getSubjectLinks,
} from './curriculum-map.ts'

const curriculumOf = (courseSlug: string, slug: string) => {
  const curriculum = COURSES_DATA.find(
    (course) => course.slug === courseSlug,
  )?.curriculumStructures.find((structure) => structure.slug === slug)
  assert.ok(curriculum, `${courseSlug}/${slug}`)
  return curriculum
}

const allCurricula = COURSES_DATA.flatMap((course) =>
  course.curriculumStructures.map((curriculum) => ({
    name: `${course.name} ${curriculum.period}`,
    curriculum,
  })),
)

describe('buildCurriculumMap', () => {
  it('mostra todas as disciplinas, menos os internatos repetidos', () => {
    for (const { name, curriculum } of allCurricula) {
      const shown = new Set(getMapSubjects(buildCurriculumMap(curriculum)))
      const missing = curriculum.subjects
        .filter((subject) => !shown.has(subject))
        .map((subject) => subject.code)
      const expected =
        name === 'Medicina 2024.1'
          ? ['MS0378', 'MS0379', 'MS0380', 'MS0381']
          : []
      assert.deepEqual(missing, expected, name)
    }
  })

  it('dá uma célula por coluna em todas as trilhas', () => {
    for (const { name, curriculum } of allCurricula) {
      const { columns, lanes } = buildCurriculumMap(curriculum)
      assert.ok(
        lanes.every((lane) => lane.cells.length === columns.length),
        name,
      )
    }
  })

  it('junta os ciclos de Medicina em uma trilha de fases', () => {
    const { lanes } = buildCurriculumMap(
      curriculumOf('medicina-ufc-sobral', '2024-1'),
    )
    assert.deepEqual(
      lanes.map((lane) => lane.title),
      [
        'Fases do curso',
        'Assistência Básica à Saúde',
        'Desenvolvimento Pessoal',
      ],
    )
    assert.deepEqual(
      lanes[0]!.phases.map(({ name, start, end }) => [name, start, end]),
      [
        ['Ciclo Básico', 0, 1],
        ['Mecanismos de Agressão e Defesa', 2, 2],
        ['Propedêutica Médica', 3, 3],
        ['Ciclo Clínico', 4, 7],
        ['Estágio Curricular Obrigatório', 8, 8],
      ],
    )
  })

  it('só encontra fases em Medicina', () => {
    const withPhases = allCurricula
      .filter(({ curriculum }) =>
        buildCurriculumMap(curriculum).lanes.some((l) => l.phases.length > 0),
      )
      .map(({ name }) => name)
    assert.deepEqual(withPhases, ['Medicina 2024.1', 'Medicina 2017.1'])
  })

  it('une os semestres vazios à coluna seguinte e explica o internato', () => {
    const { columns, lanes } = buildCurriculumMap(
      curriculumOf('medicina-ufc-sobral', '2024-1'),
    )
    assert.equal(columns.at(-1)?.label, '9º ao 12º')
    assert.match(
      lanes[0]?.notes.at(-1) ?? '',
      /^Internato Médico com Recesso: Escolha 2 de 4\./,
    )
  })

  it('separa o tronco comum das vertentes de optativas', () => {
    const { lanes, loose } = buildCurriculumMap(
      curriculumOf('engenharia-de-computacao-ufc-sobral', '2006-2'),
    )
    assert.deepEqual(
      lanes.map((l) => [l.title, l.mandatoryCount, l.electiveCount]),
      [
        ['Tronco comum', 38, 0],
        ['Ciências de Computação', 0, 32],
        ['Automação e Controle', 0, 21],
        ['Telecomunicações', 0, 20],
      ],
    )
    assert.deepEqual(
      loose.map((group) => [group.title, group.subjects.length]),
      [
        ['Outras optativas', 2],
        ['Extensão e complementares', 1],
      ],
    )
  })
})

describe('getSubjectLinks', () => {
  it('ignora códigos que não estão na grade', () => {
    const map = buildCurriculumMap(
      curriculumOf('engenharia-de-computacao-ufc-sobral', '2006-2'),
    )
    const subjects = getMapSubjects(map)
    const dataStructures = subjects.find((s) => s.code === 'ECO0016')!
    const { requires, unlocks } = getSubjectLinks(dataStructures, subjects)
    assert.equal(requires.length, 1)
    assert.equal(unlocks.length, 9)
  })
})
