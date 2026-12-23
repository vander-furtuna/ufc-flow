import assert from 'node:assert/strict'
import test from 'node:test'

import { COURSES_DATA } from '../data/courses.ts'
import { searchCourses } from './search-courses.ts'

const search = (query: string) =>
  searchCourses(COURSES_DATA, query).map(({ name }) => name)

test('acha com ou sem acento, maiúsculas e espaços a mais', () => {
  assert.deepEqual(search('eletrica'), ['Engenharia Elétrica'])
  assert.deepEqual(search('Elétrica'), ['Engenharia Elétrica'])
  assert.deepEqual(search('  MUSICA '), ['Música'])
  assert.deepEqual(search('engenharia  comp'), ['Engenharia de Computação'])
})

test('acha pelo curso e pela grade juntos', () => {
  assert.deepEqual(search('medicina 2024'), ['Medicina'])
})

test('sem busca, mostra todos os cursos ativos', () => {
  assert.equal(
    search('').length,
    COURSES_DATA.filter(({ isActive }) => isActive).length,
  )
  assert.deepEqual(search('direito'), [])
})
