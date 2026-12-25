import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { getWeekColumnCount } from './day-to-col.ts'

describe('getWeekColumnCount', () => {
  it('vai de segunda a sexta sem aula no fim de semana', () => {
    assert.equal(getWeekColumnCount([]), 5)
    assert.equal(getWeekColumnCount(['SEG', 'QUA']), 5)
  })

  it('inclui o sábado e o domingo quando há aula neles', () => {
    assert.equal(getWeekColumnCount(['SEG', 'SAB']), 6)
    assert.equal(getWeekColumnCount(['DOM']), 7)
  })

  it('ignora dias que não conhece', () => {
    assert.equal(getWeekColumnCount(['???']), 5)
  })
})
