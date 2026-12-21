import { describe, expect, it } from 'vitest'
import type { AcademicEvent, MonthGroup } from '@/types/calendar'
import {
  buildAgenda,
  countByFilter,
  filterAgenda,
  relativeLabel,
  srDateLabel,
  upcomingDays,
} from './agenda'

// Segunda, 21 de dezembro de 2026
const NOW = new Date(2026, 11, 21, 10)

const event = (
  day: number,
  description: string,
  extra: Partial<AcademicEvent> = {},
): AcademicEvent => ({
  id: `${day}-${description}`,
  date: new Date(Date.UTC(2026, 11, day)).toISOString(),
  originalDateString: String(day).padStart(2, '0'),
  description,
  isRange: false,
  category: 'Geral',
  ...extra,
})

const december: MonthGroup = {
  monthName: 'dezembro',
  year: 2026,
  events: [
    event(1, 'Último dia para lançar notas'),
    event(7, 'Período de avaliações finais', {
      isRange: true,
      isRangeStart: true,
      originalDateString: '07 a 18',
    }),
    event(21, 'Resultado da matrícula on-line', { isImportant: true }),
    event(23, 'Entrega da documentação de defesa (PG)', {
      category: 'Pós-Graduação',
      originalDateString: '23 (PG)',
    }),
    event(23, 'Envio das cadernetas'),
    event(28, 'Encerramento dos cursos', {
      category: 'EAD',
      originalDateString: '28 (EAD)',
    }),
  ],
}

const normalize = (text: string) => text.toLowerCase()

describe('buildAgenda', () => {
  const [month] = buildAgenda([december], NOW)

  it('junta os eventos do mesmo dia numa linha', () => {
    const day23 = month.days.find((day) => day.startDay === 23)
    expect(day23?.events).toHaveLength(2)
    expect(month.days).toHaveLength(5)
  })

  it('monta o período com a data e os dias da semana sem quebra', () => {
    const range = month.days.find((day) => day.isRange)
    expect(range).toMatchObject({
      dayLabel: '07–18',
      weekdayLabel: 'seg–sex',
      spanDays: 12,
      isPast: true,
    })
  })

  it('marca hoje, o que passou e o importante', () => {
    const today = month.days.find((day) => day.startDay === 21)
    expect(today).toMatchObject({ isToday: true, isImportant: true })
    expect(month.days[0].isPast).toBe(true)
    expect(month.isCurrent).toBe(true)
  })

  it('tira a marca (PG) do título e guarda a categoria', () => {
    const day23 = month.days.find((day) => day.startDay === 23)
    expect(day23?.events[0]).toMatchObject({
      title: 'Entrega da documentação de defesa',
      category: 'pos',
    })
  })
})

describe('filtros', () => {
  const months = buildAgenda([december], NOW)

  it('conta os eventos de cada filtro', () => {
    expect(countByFilter(months)).toEqual({
      todos: 6,
      importantes: 1,
      graduacao: 4,
      pos: 1,
      ead: 1,
    })
  })

  it('deixa só os dias com eventos que passam no filtro e na busca', () => {
    const [onlyPos] = filterAgenda(months, 'pos', '', normalize)
    expect(onlyPos.days.map((day) => day.startDay)).toEqual([23])
    expect(onlyPos.eventCount).toBe(1)

    expect(filterAgenda(months, 'todos', 'nada assim', normalize)).toEqual([])
  })
})

describe('próximos', () => {
  const months = buildAgenda([december], NOW)

  it('começa em hoje e pula o que já passou', () => {
    expect(upcomingDays(months, 2, NOW).map((day) => day.startDay)).toEqual([
      21, 23,
    ])
  })

  it('escreve quando o evento acontece', () => {
    expect(relativeLabel(0)).toBe('Hoje')
    expect(relativeLabel(1)).toBe('Amanhã')
    expect(relativeLabel(15)).toBe('Em 15 dias')
  })

  it('dá a data por extenso para leitores de tela', () => {
    const range = months[0].days.find((day) => day.isRange)!
    expect(srDateLabel(range)).toBe('De 7 a 18 de dezembro')
  })
})
