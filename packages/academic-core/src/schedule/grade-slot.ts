import {
  evaluateExpression,
  type Equivalences,
} from '../requirements/evaluate-requirement'
import { normalizeRequirement } from '../requirements/normalize-requirement'
import type { RequirementExpr } from '../requirements/types'

// O que a agenda precisa saber da EC do estudante: os códigos dela e as
// equivalências dessas disciplinas
export type GradeRules = {
  subjectCodes: ReadonlySet<string>
  equivalences: Equivalences
}

// O que uma disciplina conta para o estudante da EC (D107):
// - curriculum: está na EC;
// - equivalent: cumpre sozinha uma disciplina da EC (D22);
// - partial-equivalent: só cumpre junto do que falta em `missing`;
// - free-elective: qualquer outra, conta como optativa livre.
export type CountsAs =
  | { kind: 'curriculum' }
  | { kind: 'equivalent'; forCode: string }
  | { kind: 'partial-equivalent'; forCode: string; missing: RequirementExpr }
  | { kind: 'free-elective' }

// O que ainda falta da expressão depois de cumprir o código. Undefined quando
// o código não ajuda; null quando ele basta.
function remaining(
  expr: RequirementExpr,
  code: string,
): RequirementExpr | null | undefined {
  if (expr.kind === 'subject') return expr.code === code ? null : undefined

  const parts = expr.items.map((item) => remaining(item, code))
  if (parts.every((part) => part === undefined)) return undefined

  if (expr.kind === 'or') {
    // Só as alternativas que usam o código
    const useful = parts.filter((part) => part !== undefined)
    return useful.some((part) => part === null)
      ? null
      : normalizeRequirement({
          kind: 'or',
          items: useful.filter((part) => part !== null),
        })
  }
  return normalizeRequirement({
    kind: 'and',
    items: expr.items.flatMap((item, index) => {
      const part = parts[index]
      if (part === undefined) return [item]
      return part === null ? [] : [part]
    }),
  })
}

// As equivalências valem só na direção gravada e não se encadeiam (D22). Se o
// código serve a mais de uma disciplina da EC, vence a de menor código, para o
// web e a API responderem o mesmo sem depender da ordem.
export function classifySubject(code: string, rules: GradeRules): CountsAs {
  if (rules.subjectCodes.has(code)) return { kind: 'curriculum' }

  let partial: CountsAs | null = null
  for (const forCode of [...rules.equivalences.keys()].sort()) {
    if (!rules.subjectCodes.has(forCode)) continue
    const expr = rules.equivalences.get(forCode)!
    if (evaluateExpression(expr, (item) => item === code)) {
      return { kind: 'equivalent', forCode }
    }
    const missing = remaining(expr, code)
    if (missing) partial ??= { kind: 'partial-equivalent', forCode, missing }
  }
  return partial ?? { kind: 'free-elective' }
}

// Disciplina da EC cujo lugar a turma ocupa na agenda. Quem equivale só junto
// de outra ocupa o próprio código, para as duas poderem entrar.
export function gradeSlotOf(code: string, rules: GradeRules): string {
  const countsAs = classifySubject(code, rules)
  return countsAs.kind === 'equivalent' ? countsAs.forCode : code
}
