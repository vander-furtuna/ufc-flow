import { runInNewContext } from 'node:vm'

import { describe, expect, it } from 'vitest'

import {
  getMsUntilNextDay,
  getSeasonalLogo,
  SEASONAL_LOGO_ATTRIBUTE,
  SEASONAL_LOGO_SCRIPT,
} from './seasonal-logo'

// Horários do Ceará (UTC-3).
const at = (dateTime: string): number => Date.parse(`${dateTime}-03:00`)

const runScript = (now: number): string | null => {
  let applied: string | null = null

  class FakeDate extends Date {
    static override now() {
      return now
    }
  }

  runInNewContext(SEASONAL_LOGO_SCRIPT, {
    Date: FakeDate,
    document: {
      documentElement: {
        setAttribute: (name: string, value: string) => {
          expect(name).toBe(SEASONAL_LOGO_ATTRIBUTE)
          applied = value
        },
      },
    },
  })

  return applied
}

const boundaries = (year: number) =>
  [
    [`${year}-06-15T12:00:00`, null],
    [`${year}-11-30T23:59:59`, null],
    [`${year}-12-01T00:00:00`, 'natal'],
    [`${year}-12-25T23:59:59`, 'natal'],
    [`${year}-12-26T00:00:00`, 'ano-novo'],
    [`${year}-12-31T23:59:59`, 'ano-novo'],
    [`${year + 1}-01-01T00:00:00`, 'ano-novo'],
    [`${year + 1}-01-01T23:59:59`, 'ano-novo'],
    [`${year + 1}-01-02T00:00:00`, null],
  ] as const

describe('logos comemorativos', () => {
  for (const year of [2026, 2027, 2028]) {
    for (const [dateTime, expected] of boundaries(year)) {
      it(`${dateTime} mostra ${expected ?? 'o logo normal'}`, () => {
        expect(getSeasonalLogo(at(dateTime))).toBe(expected)
        expect(runScript(at(dateTime))).toBe(expected)
      })
    }
  }

  it('usa o mesmo dia que o fuso America/Fortaleza', () => {
    const day = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Fortaleza',
    })
    expect(day.format(at('2026-12-25T23:59:59'))).toBe('2026-12-25')
    expect(day.format(at('2026-12-26T00:00:00'))).toBe('2026-12-26')
  })

  it('agenda a próxima troca para a meia-noite do Ceará', () => {
    expect(getMsUntilNextDay(at('2026-12-25T23:59:00'))).toBe(60_000)
    expect(getMsUntilNextDay(at('2026-12-26T00:00:00'))).toBe(86_400_000)
  })
})
