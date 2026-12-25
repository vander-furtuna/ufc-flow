import { describe, expect, it } from 'vitest'

import type { Subject } from '@/types/course'

import { COURSES_DATA } from './__fixtures__/courses'
import {
  buildCurriculumMap,
  getMapSubjects,
  getShownTrack,
  getSubjectLinks,
  LOOSE_TRACK,
} from './curriculum-map'

const curriculumOf = (courseSlug: string, slug: string) => {
  const curriculum = COURSES_DATA.find(
    (course) => course.slug === courseSlug,
  )?.curriculumStructures.find((structure) => structure.slug === slug)
  if (!curriculum) throw new Error(`${courseSlug}/${slug}`)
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
      expect(missing, name).toEqual(expected)
    }
  })

  it('dá uma célula por coluna em todas as trilhas', () => {
    for (const { name, curriculum } of allCurricula) {
      const { columns, lanes } = buildCurriculumMap(curriculum)
      expect(
        lanes.every((lane) => lane.cells.length === columns.length),
        name,
      ).toBeTruthy()
    }
  })

  it('junta os ciclos de Medicina em uma trilha de fases', () => {
    const { lanes } = buildCurriculumMap(
      curriculumOf('medicina-ufc-sobral', '2024-1'),
    )
    expect(lanes.map((lane) => lane.title)).toEqual([
      'Fases do curso',
      'Assistência Básica à Saúde',
      'Desenvolvimento Pessoal',
    ])
    expect(
      lanes[0]!.phases.map(({ name, start, end }) => [name, start, end]),
    ).toEqual([
      ['Ciclo Básico', 0, 1],
      ['Mecanismos de Agressão e Defesa', 2, 2],
      ['Propedêutica Médica', 3, 3],
      ['Ciclo Clínico', 4, 7],
      ['Estágio Curricular Obrigatório', 8, 8],
    ])
  })

  it('só encontra fases em Medicina', () => {
    const withPhases = allCurricula
      .filter(({ curriculum }) =>
        buildCurriculumMap(curriculum).lanes.some((l) => l.phases.length > 0),
      )
      .map(({ name }) => name)
    expect(withPhases).toEqual(['Medicina 2024.1', 'Medicina 2017.1'])
  })

  it('une os semestres vazios à coluna seguinte e explica o internato', () => {
    const { columns, lanes } = buildCurriculumMap(
      curriculumOf('medicina-ufc-sobral', '2024-1'),
    )
    expect(columns.at(-1)?.label).toBe('9º ao 12º')
    expect(lanes[0]?.notes.at(-1) ?? '').toMatch(
      /^Internato Médico com Recesso: Escolha 2 de 4\./,
    )
  })

  it('separa o tronco comum das vertentes de optativas', () => {
    const { lanes, loose } = buildCurriculumMap(
      curriculumOf('engenharia-de-computacao-ufc-sobral', '2006-2'),
    )
    expect(
      lanes.map((l) => [l.title, l.mandatoryCount, l.electiveCount]),
    ).toEqual([
      ['Tronco comum', 38, 0],
      ['Ciências de Computação', 0, 32],
      ['Automação e Controle', 0, 21],
      ['Telecomunicações', 0, 20],
    ])
    expect(loose.map((group) => [group.title, group.subjects.length])).toEqual([
      ['Outras optativas', 2],
      ['Extensão e complementares', 1],
    ])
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
    expect(requires.length).toBe(1)
    expect(unlocks.length).toBe(9)
  })
})

describe('getShownTrack', () => {
  const [mandatory, elective, loose] = curriculumOf(
    'engenharia-de-computacao-ufc-sobral',
    '2006-2',
  ).subjects as [Subject, Subject, Subject]
  const lane = (key: string, subject: Subject) => ({
    key,
    title: key,
    phases: [],
    mandatoryCount: 1,
    electiveCount: 0,
    cells: [[subject]],
    notes: [undefined],
  })
  const map = {
    columns: [{ semester: 1, label: '1º', hours: 64 }],
    lanes: [lane('core', mandatory), lane('branch', elective)],
    loose: [{ key: 'electives', title: 'Optativas', subjects: [loose] }],
  }
  const only =
    (...shown: Subject[]) =>
    (subjects: Subject[]) =>
      subjects.filter((subject) => shown.includes(subject))

  it('mantém a trilha escolhida enquanto ela tem disciplinas', () => {
    const all = only(mandatory, elective, loose)
    expect(getShownTrack(map, 'branch', all)).toBe('branch')
    expect(getShownTrack(map, LOOSE_TRACK, all)).toBe(LOOSE_TRACK)
  })

  it('vai para a primeira com disciplinas quando o filtro esvazia a escolhida', () => {
    expect(getShownTrack(map, 'core', only(elective, loose))).toBe('branch')
    expect(getShownTrack(map, 'core', only(loose))).toBe(LOOSE_TRACK)
    expect(getShownTrack(map, LOOSE_TRACK, only(mandatory))).toBe('core')
  })

  it('fica na escolhida quando nenhuma trilha tem disciplinas', () => {
    expect(getShownTrack(map, 'core', only())).toBe('core')
  })
})
