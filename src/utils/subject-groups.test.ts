import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { COURSES_DATA } from '../data/courses.ts'
import {
  getChoiceRule,
  getDurations,
  getRequiredElectiveHours,
  getSemesterSections,
  getSemesters,
  getUnscheduledElectives,
} from './subject-groups.ts'

const curriculumOf = (courseSlug: string, slug: string) => {
  const curriculum = COURSES_DATA.find(
    (course) => course.slug === courseSlug,
  )?.curriculumStructures.find((structure) => structure.slug === slug)
  assert.ok(curriculum, `${courseSlug}/${slug}`)
  return curriculum
}

describe('getSemesters', () => {
  it('ordena, tira repetidos e passa do 10º semestre', () => {
    const subjects = [12, 1, 8, 1, 12].map((semester) => ({ semester }))
    assert.deepEqual(getSemesters(subjects), [1, 8, 12])
  })

  it('devolve lista vazia sem disciplinas', () => {
    assert.deepEqual(getSemesters(), [])
  })

  it('cobre os 12 semestres de Medicina 2017.1', () => {
    const curriculum = COURSES_DATA.find(
      (course) => course.slug === 'medicina-ufc-sobral',
    )?.curriculumStructures.find((structure) => structure.slug === '2017-1')
    assert.deepEqual(
      getSemesters(curriculum?.subjects),
      Array.from({ length: 12 }, (_, i) => i + 1),
    )
  })
})

describe('getDurations', () => {
  it('ordena por valor e tira repetidos', () => {
    const subjects = [1120, 96, 16, 96].map((duration) => ({ duration }))
    assert.deepEqual(getDurations(subjects), [16, 96, 1120])
  })

  it('não deixa nenhuma disciplina de fora em nenhuma grade', () => {
    for (const course of COURSES_DATA) {
      for (const { period, subjects } of course.curriculumStructures) {
        const durations = getDurations(subjects)
        const missing = subjects.filter((s) => !durations.includes(s.duration))
        assert.deepEqual(missing, [], `${course.name} ${period}`)
      }
    }
  })
})

describe('getUnscheduledElectives', () => {
  const countOf = (courseSlug: string, slug: string) =>
    getUnscheduledElectives(curriculumOf(courseSlug, slug).subjects).size

  it('separa as optativas que o SIGAA põe no último semestre', () => {
    assert.equal(countOf('ciencias-economicas', '2025-1'), 26)
    assert.equal(countOf('musica', '2020-1'), 62)
  })

  it('mantém as que têm semestre próprio na mesma grade', () => {
    assert.equal(countOf('psicologia-ufc-sobral', '2006-2'), 103)
  })

  it('não mexe em grades com optativas distribuídas', () => {
    assert.equal(countOf('engenharia-de-computacao-ufc-sobral', '2006-2'), 0)
    assert.equal(countOf('engenharia-eletrica-ufc-sobral', '2006-2'), 0)
  })

  it('deixa as obrigatórias de cada ênfase no semestre delas', () => {
    const { subjects } = curriculumOf('psicologia-ufc-sobral', '2026-1')
    const electives = getUnscheduledElectives(subjects)
    const mandatory = ['PSI0037', 'PSI0208', 'PSI0209', 'PSI0210']
    assert.equal(electives.size, 109)
    assert.ok(mandatory.every((code) => !electives.has(code)))
  })

  it('deixa os internatos de Medicina no semestre deles', () => {
    const { subjects } = curriculumOf('medicina-ufc-sobral', '2024-1')
    const electives = getUnscheduledElectives(subjects)
    const internships = subjects.filter((s) => s.type === 'ESTÁGIO')
    assert.equal(electives.size, 40)
    assert.equal(internships.length, 10)
    assert.ok(internships.every((s) => !electives.has(s.code)))
  })
})

describe('getRequiredElectiveHours', () => {
  it('usa as horas de optativas da grade', () => {
    const curriculum = curriculumOf('medicina-ufc-sobral', '2017-1')
    assert.equal(getRequiredElectiveHours(curriculum), 192)
  })

  it('fica indefinido quando o total inclui componentes obrigatórios', () => {
    const medicine = curriculumOf('medicina-ufc-sobral', '2024-1')
    const psychology = curriculumOf('psicologia-ufc-sobral', '2026-1')
    assert.equal(getRequiredElectiveHours(medicine), undefined)
    assert.equal(getRequiredElectiveHours(psychology), undefined)
  })
})

describe('getChoiceRule', () => {
  const rulesOf = (courseSlug: string, slug: string) => {
    const curriculum = curriculumOf(courseSlug, slug)
    return curriculum.branchs.map((b) => getChoiceRule(b, curriculum) ?? null)
  }

  it('diz quantos escolher e quando o número é exato', () => {
    const rules = rulesOf('medicina-ufc-sobral', '2024-1').filter(Boolean)
    assert.equal(rules.length, 2)
    assert.match(rules[0]!, /^Escolha 2 de 4\. /)
    assert.match(rules[1]!, /^Escolha 4 de 6\. /)
  })

  it('usa "pelo menos" sem máximo e cita a ênfase do grupo', () => {
    const [rule] = rulesOf('psicologia-ufc-sobral', '2026-1').filter(Boolean)
    assert.equal(
      rule,
      'Escolha pelo menos 1 de 3. Só para a ênfase Processos Clínicos e Atenção à Saúde.',
    )
  })

  it('não cria regra para vertentes', () => {
    const rules = rulesOf('odontologia-ufc-sobral', '2023-1a')
    assert.ok(rules.every((rule) => rule === null))
  })
})

describe('getSemesterSections', () => {
  it('põe cada disciplina em uma seção só, em todas as grades', () => {
    for (const course of COURSES_DATA) {
      for (const curriculum of course.curriculumStructures) {
        const codes = getSemesterSections(curriculum.subjects, curriculum)
          .flatMap((section) => section.subjects)
          .map((subject) => subject.code)
        const name = `${course.name} ${curriculum.period}`
        assert.equal(codes.length, curriculum.subjects.length, name)
        assert.equal(new Set(codes).size, codes.length, name)
      }
    }
  })

  it('separa os internatos de Medicina do 12º semestre', () => {
    const curriculum = curriculumOf('medicina-ufc-sobral', '2024-1')
    const sections = getSemesterSections(curriculum.subjects, curriculum)
    assert.deepEqual(
      sections.slice(-4).map((s) => [s.kind, s.title, s.subjects.length]),
      [
        ['semester', '12º Período', 3],
        ['choice', 'INTERNATO MÉDICO COM RECESSO', 4],
        ['choice', 'INTERNATO MÉDICO SEM RECESSO', 6],
        ['electives', 'Optativas', 40],
      ],
    )
  })

  it('mantém a regra da grade inteira quando a lista vem filtrada', () => {
    const curriculum = curriculumOf('medicina-ufc-sobral', '2024-1')
    const surgery = curriculum.subjects.filter((s) => s.code === 'MS0379')
    const [section] = getSemesterSections(surgery, curriculum)
    assert.equal(section?.subjects.length, 1)
    assert.match(section?.description ?? '', /^Escolha 2 de 4\./)
  })
})
