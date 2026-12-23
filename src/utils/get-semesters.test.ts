import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { COURSES_DATA } from '../data/courses.ts'
import { getSemesters } from './get-semesters.ts'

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
