import { expect, test } from 'vitest'

import { getContrast } from 'polished'

import { COURSES_DATA } from './__fixtures__/courses'
import { NATURE_CONFIG } from '../data/colors'
import { getSelectedGradient } from './get-gradient-color'

test('o texto escuro é legível em todas as cores de tipo e vertente', () => {
  const colors = new Set([
    ...NATURE_CONFIG.map(({ color }) => color),
    ...COURSES_DATA.flatMap((course) => course.curriculumStructures)
      .flatMap((curriculum) => curriculum.branchs)
      .map(({ color }) => color),
  ])

  for (const color of colors) {
    const stops = getSelectedGradient(color).match(/#[0-9a-f]{3,6}/gi) ?? []
    expect(stops.length, color).toBe(2)
    for (const stop of stops) {
      expect(
        getContrast(stop, '#020618') >= 4.5,
        `${color}: ${stop}`,
      ).toBeTruthy()
    }
  }
})
