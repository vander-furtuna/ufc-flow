import { describe, expect, it } from 'vitest'

import {
  calculateIra,
  comparePeriods,
  headlineIra,
  iraFromTotals,
  iraGrade,
  isGraduated,
  periodWeight,
  projectIra,
  requiredMean,
} from './calculate-ira'
import { TRANSCRIPT_LINES } from '../__fixtures__/sigaa-transcript-lines'
import { parseAcademicRecord } from './parse-academic-record'
import type { AcademicComponent, AcademicRecord } from './types'

const record = parseAcademicRecord(TRANSCRIPT_LINES)

function component(over: Partial<AcademicComponent>): AcademicComponent {
  return {
    period: '2021.1',
    code: 'TST0001',
    name: 'TESTE',
    workload: 64,
    classGroup: '01',
    attendance: 100,
    grade: 8,
    status: 'APROVADO',
    mark: null,
    treatment: 'counted',
    ...over,
  }
}

function withComponents(components: AcademicComponent[]): AcademicRecord {
  return { ...record, officialIra: null, components }
}

describe('calculateIra', () => {
  // Pela fórmula da PROGRAD, com pesos 1, 2 e 3 nos semestres com nota:
  //   Σ P·C·N = 1·64·8 + 1·64·0 + 2·32·10 + 3·64·9 = 2880
  //   Σ P·C   = 1·64 + 1·64 + 2·32 + 3·64          = 384
  //   T = 64 trancadas de C = 288 → fator 1 − 0,5·64/288
  const breakdown = calculateIra(record)

  it('calcula o IRA com peso por semestre e penalidade de trancamento', () => {
    expect(breakdown.weightedSum).toBe(2880)
    expect(breakdown.weightSum).toBe(384)
    expect(breakdown.lockedWorkload).toBe(64)
    expect(breakdown.attemptedWorkload).toBe(288)
    expect(breakdown.iraWithoutLocks).toBe(7.5)
    expect(breakdown.lockPenaltyFactor).toBeCloseTo(8 / 9)
    expect(breakdown.ira).toBeCloseTo((8 / 9) * 7.5)
  })

  it('confere com o SIGAA, que ainda não somou o último semestre com nota', () => {
    // Até 2021.2: (1 − 0,5·64/224) · 1152/192
    expect(breakdown.previousIra).toBeCloseTo((1 - 32 / 224) * 6)
    expect(breakdown.lastGradedPeriod).toBe('2022.1')
    expect(breakdown.matchesOfficial).toBe(true)
  })

  it('resume cada semestre', () => {
    expect(
      breakdown.semesters.map((s) => [
        s.period,
        s.weight,
        s.mean,
        s.approved,
        s.failed,
        s.locked,
        s.excluded,
        s.inProgress,
      ]),
    ).toEqual([
      ['2021.1', 1, 4, 1, 1, 0, 0, 0],
      ['2021.2', 2, 10, 1, 0, 1, 2, 0],
      ['2022.1', 3, 9, 1, 0, 0, 0, 0],
      ['2022.2', 4, null, 0, 0, 0, 0, 1],
    ])
    expect(breakdown.semesters[1]).toMatchObject({
      countedWorkload: 32,
      lockedWorkload: 64,
    })
    expect(breakdown.semesters[3]?.cumulativeIra).toBeNull()
  })

  it('aponta quando o valor do SIGAA não confere', () => {
    expect(
      calculateIra({ ...record, officialIra: 9.9999 }).matchesOfficial,
    ).toBe(false)
    expect(
      calculateIra(withComponents(record.components)).matchesOfficial,
    ).toBe(null)
  })

  it('não tem IRA quando nenhuma disciplina tem nota', () => {
    const empty = calculateIra(
      withComponents([component({ grade: null, treatment: 'in-progress' })]),
    )
    expect(empty).toMatchObject({
      ira: null,
      previousIra: null,
      lockPenaltyFactor: 1,
      lastGradedPeriod: null,
    })
  })

  it('pesa no máximo 6 a partir do sexto semestre', () => {
    const components = ['2021.1', '2021.2', '2022.1', '2022.2', '2023.1']
      .concat(['2023.2', '2024.1'])
      .map((period) => component({ period }))
    const { semesters } = calculateIra(withComponents(components))
    expect(semesters.map((s) => s.weight)).toEqual([1, 2, 3, 4, 5, 6, 6])
  })
})

describe('regras auxiliares', () => {
  it('ordena períodos pelo ano e depois pelo semestre', () => {
    expect(['2022.1', '2021.2', '2021.1'].sort(comparePeriods)).toEqual([
      '2021.1',
      '2021.2',
      '2022.1',
    ])
    expect(comparePeriods('2021', '2021.1')).toBeLessThan(0)
  })

  it('limita o peso a 6', () => {
    expect(periodWeight(3)).toBe(3)
    expect(periodWeight(9)).toBe(6)
  })

  it('dá zero à reprovação por falta e ignora o que não entra no IRA', () => {
    expect(
      iraGrade(component({ grade: 4, treatment: 'failed-attendance' })),
    ).toBe(0)
    expect(iraGrade(component({ grade: 7 }))).toBe(7)
    expect(iraGrade(component({ treatment: 'excluded-transfer' }))).toBeNull()
  })

  it('não calcula IRA sem carga horária com nota', () => {
    expect(
      iraFromTotals({ weightedSum: 0, weightSum: 0, locked: 0, attempted: 0 }),
    ).toBeNull()
    expect(
      iraFromTotals({ weightedSum: 64, weightSum: 8, locked: 0, attempted: 0 }),
    ).toBe(8)
  })
})

describe('simulação do próximo semestre', () => {
  const breakdown = calculateIra(record)

  it('projeta o IRA com o próximo peso', () => {
    // Próximo peso: 4 (três semestres com nota antes)
    const projected = projectIra(breakdown, { workload: 64, mean: 10 })
    const expected = (1 - 32 / 352) * ((2880 + 4 * 64 * 10) / (384 + 4 * 64))
    expect(projected).toBeCloseTo(expected)
  })

  it('conta o trancamento simulado na penalidade', () => {
    const projected = projectIra(breakdown, {
      workload: 64,
      mean: 10,
      lockedWorkload: 64,
    })
    const expected = (1 - 64 / 416) * ((2880 + 4 * 64 * 10) / (384 + 4 * 64))
    expect(projected).toBeCloseTo(expected)
  })

  it('acha a média que leva ao IRA desejado', () => {
    const mean = requiredMean(breakdown, 320, 8)
    expect(projectIra(breakdown, { workload: 320, mean })).toBeCloseTo(8)
  })
})

describe('aluno formado', () => {
  it('reconhece quem já concluiu o curso pelo status do histórico', () => {
    expect(isGraduated({ status: 'CONCLUÍDO' })).toBe(true)
    expect(isGraduated({ status: 'FORMADO' })).toBe(true)
    expect(isGraduated({ status: 'ATIVO' })).toBe(false)
    expect(isGraduated({ status: null })).toBe(false)
  })

  it('usa o IRA do SIGAA, porque o histórico de formado esconde as reprovações', () => {
    const graduated = { ...record, status: 'CONCLUÍDO', officialIra: 7.7346 }
    expect(headlineIra(graduated, calculateIra(graduated))).toBe(7.7346)
  })

  it('fica com o calculado quando falta o valor do SIGAA ou o curso continua', () => {
    const breakdown = calculateIra(record)
    expect(
      headlineIra({ status: 'CONCLUÍDO', officialIra: null }, breakdown),
    ).toBe(breakdown.ira)
    expect(headlineIra(record, breakdown)).toBe(breakdown.ira)
  })
})
