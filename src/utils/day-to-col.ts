export const dayToColIndex = (day: string): number => {
  const map: Record<string, number> = {
    SEG: 0,
    TER: 1,
    QUA: 2,
    QUI: 3,
    SEX: 4,
    SAB: 5,
    DOM: 6,
  }
  return map[day.toUpperCase()] ?? -1
}

const WORKWEEK_COLUMNS = 5

/**
 * Quantas colunas a semana precisa: de segunda a sexta ou, com aula no fim de
 * semana, até o último dia com aula.
 */
export const getWeekColumnCount = (days: string[]): number =>
  Math.max(WORKWEEK_COLUMNS, ...days.map((day) => dayToColIndex(day) + 1))
