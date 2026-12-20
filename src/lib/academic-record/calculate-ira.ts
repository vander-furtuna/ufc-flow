// IRA Individual da UFC (PROGRAD, "Perguntas frequentes: IRA"):
//
//   IRA = (1 − 0,5 · T / C) · Σ(Pi · Ci · Ni) / Σ(Pi · Ci)
//
//   T  = carga horária trancada
//   C  = carga horária cursada ou trancada
//   Ni = nota final (reprovação por frequência vale zero)
//   Ci = carga horária da disciplina
//   Pi = mínimo(6, semestre em que a disciplina foi cursada)
//
// Aproveitamentos (internos e externos) e atividades ficam de fora, e
// disciplinas repetidas entram quantas vezes aparecem no histórico.
// Conferido contra o valor impresso em históricos reais: o SIGAA só
// recalcula o IRA quando o semestre é consolidado, então o valor do PDF
// costuma ser o acumulado até o penúltimo semestre com nota.

import type {
  AcademicComponent,
  AcademicRecord,
  IraBreakdown,
  SemesterStats,
} from '../../types/academic-record'

export const MAX_PERIOD_WEIGHT = 6
const LOCK_PENALTY = 0.5
/** O SIGAA imprime 4 casas; arredondamos antes de comparar. */
const OFFICIAL_TOLERANCE = 0.00006

export function comparePeriods(a: string, b: string) {
  const [ay, as] = a.split('.').map(Number)
  const [by, bs] = b.split('.').map(Number)
  return ay - by || as - bs
}

export function periodWeight(ordinal: number) {
  return Math.min(MAX_PERIOD_WEIGHT, ordinal)
}

/** Nota usada no IRA, ou `null` se o componente não entra na média. */
export function iraGrade(component: AcademicComponent): number | null {
  if (component.treatment === 'failed-attendance') return 0
  if (component.treatment === 'counted') return component.grade
  return null
}

type Totals = {
  weightedSum: number
  weightSum: number
  locked: number
  attempted: number
}

function emptyTotals(): Totals {
  return { weightedSum: 0, weightSum: 0, locked: 0, attempted: 0 }
}

function addComponent(totals: Totals, c: AcademicComponent, weight: number) {
  if (c.treatment === 'locked') {
    totals.locked += c.workload
    totals.attempted += c.workload
    return
  }
  const grade = iraGrade(c)
  if (grade === null) return
  totals.weightedSum += weight * c.workload * grade
  totals.weightSum += weight * c.workload
  totals.attempted += c.workload
}

export function iraFromTotals(totals: Totals, ignoreLocks = false) {
  if (totals.weightSum === 0) return null
  const factor =
    ignoreLocks || totals.attempted === 0
      ? 1
      : 1 - (LOCK_PENALTY * totals.locked) / totals.attempted
  return factor * (totals.weightedSum / totals.weightSum)
}

function hasGrades(components: AcademicComponent[]) {
  return components.some(
    (c) =>
      c.treatment === 'counted' ||
      c.treatment === 'failed-attendance' ||
      c.treatment === 'locked',
  )
}

export function calculateIra(record: AcademicRecord): IraBreakdown {
  const periods = [...new Set(record.components.map((c) => c.period))].sort(
    comparePeriods,
  )

  const totals = emptyTotals()
  const semesters: SemesterStats[] = periods.map((period, index) => {
    const weight = periodWeight(index + 1)
    const components = record.components.filter((c) => c.period === period)
    const semesterTotals = emptyTotals()

    for (const c of components) {
      addComponent(totals, c, weight)
      addComponent(semesterTotals, c, 1)
    }

    const counted = components.filter((c) => iraGrade(c) !== null)
    return {
      period,
      weight,
      mean: iraFromTotals(semesterTotals, true),
      cumulativeIra: hasGrades(components) ? iraFromTotals(totals) : null,
      countedWorkload: counted.reduce((sum, c) => sum + c.workload, 0),
      lockedWorkload: semesterTotals.locked,
      approved: counted.filter((c) => /APROVAD/i.test(c.status)).length,
      failed: counted.filter((c) => /REPROVAD/i.test(c.status)).length,
      locked: components.filter((c) => c.treatment === 'locked').length,
      excluded: components.filter((c) => c.treatment.startsWith('excluded'))
        .length,
      inProgress: components.filter((c) => c.treatment === 'in-progress')
        .length,
      components,
    }
  })

  const graded = semesters.filter((s) => s.cumulativeIra !== null)
  const last = graded.at(-1) ?? null
  const previous = graded.at(-2) ?? null

  const ira = iraFromTotals(totals)
  const official = record.officialIra
  const near = (value: number | null) =>
    official !== null &&
    value !== null &&
    Math.abs(Number(value.toFixed(4)) - official) < OFFICIAL_TOLERANCE

  return {
    ira,
    previousIra: previous?.cumulativeIra ?? null,
    iraWithoutLocks: iraFromTotals(totals, true),
    lockPenaltyFactor:
      totals.attempted === 0
        ? 1
        : 1 - (LOCK_PENALTY * totals.locked) / totals.attempted,
    weightedSum: totals.weightedSum,
    weightSum: totals.weightSum,
    lockedWorkload: totals.locked,
    attemptedWorkload: totals.attempted,
    semesters,
    lastGradedPeriod: last?.period ?? null,
    matchesOfficial:
      official === null
        ? null
        : near(ira) || near(previous?.cumulativeIra ?? null),
  }
}

/** IRA depois de um próximo semestre hipotético. */
export function projectIra(
  breakdown: IraBreakdown,
  next: { workload: number; mean: number; lockedWorkload?: number },
) {
  const weight = periodWeight(
    breakdown.semesters.filter((s) => s.cumulativeIra !== null).length + 1,
  )
  return iraFromTotals({
    weightedSum: breakdown.weightedSum + weight * next.workload * next.mean,
    weightSum: breakdown.weightSum + weight * next.workload,
    locked: breakdown.lockedWorkload + (next.lockedWorkload ?? 0),
    attempted:
      breakdown.attemptedWorkload + next.workload + (next.lockedWorkload ?? 0),
  })
}

/** Média necessária no próximo semestre para chegar a um IRA (pode passar de 10). */
export function requiredMean(
  breakdown: IraBreakdown,
  workload: number,
  target: number,
) {
  const weight = periodWeight(
    breakdown.semesters.filter((s) => s.cumulativeIra !== null).length + 1,
  )
  const attempted = breakdown.attemptedWorkload + workload
  const factor = 1 - (LOCK_PENALTY * breakdown.lockedWorkload) / attempted
  const weightSum = breakdown.weightSum + weight * workload
  return (
    ((target / factor) * weightSum - breakdown.weightedSum) /
    (weight * workload)
  )
}

/**
 * Quem já colou grau. Depois da conclusão, o histórico do SIGAA lista só
 * aprovações e aproveitamentos: as reprovações somem do PDF, mas continuam no
 * IRA impresso. Para essas pessoas o cálculo pelas linhas do PDF sai mais alto
 * que o real, e o valor certo é o do SIGAA.
 */
export function isGraduated(record: Pick<AcademicRecord, 'status'>) {
  const status = (record.status ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
  return /CONCLU|FORMAD|GRADUAD|EGRESS/.test(status)
}

/** IRA principal da tela: o final do SIGAA para formados; senão o calculado. */
export function headlineIra(
  record: Pick<AcademicRecord, 'status' | 'officialIra'>,
  breakdown: Pick<IraBreakdown, 'ira'>,
) {
  return isGraduated(record) && record.officialIra !== null
    ? record.officialIra
    : breakdown.ira
}
