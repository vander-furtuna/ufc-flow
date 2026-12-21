import { describe, expect, it } from 'vitest'
import { formatWeekRange } from './week-day-strip'

describe('formatWeekRange', () => {
  it('usa o mês uma vez quando a semana cabe num mês', () => {
    expect(formatWeekRange('2026-10-19', '2026-10-23')).toBe(
      '19 a 23 de outubro',
    )
  })

  it('escreve os dois meses quando a semana vira o mês', () => {
    expect(formatWeekRange('2026-09-28', '2026-10-02')).toBe(
      '28 de setembro a 2 de outubro',
    )
  })
})
