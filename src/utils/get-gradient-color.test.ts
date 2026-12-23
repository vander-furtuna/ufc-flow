import assert from 'node:assert/strict'
import test from 'node:test'

import { getContrast } from 'polished'

import { COURSES_DATA } from '../data/courses.ts'
import { NATURE_CONFIG } from '../data/colors.ts'
import { getSelectedGradient } from './get-gradient-color.ts'

test('o texto escuro é legível em todas as cores de tipo e vertente', () => {
  const colors = new Set([
    ...NATURE_CONFIG.map(({ color }) => color),
    ...COURSES_DATA.flatMap((course) => course.curriculumStructures)
      .flatMap((curriculum) => curriculum.branchs)
      .map(({ color }) => color),
  ])

  for (const color of colors) {
    const stops = getSelectedGradient(color).match(/#[0-9a-f]{3,6}/gi) ?? []
    assert.equal(stops.length, 2, color)
    for (const stop of stops) {
      assert.ok(getContrast(stop, '#020618') >= 4.5, `${color}: ${stop}`)
    }
  }
})
