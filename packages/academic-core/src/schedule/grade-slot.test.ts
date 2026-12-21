import { describe, expect, it } from 'vitest'

import { parseRequirement } from '../requirements/parse-requirement'
import { classifySubject, gradeSlotOf, type GradeRules } from './grade-slot'

// Equivalências no texto do SIGAA, para os casos ficarem legíveis
const rules = (
  subjectCodes: string[],
  equivalences: Record<string, string>,
): GradeRules => ({
  subjectCodes: new Set(subjectCodes),
  equivalences: new Map(
    Object.entries(equivalences).map(([code, text]) => {
      const parsed = parseRequirement(text)
      if (!parsed.ok || !parsed.expr) throw new Error(`Inválida: ${text}`)
      return [code, parsed.expr]
    }),
  ),
})

const subject = (code: string) => ({ kind: 'subject' as const, code })

const ec = rules(['SBL0057', 'SBL0080', 'ECO0010', 'ECO0020'], {
  SBL0080: 'EEL0072 OU CEC0058',
  ECO0010: 'AAA0001 E BBB0002',
  ECO0020: '( CCC0003 E ( DDD0004 OU EEE0005 ) ) OU FFF0006',
  // Fora da EC: não conta para o estudante
  XXX0001: 'GGG0007',
})

describe('classifySubject', () => {
  it.each([
    ['SBL0057', { kind: 'curriculum' }],
    ['EEL0072', { kind: 'equivalent', forCode: 'SBL0080' }],
    ['CEC0058', { kind: 'equivalent', forCode: 'SBL0080' }],
    ['FFF0006', { kind: 'equivalent', forCode: 'ECO0020' }],
    ['ZZZ9999', { kind: 'free-elective' }],
    ['GGG0007', { kind: 'free-elective' }],
  ])('%s', (code, expected) => {
    expect(classifySubject(code, ec)).toEqual(expected)
  })

  it('equivalência com E: diz o que falta cursar junto', () => {
    expect(classifySubject('AAA0001', ec)).toEqual({
      kind: 'partial-equivalent',
      forCode: 'ECO0010',
      missing: subject('BBB0002'),
    })
    expect(classifySubject('CCC0003', ec)).toEqual({
      kind: 'partial-equivalent',
      forCode: 'ECO0020',
      missing: { kind: 'or', items: [subject('DDD0004'), subject('EEE0005')] },
    })
    expect(classifySubject('DDD0004', ec)).toEqual({
      kind: 'partial-equivalent',
      forCode: 'ECO0020',
      missing: subject('CCC0003'),
    })
  })

  it('vale só na direção gravada e não encadeia (D22)', () => {
    const chained = rules(['EEL0072', 'AAA0001'], {
      AAA0001: 'BBB0002',
      BBB0002: 'CCC0003',
    })
    // SBL0080 aceita EEL0072, mas a EC com EEL0072 não aceita SBL0080
    expect(classifySubject('SBL0080', chained)).toEqual({
      kind: 'free-elective',
    })
    expect(classifySubject('CCC0003', chained)).toEqual({
      kind: 'free-elective',
    })
  })

  it('serve a duas disciplinas: vence a completa, depois a de menor código', () => {
    const shared = rules(['ECO0001', 'ECO0002', 'ECO0003'], {
      ECO0003: 'AAA0001',
      ECO0002: 'AAA0001',
      ECO0001: 'AAA0001 E BBB0002',
    })
    expect(classifySubject('AAA0001', shared)).toEqual({
      kind: 'equivalent',
      forCode: 'ECO0002',
    })
  })
})

describe('gradeSlotOf', () => {
  it.each([
    ['SBL0080', 'SBL0080'],
    ['EEL0072', 'SBL0080'],
    // Equivale só junto de outra: ocupa o próprio código
    ['AAA0001', 'AAA0001'],
    ['ZZZ9999', 'ZZZ9999'],
  ])('%s ocupa %s', (code, slot) => {
    expect(gradeSlotOf(code, ec)).toBe(slot)
  })
})
