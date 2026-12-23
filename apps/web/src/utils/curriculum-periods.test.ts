import { expect, test } from 'vitest'

import { COURSES_DATA } from './__fixtures__/courses'
import { getEffectivePeriod } from './curriculum-periods'

const periodsOf = (slug: string) => {
  const { curriculumStructures } = COURSES_DATA.find(
    (course) => course.slug === slug,
  )!
  return Object.fromEntries(
    curriculumStructures.map((curriculum) => [
      curriculum.period,
      getEffectivePeriod(curriculum, curriculumStructures),
    ]),
  )
}

test('cada grade vale até o semestre antes da seguinte', () => {
  expect(periodsOf('medicina-ufc-sobral')).toEqual({
    '2024.1': 'Em vigor desde 2024.1',
    '2017.1': 'Em vigor de 2017.1 a 2023.2',
  })
})

test('usa a data de entrada em vigor, e não o nome da grade', () => {
  expect(periodsOf('odontologia-ufc-sobral')).toEqual({
    '2023.1A': 'Em vigor desde 2026.2',
    '2023.1': 'Em vigor de 2023.1 a 2026.1',
    '2012.2B': 'Em vigor de 2018.2 a 2022.2',
  })
})

test('sem a data, não arrisca um período', () => {
  const known = { slug: '2010-1', effectiveTerm: '2010.1' }
  const unknown = { slug: '2025-1' }
  expect(getEffectivePeriod(unknown, [known, unknown])).toBe(null)
  expect(getEffectivePeriod(known, [known, unknown])).toBe(null)
})

test('a vigente com data mostra o período, mesmo com as outras sem', () => {
  expect(periodsOf('psicologia-ufc-sobral')).toEqual({
    '2026.1': 'Em vigor desde 2025.1',
    '2006.2': null,
  })
})

test('a grade vigente é a que entrou em vigor por último', () => {
  for (const { name, curriculumStructures } of COURSES_DATA) {
    const dated = curriculumStructures.filter((c) => c.effectiveTerm)
    if (dated.length < 2) continue
    const [latest] = dated.sort((a, b) =>
      b.effectiveTerm!.localeCompare(a.effectiveTerm!),
    )
    expect(latest.isCurrent, name).toBe(true)
  }
})
