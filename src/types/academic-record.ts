/** Marcador antes do código no histórico do SIGAA (legenda do PDF). */
export type ComponentMark =
  | 'optativo' // *
  | 'equivalente-obrigatorio' // e
  | 'equivalente-optativo' // &
  | 'optativo-livre' // #
  | 'atividade-obrigatoria' // @
  | 'atividade-optativa' // §
  | null

/** Como o componente entra (ou não) no IRA Individual. */
export type IraTreatment =
  | 'counted' // nota entra na média ponderada
  | 'failed-attendance' // reprovado por frequência: entra com nota zero
  | 'locked' // trancado: entra só na penalidade (T)
  | 'excluded-transfer' // aproveitamento interno/externo
  | 'excluded-activity' // atividade (@ / §), não é disciplina
  | 'excluded-other' // cancelado, dispensado etc.
  | 'in-progress' // matriculado, ainda sem nota

export type AcademicComponent = {
  period: string // "2024.1"
  code: string
  name: string
  workload: number // carga horária (h)
  classGroup: string | null
  attendance: number | null // %
  grade: number | null
  status: string // texto original da situação
  mark: ComponentMark
  treatment: IraTreatment
}

export type WorkloadSummary = {
  required: number
  completed: number
  pending: number
}

export type PendingComponent = {
  code: string
  name: string
  workload: number
}

export type AcademicRecord = {
  studentName: string
  registration: string // matrícula
  course: string
  curriculum: string | null
  campus: string | null
  entryPeriod: string | null
  entryMode: string | null
  status: string | null
  periodCount: number | null
  /** IRA impresso no PDF (o SIGAA só atualiza depois que o semestre fecha). */
  officialIra: number | null
  officialIraGeral: number | null
  issuedAt: string // ISO
  components: AcademicComponent[]
  totalWorkload: WorkloadSummary | null
  optionalWorkload: WorkloadSummary | null
  pendingComponents: PendingComponent[]
}

export type SemesterStats = {
  period: string
  /** Peso do semestre no IRA: mínimo(6, ordem do semestre). */
  weight: number
  /** Média ponderada por carga horária das disciplinas com nota no semestre. */
  mean: number | null
  /** IRA acumulado até o fim deste semestre. */
  cumulativeIra: number | null
  countedWorkload: number
  lockedWorkload: number
  approved: number
  failed: number
  locked: number
  excluded: number
  inProgress: number
  components: AcademicComponent[]
}

export type IraBreakdown = {
  /** IRA com todos os semestres que já têm nota (o próximo IRA). */
  ira: number | null
  /** IRA sem o último semestre com nota: deve bater com o do SIGAA. */
  previousIra: number | null
  /** IRA se não houvesse trancamentos (só para mostrar o custo deles). */
  iraWithoutLocks: number | null
  lockPenaltyFactor: number
  weightedSum: number
  weightSum: number
  lockedWorkload: number
  attemptedWorkload: number
  semesters: SemesterStats[]
  lastGradedPeriod: string | null
  matchesOfficial: boolean | null
}

export type StoredAcademicRecord = {
  id: 'current'
  record: AcademicRecord
  /** Um ponto por histórico enviado, para acompanhar as atualizações. */
  uploads: {
    issuedAt: string
    officialIra: number | null
    ira: number | null
  }[]
  savedAt: string
}
