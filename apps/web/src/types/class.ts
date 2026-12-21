import type { CountsAs } from '@ufc-flow/academic-core'

export type ScheduleTime = {
  id: string
  day: string
  startTime: string
  endTime: string
}

export type DateRange = {
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
}

export type Instructor = {
  name: string
  siape: string
  profileUrl: string
}

// Reserva de vagas de um curso numa turma: a mesma turma pode atender vários
export type SectionOffer = {
  courseId: string
  reservedSeats: number
}

export type ClassSection = {
  id: string
  term: string
  sectionId: string
  instructors: Instructor[]
  reservedSeats: number
  schedule: ScheduleTime[]
  validity: DateRange
  code: string
  name: string
  // Turmas de outros cursos (D107); ids SIGAA dos cursos.
  // Curso cuja lista trouxe a turma; ausente = curso da agenda
  offeringCourseId?: string
  offers?: SectionOffer[]
  // De onde veio a turma. Só as da API entram numa agenda da conta
  source?: 'api' | 'sigaa'
}

export type ScheduledClassColor =
  | 'red'
  | 'orange'
  | 'lime'
  | 'green'
  | 'emerald'
  | 'teal'
  | 'cyan'
  | 'blue'
  | 'violet'
  | 'fuchsia'
  | 'pink'
  | 'rose'

export type ScheduledClass = ClassSection & {
  color: ScheduledClassColor
  // O que a turma conta para o estudante, pela EC dele
  countsAs?: CountsAs
  // Agenda na conta: horário ou docentes mudaram no SIGAA depois que a
  // turma entrou, ou a turma saiu do SIGAA
  changed?: boolean
  removed?: boolean
}

export type SubjectGroup = {
  code: string
  name: string
  classes: ClassSection[]
}

export type StorageClass = {
  year: number
  semester: number
  classGroup: SubjectGroup[]
  // De onde vieram as turmas: da coleta da API (ids estáveis) ou do SIGAA
  source?: 'api' | 'sigaa'
}
