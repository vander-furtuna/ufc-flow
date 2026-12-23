import { expect, test } from 'vitest'

import { COURSES_DATA } from './__fixtures__/courses'
import { searchCourses } from './search-courses'

const search = (query: string) =>
  searchCourses(COURSES_DATA, query).map(({ name }) => name)

test('acha com ou sem acento, maiúsculas e espaços a mais', () => {
  expect(search('eletrica')).toEqual(['Engenharia Elétrica'])
  expect(search('Elétrica')).toEqual(['Engenharia Elétrica'])
  expect(search('  MUSICA ')).toEqual(['Música'])
  expect(search('engenharia  comp')).toEqual(['Engenharia de Computação'])
})

test('acha pelo curso e pela grade juntos', () => {
  expect(search('medicina 2024')).toEqual(['Medicina'])
})

test('sem busca, mostra todos os cursos ativos', () => {
  expect(search('').length).toBe(
    COURSES_DATA.filter(({ isActive }) => isActive).length,
  )
  expect(search('direito')).toEqual([])
})
