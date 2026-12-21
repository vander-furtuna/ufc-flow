// Lê o texto do "Histórico Escolar" emitido pelo SIGAA da UFC.
// Recebe as linhas já montadas a partir das posições do PDF (veja
// `extract-pdf-lines.ts`) e devolve só o que o UFC Flow usa: nada de
// endereço, filiação ou documentos.

import type {
  AcademicComponent,
  AcademicRecord,
  ComponentMark,
  IraTreatment,
  PendingComponent,
  WorkloadSummary,
} from './types'

export type PdfLine = {
  text: string
  /** Posição horizontal (pt) do primeiro pedaço de texto da linha. */
  x: number
}

export type ParseFailureReason = 'not-a-record' | 'no-components'

export class AcademicRecordParseError extends Error {
  readonly reason: ParseFailureReason

  constructor(message: string, reason: ParseFailureReason) {
    super(message)
    this.name = 'AcademicRecordParseError'
    this.reason = reason
  }
}

const MARKS: Record<string, ComponentMark> = {
  '*': 'optativo',
  e: 'equivalente-obrigatorio',
  '&': 'equivalente-optativo',
  '#': 'optativo-livre',
  '@': 'atividade-obrigatoria',
  '§': 'atividade-optativa',
}

const CODE = String.raw`[A-Z]{2,6}\d{3,5}[A-Z]?`

// Nomes longos quebram em várias linhas, e uma delas pode cair na altura da
// linha da disciplina, entre o código e a carga horária (grupo 4).
const ROW = new RegExp(
  String.raw`^(\d{4}\.\d)\s+(?:([*e&#@§])\s+)?(${CODE})\s+(?:([^\d\s].*?)\s+)??(\d+(?:[.,]\d+)?)\s+(\S+)\s+(\S+)\s+(\S+)\s+(.+)$`,
)

const PENDING_ROW = new RegExp(String.raw`^(${CODE})\s+(.+?)\s+(\d+)\s*h$`)

const INLINE_TEACHERS =
  /\s+(?:Docente\(s\)|Docentes?|Orienta[çc][ãa]o)\s*:.*?(?=\s+\d+[.,]\d{2}\s+\S+\s+\S+\s+\S+\s+\S)/i
const TEACHER_LINE = /^(Docente|Orienta[çc][ãa]o|Coorienta)/i
const TEACHER_CONTINUATION = /\((Doutorado|Mestrado|Gradua|Especializa|Livre)/i

/** Pedaço da linha onde fica o nome da disciplina (coluna "Componente Curricular"). */
const NAME_COLUMN = { min: 95, max: 170 }

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
}

function toNumber(value: string | undefined | null): number | null {
  if (!value) return null
  const parsed = Number(value.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

export function classifyComponent(
  status: string,
  mark: ComponentMark,
  grade: number | null,
): IraTreatment {
  const s = normalize(status)

  if (mark === 'atividade-obrigatoria' || mark === 'atividade-optativa') {
    return 'excluded-activity'
  }
  if (/APROVT|APROVEITAMENTO|INCORPORAD/.test(s)) return 'excluded-transfer'
  if (/TRANCAD/.test(s)) return 'locked'
  if (/CANCELAD|DISPENSAD|EXCLUID|DESISTEN|CUMPRIU|INDEFERID/.test(s)) {
    return 'excluded-other'
  }
  if (/REPROVAD/.test(s) && /FALTA|FREQ/.test(s)) return 'failed-attendance'
  if (/MATRICULAD|EM ESPERA|CURSANDO/.test(s) || grade === null) {
    return 'in-progress'
  }
  return 'counted'
}

function parseWorkload(text: string, label: RegExp): WorkloadSummary | null {
  const match = text.match(
    new RegExp(`${label.source}\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(\\d+)`),
  )
  if (!match) return null
  return {
    required: Number(match[1]),
    completed: Number(match[2]),
    pending: Number(match[4]),
  }
}

function parseIssuedAt(text: string): string {
  const match = text.match(
    /Emitido em:\s*(\d{2})\/(\d{2})\/(\d{4})(?:\s*às\s*(\d{2}):(\d{2}))?/,
  )
  if (!match) return new Date().toISOString()
  const [, day, month, year, hour = '00', minute = '00'] = match
  // Horário de Fortaleza (UTC-3), sem horário de verão.
  return new Date(
    `${year}-${month}-${day}T${hour}:${minute}:00-03:00`,
  ).toISOString()
}

function pick(text: string, pattern: RegExp): string | null {
  const value = text.match(pattern)?.[1]?.trim()
  return value && value !== '--' ? value : null
}

export function parseAcademicRecord(lines: PdfLine[]): AcademicRecord {
  const fullText = lines.map((line) => line.text).join('\n')

  if (!/Hist[óo]rico Escolar/i.test(fullText) || !/SIGAA/.test(fullText)) {
    throw new AcademicRecordParseError(
      'Esse PDF não parece ser um histórico escolar do SIGAA.',
      'not-a-record',
    )
  }

  const components: AcademicComponent[] = []
  const pendingComponents: PendingComponent[] = []
  let nameBuffer: string[] = []
  let inTeachers = false
  let inPending = false

  for (const line of lines) {
    const text = line.text.trim()

    if (/Obrigat[óo]rios Pendentes/i.test(text)) {
      inPending = true
      continue
    }

    if (inPending) {
      const pending = text.match(PENDING_ROW)
      if (pending) {
        const [, code = '', name = '', workload = ''] = pending
        pendingComponents.push({
          code,
          name: name.trim(),
          workload: Number(workload),
        })
        continue
      }
      if (/^(P[áa]gina|Para verificar|SIGAA|UFC|PROGRAD|Av\.)/.test(text)) {
        continue
      }
    }

    // Quando a lista de docentes é longa, o PDF a põe na mesma altura da
    // linha da disciplina, entre o código e a carga horária.
    const rowText = text.replace(INLINE_TEACHERS, '')
    const row = rowText.match(ROW)
    if (row) {
      inPending = false
      // Os grupos obrigatórios da ROW sempre casam; os padrões só satisfazem o tipo.
      const [
        ,
        period = '',
        rawMark,
        code = '',
        inlineName,
        ch = '',
        classGroup = '',
        freq = '',
        rawGrade = '',
        rest = '',
      ] = row
      const status = rest
        .replace(/\s*(Docente|Orienta[çc][ãa]o|Coorienta)\S*\s*:.*$/i, '')
        .trim()
      const mark = rawMark ? (MARKS[rawMark] ?? null) : null
      const grade = toNumber(rawGrade)
      components.push({
        period,
        code,
        name:
          [...nameBuffer, inlineName ?? '']
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim() || code,
        workload: toNumber(ch) ?? 0,
        classGroup: classGroup === '--' ? null : classGroup,
        attendance: toNumber(freq),
        grade,
        status,
        mark,
        treatment: classifyComponent(status, mark, grade),
      })
      nameBuffer = []
      inTeachers = /Docente|Orienta/i.test(text)
      continue
    }

    if (TEACHER_LINE.test(text)) {
      inTeachers = true
      nameBuffer = []
      continue
    }

    if (inTeachers && TEACHER_CONTINUATION.test(text)) continue

    const isNameColumn = line.x >= NAME_COLUMN.min && line.x <= NAME_COLUMN.max
    if (isNameColumn && /[A-ZÀ-Ú]/.test(text) && text === text.toUpperCase()) {
      inTeachers = false
      nameBuffer.push(text)
    } else if (!isNameColumn) {
      // Cabeçalhos de página, do semestre etc. separam um nome do outro.
      nameBuffer = []
    }
  }

  if (components.length === 0) {
    throw new AcademicRecordParseError(
      'Não encontramos nenhuma disciplina nesse histórico.',
      'no-components',
    )
  }

  const nameMatch = fullText.match(/Nome:\s+(.+?)\s+Matr[íi]cula:\s+(\d+)/)
  const courseRaw = pick(fullText, /Curso:\s+(?:\d+\s*-\s*)?(.+)/)

  return {
    studentName: nameMatch?.[1]?.trim() ?? '',
    registration: nameMatch?.[2] ?? '',
    course: courseRaw?.split(' - ')[0]?.trim() ?? '',
    curriculum: pick(fullText, /Curr[íi]culo:\s+(\S+)/),
    campus: pick(fullText, /Munic[íi]pio:\s+(.+?)\s+Turno:/),
    entryPeriod: pick(fullText, /Per[íi]odo Inicial:\s+(\d{4}\.\d)/),
    entryMode: pick(fullText, /Forma de Ingresso:\s+(.+?)\s+Ano\//),
    status: pick(fullText, /Status:\s+(\S+)/),
    periodCount: toNumber(
      pick(fullText, /Contagem de Per[íi]odos Letivos:\s+(\d+)/),
    ),
    officialIra: toNumber(pick(fullText, /IRA - Individual:\s+([\d.,]+)/)),
    officialIraGeral: toNumber(pick(fullText, /IRA - Geral:\s+([\d.,]+)/)),
    issuedAt: parseIssuedAt(fullText),
    components,
    totalWorkload: parseWorkload(fullText, /Carga Hor[áa]ria Total/),
    optionalWorkload: parseWorkload(fullText, /Carga Hor[áa]ria Optativa/),
    pendingComponents,
  }
}
