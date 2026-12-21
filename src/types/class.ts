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

// Reserva de vagas de um curso numa turma. A mesma turma pode atender
// vários cursos (D12 da v2)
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
  /** Id SIGAA do curso cuja lista trouxe a turma; ausente = curso da agenda */
  offeringCourseId?: string
  /** Reserva de cada curso que lista a turma, quando ela vem de várias listas */
  offers?: SectionOffer[]
}

/** O que a turma conta para o estudante, pela EC dele */
export type CountsAs =
  | { kind: 'curriculum' }
  | { kind: 'equivalent'; forCode: string }
  | { kind: 'free-elective' }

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
  | 'fuschia'
  | 'pink'
  | 'rose'

export type ScheduledClass = ClassSection & {
  color: ScheduledClassColor
  /** Ausente nas agendas antigas até a migração para o formato 2 */
  countsAs?: CountsAs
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
}
