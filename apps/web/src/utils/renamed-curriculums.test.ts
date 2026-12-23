import { expect, test } from 'vitest'

import { COURSES_DATA } from './__fixtures__/courses'
import { getRenamedCurriculumSlug, getRenamedPath } from './renamed-curriculums'

test('o endereço antigo de Econômicas leva ao novo, em qualquer página', () => {
  expect(getRenamedPath('/ciencias-economicas/2005-1')).toBe(
    '/ciencias-economicas/2025-1',
  )
  expect(getRenamedPath('/ciencias-economicas/2005-1/agenda')).toBe(
    '/ciencias-economicas/2025-1/agenda',
  )
})

test('o endereço antigo de Psicologia leva ao novo', () => {
  expect(getRenamedPath('/psicologia-ufc-sobral/2025-1/agenda')).toBe(
    '/psicologia-ufc-sobral/2026-1/agenda',
  )
})

test('os outros endereços não mudam', () => {
  expect(getRenamedPath('/')).toBe(null)
  expect(getRenamedPath('/cursos')).toBe(null)
  for (const course of COURSES_DATA) {
    for (const { slug } of course.curriculumStructures) {
      expect(getRenamedCurriculumSlug(course.slug, slug)).toBe(null)
    }
  }
})

test('o endereço de cada grade segue o período dela', () => {
  for (const course of COURSES_DATA) {
    for (const { slug, period } of course.curriculumStructures) {
      expect(slug, course.name).toBe(period.replace('.', '-').toLowerCase())
    }
  }
})
