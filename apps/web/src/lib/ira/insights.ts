// Observações que o Floy faz sobre o desempenho: tudo derivado do histórico,
// sem chute. Cada uma diz um fato e, quando dá, o que fazer com ele.

import type {
  AcademicComponent,
  AcademicRecord,
  IraBreakdown,
} from '@ufc-flow/academic-core'

import {
  headlineIra,
  iraGrade,
  isGraduated,
  MAX_PERIOD_WEIGHT,
} from '@ufc-flow/academic-core'

export type InsightTone = 'good' | 'neutral' | 'attention'

export type Insight = {
  id: string
  tone: InsightTone
  title: string
  body: string
}

export function formatIra(value: number | null, digits = 4) {
  if (value === null || !Number.isFinite(value)) return '—'
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatGrade(value: number | null) {
  if (value === null) return '—'
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })
}

export function countedComponents(record: AcademicRecord) {
  return record.components.filter((c) => iraGrade(c) !== null)
}

export function firstName(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0] ?? ''
  return first.charAt(0) + first.slice(1).toLowerCase()
}

export const GRADE_BANDS = [
  { id: 'fail', label: 'Abaixo de 5', min: 0, max: 5 },
  { id: 'pass', label: '5 a 6,9', min: 5, max: 7 },
  { id: 'good', label: '7 a 8,4', min: 7, max: 8.5 },
  { id: 'great', label: '8,5 a 10', min: 8.5, max: 10.01 },
] as const

export function gradeDistribution(components: AcademicComponent[]) {
  return GRADE_BANDS.map((band) => {
    const items = components.filter((c) => {
      const grade = iraGrade(c) ?? -1
      return grade >= band.min && grade < band.max
    })
    return {
      ...band,
      count: items.length,
      workload: items.reduce((sum, c) => sum + c.workload, 0),
    }
  })
}

export function buildInsights(
  record: AcademicRecord,
  breakdown: IraBreakdown,
): Insight[] {
  const insights: Insight[] = []
  const graded = breakdown.semesters.filter((s) => s.mean !== null)
  const counted = countedComponents(record)
  const graduated = isGraduated(record)

  if (graduated) {
    const finalIra = headlineIra(record, breakdown)
    insights.push({
      id: 'graduated',
      tone: 'good',
      title: 'Curso concluído',
      body: `${finalIra === null ? 'Parabéns pela formatura!' : `Seu IRA final é ${formatIra(finalIra)}.`} Depois da colação de grau, o histórico só lista aprovações e aproveitamentos, então os gráficos mostram só essas disciplinas.`,
    })
  }

  // Tendência do próximo IRA em relação ao que o SIGAA mostra hoje.
  if (!graduated && breakdown.ira !== null && breakdown.previousIra !== null) {
    const delta = breakdown.ira - breakdown.previousIra
    const last = breakdown.lastGradedPeriod
    if (Math.abs(delta) >= 0.0001) {
      insights.push({
        id: 'trend',
        tone: delta > 0 ? 'good' : 'attention',
        title: delta > 0 ? 'Seu IRA vai subir' : 'Seu IRA vai cair um pouco',
        body:
          delta > 0
            ? `Com as notas de ${last}, o IRA sobe ${formatIra(delta, 4)} quando o SIGAA consolidar o semestre.`
            : `As notas de ${last} puxam o IRA ${formatIra(Math.abs(delta), 4)} para baixo. Um semestre forte recupera isso rápido, porque os semestres mais recentes pesam mais.`,
      })
    }
  }

  // Melhor semestre.
  const best = [...graded].sort((a, b) => (b.mean ?? 0) - (a.mean ?? 0))[0]
  if (best && graded.length > 1) {
    insights.push({
      id: 'best-semester',
      tone: 'good',
      title: `${best.period} foi seu melhor semestre`,
      body: `Média de ${formatGrade(best.mean)} nas ${best.countedWorkload} h que contaram.`,
    })
  }

  // Peso dos semestres (para quem ainda tem semestres pela frente).
  const maxed = breakdown.semesters.find((s) => s.weight === MAX_PERIOD_WEIGHT)
  if (!graduated)
    insights.push({
      id: 'weight',
      tone: 'neutral',
      title: maxed
        ? 'Cada semestre agora vale o máximo'
        : 'Semestres recentes pesam mais',
      body: maxed
        ? `Desde ${maxed.period} as disciplinas entram com peso 6, o teto da UFC. Daqui em diante todo semestre pesa igual.`
        : `No IRA da UFC, uma disciplina do 1º semestre pesa 1 e a do 6º em diante pesa 6. Seu próximo semestre entra com peso ${Math.min(
            MAX_PERIOD_WEIGHT,
            graded.length + 1,
          )}.`,
    })

  // Trancamentos.
  if (breakdown.lockedWorkload > 0 && breakdown.iraWithoutLocks !== null) {
    const cost = breakdown.iraWithoutLocks - (breakdown.ira ?? 0)
    insights.push({
      id: 'locks',
      tone: 'attention',
      title: `Trancamentos custam ${formatIra(cost, 2)} ponto${cost >= 1.995 ? 's' : ''}`,
      body: `Você trancou ${breakdown.lockedWorkload} h de ${breakdown.attemptedWorkload} h cursadas. O IRA é multiplicado por ${formatIra(breakdown.lockPenaltyFactor, 3)}; esse fator melhora conforme você cursa mais horas sem trancar.`,
    })
  }

  // Reprovações.
  const fails = counted.filter((c) => /REPROVAD/i.test(c.status))
  const recovered = fails.filter((f) =>
    counted.some(
      (c) =>
        c.code === f.code && c.period > f.period && /APROVAD/i.test(c.status),
    ),
  )
  if (fails.length > 0) {
    insights.push({
      id: 'fails',
      tone: recovered.length === fails.length ? 'neutral' : 'attention',
      title:
        fails.length === 1
          ? '1 reprovação no histórico'
          : `${fails.length} reprovações no histórico`,
      body:
        recovered.length > 0
          ? `Você já foi aprovado depois em ${recovered.length === fails.length ? 'todas' : recovered.length}. Mesmo assim a nota antiga continua no cálculo: a UFC conta cada vez que a disciplina aparece no histórico.`
          : 'A nota da reprovação continua no cálculo mesmo depois de aprovar; ela pesa menos com o tempo, conforme você soma horas.',
    })
  } else if (!graduated && counted.length > 0) {
    insights.push({
      id: 'no-fails',
      tone: 'good',
      title: 'Nenhuma reprovação',
      body: 'Todas as disciplinas que contam para o IRA foram aprovadas. Continue assim!',
    })
  }

  // Aproveitamentos.
  const transfers = record.components.filter(
    (c) => c.treatment === 'excluded-transfer',
  )
  if (transfers.length > 0) {
    insights.push({
      id: 'transfers',
      tone: 'neutral',
      title: `${transfers.length} aproveitamento${transfers.length > 1 ? 's' : ''} fora da conta`,
      body: 'Disciplinas aproveitadas (internas ou externas) aparecem no histórico, mas não entram no IRA Individual.',
    })
  }

  return insights
}
