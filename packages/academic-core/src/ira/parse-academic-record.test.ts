import { describe, expect, it } from 'vitest'

import { TRANSCRIPT_LINES } from '../__fixtures__/sigaa-transcript-lines'
import {
  AcademicRecordParseError,
  classifyComponent,
  parseAcademicRecord,
  type PdfLine,
} from './parse-academic-record'

describe('parseAcademicRecord', () => {
  const record = parseAcademicRecord(TRANSCRIPT_LINES)

  it('lê o cabeçalho do histórico', () => {
    expect(record).toMatchObject({
      studentName: 'ALUNA DE TESTE',
      registration: '500000',
      course: 'ENGENHARIA DE TESTE',
      curriculum: '2020.1',
      campus: 'FORTALEZA',
      entryPeriod: '2021.1',
      entryMode: 'SISU',
      status: 'ATIVO',
      periodCount: 4,
      officialIra: 5.1429,
      officialIraGeral: null,
      issuedAt: '2026-12-10T17:30:00.000Z',
    })
  })

  it('lê as cargas horárias e os obrigatórios pendentes', () => {
    expect(record.totalWorkload).toEqual({
      required: 3000,
      completed: 1200,
      pending: 1800,
    })
    expect(record.optionalWorkload).toEqual({
      required: 300,
      completed: 100,
      pending: 200,
    })
    expect(record.pendingComponents).toEqual([
      { code: 'TST0100', name: 'TRABALHO DE CONCLUSÃO', workload: 64 },
      { code: 'TST0101', name: 'PROJETO INTEGRADOR', workload: 32 },
    ])
  })

  it('lê cada disciplina com nome, nota, marca e tratamento no IRA', () => {
    expect(record.components.map((c) => [c.code, c.name, c.treatment])).toEqual(
      [
        ['TST0001', 'CÁLCULO I', 'counted'],
        ['TST0002', 'ESTRUTURAS DE DADOS', 'failed-attendance'],
        ['TST0003', 'FÍSICA I', 'counted'],
        ['TST0004', 'QUÍMICA', 'locked'],
        ['TST0005', 'ESTÁGIO', 'excluded-activity'],
        ['TST0006', 'INGLÊS', 'excluded-transfer'],
        ['TST0007', 'ÁLGEBRA LINEAR', 'counted'],
        ['TST0008', 'TST0008', 'in-progress'],
      ],
    )
    expect(record.components[0]).toMatchObject({
      period: '2021.1',
      workload: 64,
      classGroup: '01',
      attendance: 100,
      grade: 8,
      status: 'APROVADO',
      mark: null,
    })
    expect(record.components[1]?.mark).toBe('optativo')
    expect(record.components[4]?.mark).toBe('atividade-obrigatoria')
    expect(record.components[5]).toMatchObject({
      classGroup: null,
      grade: 7.5,
    })
  })

  it('tira os docentes que o PDF põe entre o código e a carga horária', () => {
    expect(record.components[6]).toMatchObject({
      period: '2022.1',
      workload: 64,
      grade: 9,
      status: 'APROVADO',
    })
  })

  it('lê a linha quando parte do nome cai entre o código e a carga horária', () => {
    // Nome em duas linhas: a segunda fica na altura da linha da disciplina.
    const lines: PdfLine[] = [
      { text: 'SIGAA Histórico Escolar', x: 30 },
      { text: 'FONTES DE ENERGIAS RENOVÁVEIS PARA ENGENHARIA E', x: 122 },
      {
        text: '2025.1 TST0038 SANITÁRIA 64.00 01A 100.00 8.8 APROVADO MÉDIA',
        x: 39,
      },
      { text: 'Docente(s): ALGUÉM (Doutorado)', x: 122 },
      { text: 'OUTRA DISCIPLINA', x: 122 },
      { text: '2025.1 TST0039 32.00 01A 100.00 9.2 APROVADO MÉDIA', x: 39 },
    ]
    expect(parseAcademicRecord(lines).components).toMatchObject([
      {
        code: 'TST0038',
        name: 'FONTES DE ENERGIAS RENOVÁVEIS PARA ENGENHARIA E SANITÁRIA',
        workload: 64,
        classGroup: '01A',
        grade: 8.8,
        status: 'APROVADO MÉDIA',
      },
      { code: 'TST0039', name: 'OUTRA DISCIPLINA', workload: 32, grade: 9.2 },
    ])
  })

  it('usa a data atual quando o PDF não traz a data de emissão', () => {
    const lines = TRANSCRIPT_LINES.filter((l) => !l.text.startsWith('Emitido'))
    const before = Date.now()
    const issuedAt = Date.parse(parseAcademicRecord(lines).issuedAt)
    expect(issuedAt).toBeGreaterThanOrEqual(before - 1000)
  })

  it('deixa o cabeçalho vazio quando os campos não aparecem', () => {
    const lines: PdfLine[] = [
      { text: 'SIGAA Histórico Escolar', x: 30 },
      { text: '2021.1 TST0001 64 01 100 8,0 APROVADO', x: 30 },
    ]
    expect(parseAcademicRecord(lines)).toMatchObject({
      studentName: '',
      registration: '',
      course: '',
      officialIra: null,
      totalWorkload: null,
      pendingComponents: [],
    })
  })

  it('recusa um PDF que não é histórico do SIGAA', () => {
    const run = () => parseAcademicRecord([{ text: 'Boleto bancário', x: 30 }])
    expect(run).toThrow(AcademicRecordParseError)
    expect(run).toThrow(expect.objectContaining({ reason: 'not-a-record' }))
  })

  it('recusa um histórico sem disciplinas', () => {
    const run = () =>
      parseAcademicRecord([{ text: 'SIGAA - Histórico Escolar', x: 30 }])
    expect(run).toThrow(expect.objectContaining({ reason: 'no-components' }))
  })
})

describe('classifyComponent', () => {
  it.each([
    ['APROVADO', null, 8, 'counted'],
    ['APROVADO POR MÉDIA', 'atividade-optativa', 10, 'excluded-activity'],
    ['APROVEITAMENTO', null, 7, 'excluded-transfer'],
    ['INCORPORADO', null, null, 'excluded-transfer'],
    ['TRANCADO', null, null, 'locked'],
    ['CANCELADO', null, null, 'excluded-other'],
    ['DISPENSADO', null, null, 'excluded-other'],
    ['REPROVADO POR FREQUÊNCIA', null, 3, 'failed-attendance'],
    ['REPROVADO', null, 3, 'counted'],
    ['EM ESPERA', null, null, 'in-progress'],
    ['APROVADO', null, null, 'in-progress'],
  ] as const)('%s → %s', (status, mark, grade, expected) => {
    expect(classifyComponent(status, mark, grade)).toBe(expected)
  })
})
