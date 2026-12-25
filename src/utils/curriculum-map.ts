import type {
  Branch,
  CurriculumStructure,
  Nature,
  Subject,
} from '@/types/course'

import { capitalizeWords } from './capitalize-words.ts'
import {
  getChoiceRule,
  getSemesters,
  getUnscheduledElectives,
  isElective,
} from './subject-groups.ts'

export type MapColumn = {
  semester: number
  /** "3º", ou "9º ao 12º" quando os semestres anteriores estão vazios */
  label: string
  /** Horas obrigatórias que estão nas trilhas neste semestre */
  hours: number
}

export type MapPhase = {
  id: string
  name: string
  color: string
  /** Posição da primeira e da última coluna, a partir de 0 */
  start: number
  end: number
}

export type MapLane = {
  key: string
  title: string
  /** Sem cor nas fases, porque cada uma tem a sua */
  color?: string
  phases: MapPhase[]
  mandatoryCount: number
  electiveCount: number
  /** Uma lista por coluna */
  cells: Subject[][]
  /** Regra dos grupos resumidos em cada coluna */
  notes: (string | undefined)[]
}

export type LooseGroup = { key: string; title: string; subjects: Subject[] }

export type CurriculumMap = {
  columns: MapColumn[]
  lanes: MapLane[]
  /** Disciplinas sem semestre definido */
  loose: LooseGroup[]
}

const CORE_COLOR = '#f97316'
const LOOSE_NATURES: Nature[] = ['ATIVIDADE COMPLEMENTAR', 'EXTENSÃO']

/**
 * Vertentes que se sucedem sem coincidir em nenhum semestre, do primeiro ao
 * último, como os ciclos de Medicina. Elas cabem em uma trilha só. Menos de
 * três seria coincidência, e não fases do curso.
 */
function findPhases(
  branches: Branch[],
  cellsOf: (branch: Branch) => Subject[][],
  columnCount: number,
): MapPhase[] {
  const ranges = branches
    .map((branch) => {
      const cells = cellsOf(branch)
      const start = cells.findIndex((cell) => cell.length > 0)
      const end = cells.findLastIndex((cell) => cell.length > 0)
      const isFull = cells.slice(start, end + 1).every((c) => c.length > 0)
      return { ...branch, start, end, isFull }
    })
    .filter((range) => range.start >= 0 && range.isFull)

  // Segue a corrente a partir do primeiro semestre; se duas começam juntas, a
  // que termina antes é a fase, e a outra corre em paralelo
  const phases: MapPhase[] = []
  let next = 0
  while (next < columnCount) {
    const [phase] = ranges
      .filter((range) => range.start === next)
      .sort((a, b) => a.end - b.end)
    if (!phase) return []
    const { id, name, color, start, end } = phase
    phases.push({ id, name, color, start, end })
    next = end + 1
  }

  return phases.length >= 3 ? phases : []
}

/**
 * Disciplinas repetidas entre grupos de escolha, como os internatos com e sem
 * recesso, que têm o mesmo nome. Fica no mapa a de maior carga.
 */
function findRepeated(subjects: Subject[], choiceGroups: Branch[]) {
  const largest = new Map<string, Subject>()
  const inGroups = subjects.filter((subject) =>
    choiceGroups.some((group) => subject.branch.includes(group.id)),
  )
  const keyOf = ({ name, semester }: Subject) => `${semester} ${name}`

  for (const subject of inGroups) {
    const current = largest.get(keyOf(subject))
    if (!current || subject.duration > current.duration) {
      largest.set(keyOf(subject), subject)
    }
  }
  return inGroups.filter((subject) => largest.get(keyOf(subject)) !== subject)
}

/** Alguns nomes vêm do SIGAA em maiúsculas */
const formatTitle = (name: string) =>
  name === name.toUpperCase() ? capitalizeWords(name) : name

/** Monta o mapa da grade: semestres nas colunas e trilhas nas linhas */
export function buildCurriculumMap(
  curriculum: Pick<CurriculumStructure, 'subjects' | 'branchs'>,
): CurriculumMap {
  const { subjects, branchs } = curriculum
  const branches = branchs.filter((branch) => branch.type !== 'SPECIFIC_GROUP')
  const branchIds = new Set(branches.map((branch) => branch.id))
  const hasBranch = (s: Subject) => s.branch.some((id) => branchIds.has(id))

  const unscheduled = getUnscheduledElectives(subjects)
  const electives = subjects.filter(
    (s) =>
      unscheduled.has(s.code) || (s.nature === 'OPTATIVA' && !hasBranch(s)),
  )
  const activities = subjects.filter(
    (s) => LOOSE_NATURES.includes(s.nature) && !hasBranch(s),
  )
  const looseCodes = new Set([...electives, ...activities].map((s) => s.code))
  const scheduled = subjects.filter((s) => !looseCodes.has(s.code))

  const choiceGroups = branchs.filter((b) => b.type === 'SPECIFIC_GROUP')
  const repeated = findRepeated(scheduled, choiceGroups)
  const placed = scheduled.filter((s) => !repeated.includes(s))

  const semesters = getSemesters(placed)
  const cellsOf = (list: Subject[]) =>
    semesters.map((semester) => list.filter((s) => s.semester === semester))
  const branchCells = (branch: Branch) =>
    cellsOf(placed.filter((s) => s.branch.includes(branch.id)))

  const phases = findPhases(branches, branchCells, semesters.length)
  const phaseIds = new Set(phases.map((phase) => phase.id))
  const inPhases = placed.filter((s) => s.branch.some((b) => phaseIds.has(b)))
  const core = placed.filter((s) => !hasBranch(s))

  const noteOf = (semester: number, branch: string[]) => {
    const summarized = repeated.filter(
      (s) =>
        s.semester === semester && s.branch.some((b) => branch.includes(b)),
    )
    const rules = choiceGroups
      .filter((group) => summarized.some((s) => s.branch.includes(group.id)))
      .map(
        (group) =>
          `${formatTitle(group.name)}: ${getChoiceRule(group, curriculum)}`,
      )
    return rules.join(' ') || undefined
  }

  const laneOf = (
    lane: Pick<MapLane, 'key' | 'title' | 'color' | 'phases'>,
    list: Subject[],
    branch: string[] = [],
  ): MapLane => {
    const electiveCount = list.filter(isElective).length
    return {
      ...lane,
      mandatoryCount: list.length - electiveCount,
      electiveCount,
      cells: cellsOf(list),
      notes: semesters.map((semester) => noteOf(semester, branch)),
    }
  }

  const lanes: MapLane[] = [
    laneOf({ key: 'phases', title: 'Fases do curso', phases }, inPhases, [
      ...phaseIds,
    ]),
    laneOf(
      {
        key: 'core',
        title: 'Tronco comum',
        color: CORE_COLOR,
        phases: [],
      },
      core,
    ),
    ...branches
      .filter((branch) => !phaseIds.has(branch.id))
      .map((branch) =>
        laneOf(
          {
            key: branch.id,
            title: formatTitle(branch.name),
            color: branch.color,
            phases: [],
          },
          placed.filter((s) => s.branch.includes(branch.id)),
          [branch.id],
        ),
      ),
  ].filter((lane) => lane.mandatoryCount + lane.electiveCount > 0)

  const loose: LooseGroup[] = [
    {
      key: 'electives',
      title: placed.some(isElective) ? 'Outras optativas' : 'Optativas',
      subjects: electives,
    },
    {
      key: 'activities',
      title: 'Extensão e complementares',
      subjects: activities,
    },
  ].filter((group) => group.subjects.length > 0)

  return {
    columns: semesters.map((semester, index) => {
      const first = (semesters[index - 1] ?? 0) + 1
      return {
        semester,
        label: first < semester ? `${first}º ao ${semester}º` : `${semester}º`,
        hours: placed
          .filter((s) => s.semester === semester && s.nature !== 'OPTATIVA')
          .reduce((total, s) => total + s.duration, 0),
      }
    }),
    lanes,
    loose,
  }
}

/** Trilha das disciplinas sem semestre definido */
export const LOOSE_TRACK = 'loose'

/**
 * A trilha a mostrar no celular, onde só cabe uma por vez. Se os filtros
 * esvaziam a escolhida, vale a que ficou com mais disciplinas: as vertentes
 * dividem algumas, e a filtrada é a que tem todas.
 */
export function getShownTrack(
  { lanes, loose }: CurriculumMap,
  chosen: string,
  getVisible: (subjects: Subject[]) => Subject[],
): string {
  const tracks = [
    ...lanes.map(({ key, cells }) => ({ key, subjects: cells.flat() })),
    { key: LOOSE_TRACK, subjects: loose.flatMap((group) => group.subjects) },
  ].map(({ key, subjects }) => ({ key, count: getVisible(subjects).length }))

  if (tracks.some(({ key, count }) => key === chosen && count > 0)) {
    return chosen
  }

  const fullest = tracks.reduce((a, b) => (b.count > a.count ? b : a))
  return fullest.count > 0 ? fullest.key : chosen
}

/** Todas as disciplinas do mapa, sem repetir as que estão em duas trilhas */
export function getMapSubjects({ lanes, loose }: CurriculumMap): Subject[] {
  return [
    ...new Set([
      ...lanes.flatMap((lane) => lane.cells.flat()),
      ...loose.flatMap((group) => group.subjects),
    ]),
  ]
}

/** O que a disciplina exige e o que ela libera, entre as que estão no mapa */
export function getSubjectLinks(subject: Subject, mapSubjects: Subject[]) {
  return {
    requires: mapSubjects.filter((s) => subject.prerequisites.includes(s.code)),
    unlocks: mapSubjects.filter((s) => s.prerequisites.includes(subject.code)),
  }
}
