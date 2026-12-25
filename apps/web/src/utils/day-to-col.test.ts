import { describe, expect, it } from 'vitest'

import { getWeekColumnCount } from './day-to-col'

describe('getWeekColumnCount', () => {
  it('vai de segunda a sexta sem aula no fim de semana', () => {
    expect(getWeekColumnCount([])).toBe(5)
    expect(getWeekColumnCount(['SEG', 'QUA'])).toBe(5)
  })

  it('inclui o sábado e o domingo quando há aula neles', () => {
    expect(getWeekColumnCount(['SEG', 'SAB'])).toBe(6)
    expect(getWeekColumnCount(['DOM'])).toBe(7)
  })

  it('ignora dias que não conhece', () => {
    expect(getWeekColumnCount(['???'])).toBe(5)
  })
})
