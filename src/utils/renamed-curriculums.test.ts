import assert from 'node:assert/strict'
import test from 'node:test'

import { COURSES_DATA } from '../data/courses.ts'
import {
  getRenamedCurriculumSlug,
  getRenamedPath,
} from './renamed-curriculums.ts'

test('o endereço antigo de Econômicas leva ao novo, em qualquer página', () => {
  assert.equal(
    getRenamedPath('/ciencias-economicas/2005-1'),
    '/ciencias-economicas/2025-1',
  )
  assert.equal(
    getRenamedPath('/ciencias-economicas/2005-1/agenda'),
    '/ciencias-economicas/2025-1/agenda',
  )
})

test('o endereço antigo de Psicologia leva ao novo', () => {
  assert.equal(
    getRenamedPath('/psicologia-ufc-sobral/2025-1/agenda'),
    '/psicologia-ufc-sobral/2026-1/agenda',
  )
})

test('os outros endereços não mudam', () => {
  assert.equal(getRenamedPath('/'), null)
  assert.equal(getRenamedPath('/cursos'), null)
  for (const course of COURSES_DATA) {
    for (const { slug } of course.curriculumStructures) {
      assert.equal(getRenamedCurriculumSlug(course.slug, slug), null)
    }
  }
})

test('o endereço de cada grade segue o período dela', () => {
  for (const course of COURSES_DATA) {
    for (const { slug, period } of course.curriculumStructures) {
      assert.equal(slug, period.replace('.', '-').toLowerCase(), course.name)
    }
  }
})
