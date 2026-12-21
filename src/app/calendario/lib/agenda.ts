import type { AcademicEvent, MonthGroup } from '@/types/calendar'

/**
 * Monta a agenda da visualização em lista a partir dos meses do calendário:
 * eventos do mesmo dia (ou do mesmo período) dividem uma linha, e cada linha
 * sabe se já passou, se é hoje e se tem algo importante.
 *
 * As datas chegam como meia-noite UTC, então todas as contas usam as partes
 * UTC da data do evento e o dia local do aluno para "hoje".
 */

export type AgendaCategory = 'graduacao' | 'pos' | 'ead'
export type AgendaFilter = 'todos' | 'importantes' | AgendaCategory

export type AgendaEvent = {
  id: string
  title: string
  category: AgendaCategory
  isImportant: boolean
}

export type AgendaDay = {
  /** Identifica a linha na página (para rolar até ela). */
  key: string
  year: number
  month: number
  startDay: number
  /** Último dia de um período; igual a startDay num dia só. */
  endDay: number
  isRange: boolean
  /** "07" ou "07–18" */
  dayLabel: string
  /** "seg" ou "seg–sex" */
  weekdayLabel: string
  /** Quantos dias o período dura (só para períodos). */
  spanDays: number | null
  isToday: boolean
  isPast: boolean
  isImportant: boolean
  events: AgendaEvent[]
}

export type AgendaMonth = {
  key: string
  monthName: string
  year: number
  eventCount: number
  days: AgendaDay[]
  /** O mês corrente do aluno. */
  isCurrent: boolean
}

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const WEEKDAYS_LONG = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
]
const MONTHS_LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

const DAY_MS = 24 * 60 * 60 * 1000

const pad = (n: number) => String(n).padStart(2, '0')

/** Dia de hoje do aluno, como meia-noite UTC, para comparar com os eventos. */
export function todayUtcMs(now = new Date()): number {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
}

const utcMs = (year: number, month: number, day: number) =>
  Date.UTC(year, month, day)

const weekdayOf = (year: number, month: number, day: number) =>
  new Date(utcMs(year, month, day)).getUTCDay()

export function categoryOf(event: AcademicEvent): AgendaCategory {
  const text = `${event.originalDateString} ${event.description}`
  if (event.category === 'Pós-Graduação' || text.includes('(PG)')) return 'pos'
  if (event.category === 'EAD' || text.includes('(EAD)')) return 'ead'
  return 'graduacao'
}

/** Tira as marcas "(PG)" e "(EAD)": a linha já diz a categoria. */
const cleanTitle = (description: string) =>
  description.replace(/\s*\((PG|EAD)\)/g, '').trim()

/** Último dia de um período, lido de "12 a 21 (EAD)". */
function endDayOf(event: AcademicEvent, startDay: number): number {
  if (!event.isRange) return startDay
  const match = event.originalDateString.match(/^(\d+)\s+a\s+(\d+)/)
  const end = match ? Number(match[2]) : startDay
  return end >= startDay ? end : startDay
}

export function matchesFilter(event: AgendaEvent, filter: AgendaFilter) {
  if (filter === 'todos') return true
  if (filter === 'importantes') return event.isImportant
  return event.category === filter
}

export function buildAgenda(
  monthGroups: MonthGroup[] | null,
  now = new Date(),
): AgendaMonth[] {
  if (!monthGroups) return []
  const today = todayUtcMs(now)

  return monthGroups.map((group) => {
    const rows = new Map<string, AgendaDay>()

    for (const event of group.events) {
      const date = new Date(event.date)
      const year = date.getUTCFullYear()
      const month = date.getUTCMonth()
      const startDay = date.getUTCDate()
      const endDay = endDayOf(event, startDay)
      const isRange = endDay > startDay
      const key = `${year}-${pad(month + 1)}-${pad(startDay)}${isRange ? `-${pad(endDay)}` : ''}`

      let row = rows.get(key)
      if (!row) {
        const start = utcMs(year, month, startDay)
        const end = utcMs(year, month, endDay)
        const startWeekday = WEEKDAYS[weekdayOf(year, month, startDay)]
        const endWeekday = WEEKDAYS[weekdayOf(year, month, endDay)]
        row = {
          key,
          year,
          month,
          startDay,
          endDay,
          isRange,
          dayLabel: isRange ? `${pad(startDay)}–${pad(endDay)}` : pad(startDay),
          weekdayLabel: isRange
            ? `${startWeekday}–${endWeekday}`
            : startWeekday,
          spanDays: isRange ? Math.round((end - start) / DAY_MS) + 1 : null,
          isToday: !isRange && start === today,
          isPast: end < today,
          isImportant: false,
          events: [],
        }
        rows.set(key, row)
      }

      const agendaEvent: AgendaEvent = {
        id: event.id,
        title: cleanTitle(event.description),
        category: categoryOf(event),
        isImportant: Boolean(event.isImportant),
      }
      row.events.push(agendaEvent)
      if (agendaEvent.isImportant) row.isImportant = true
    }

    // Por dia; num mesmo dia, o evento de um dia vem antes do período
    const days = [...rows.values()].sort(
      (a, b) =>
        a.startDay - b.startDay ||
        Number(a.isRange) - Number(b.isRange) ||
        a.endDay - b.endDay,
    )

    const first = days[0]
    const nowDate = new Date(today)
    return {
      key: `${group.year}-${group.monthName}`,
      monthName: group.monthName,
      year: group.year,
      eventCount: group.events.length,
      days,
      isCurrent: first
        ? first.year === nowDate.getUTCFullYear() &&
          first.month === nowDate.getUTCMonth()
        : false,
    }
  })
}

/** Aplica busca e filtro, mantendo só os meses e dias que sobram. */
export function filterAgenda(
  months: AgendaMonth[],
  filter: AgendaFilter,
  normalizedSearch: string,
  normalize: (text: string) => string,
): AgendaMonth[] {
  if (filter === 'todos' && !normalizedSearch) return months

  return months
    .map((month) => {
      const days = month.days
        .map((day) => {
          const events = day.events.filter(
            (event) =>
              matchesFilter(event, filter) &&
              (!normalizedSearch ||
                normalize(event.title).includes(normalizedSearch)),
          )
          if (!events.length) return null
          return {
            ...day,
            events,
            isImportant: events.some((event) => event.isImportant),
          }
        })
        .filter((day): day is AgendaDay => day !== null)

      const eventCount = days.reduce((sum, day) => sum + day.events.length, 0)
      return { ...month, days, eventCount }
    })
    .filter((month) => month.days.length > 0)
}

/** Quantos eventos cada filtro mostra, para os números dos chips. */
export function countByFilter(
  months: AgendaMonth[],
): Record<AgendaFilter, number> {
  const counts: Record<AgendaFilter, number> = {
    todos: 0,
    importantes: 0,
    graduacao: 0,
    pos: 0,
    ead: 0,
  }
  for (const month of months) {
    for (const day of month.days) {
      for (const event of day.events) {
        counts.todos++
        counts[event.category]++
        if (event.isImportant) counts.importantes++
      }
    }
  }
  return counts
}

export const dayStartMs = (day: AgendaDay) =>
  utcMs(day.year, day.month, day.startDay)
export const dayEndMs = (day: AgendaDay) =>
  utcMs(day.year, day.month, day.endDay)

/** Dias entre hoje e o início da linha (negativo se já começou). */
export const daysUntil = (day: AgendaDay, now = new Date()) =>
  Math.round((dayStartMs(day) - todayUtcMs(now)) / DAY_MS)

/** "Hoje", "Amanhã" ou "Em 5 dias". */
export function relativeLabel(days: number): string {
  if (days <= 0) return 'Hoje'
  if (days === 1) return 'Amanhã'
  return `Em ${days} dias`
}

/** "terça, 5 de janeiro" */
export function longDateLabel(day: AgendaDay): string {
  const weekday = WEEKDAYS_LONG[weekdayOf(day.year, day.month, day.startDay)]
  return `${weekday}, ${day.startDay} de ${MONTHS_LONG[day.month]}`
}

/** "31/12" */
export const endDateLabel = (day: AgendaDay) =>
  `${pad(day.endDay)}/${pad(day.month + 1)}`

/** As próximas linhas, a contar de hoje, incluindo períodos em andamento. */
export function upcomingDays(
  months: AgendaMonth[],
  limit: number,
  now = new Date(),
): AgendaDay[] {
  const today = todayUtcMs(now)
  return months
    .flatMap((month) => month.days)
    .filter((day) => dayEndMs(day) >= today)
    .sort((a, b) => dayStartMs(a) - dayStartMs(b))
    .slice(0, limit)
}

/** Dados da linha "hoje" quando não há evento no dia. */
export function todayWeekdayLabel(now = new Date()) {
  return WEEKDAYS[now.getDay()]
}

/** Data por extenso para leitores de tela. */
export function srDateLabel(day: AgendaDay): string {
  const month = MONTHS_LONG[day.month]
  if (day.isRange) return `De ${day.startDay} a ${day.endDay} de ${month}`
  const label = longDateLabel(day)
  return day.isToday ? `Hoje, ${label}` : label
}
