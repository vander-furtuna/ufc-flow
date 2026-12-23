import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { COURSES_DATA } from '../data/courses.ts'
import { getDurations, getSemesters } from './subject-groups.ts'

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
