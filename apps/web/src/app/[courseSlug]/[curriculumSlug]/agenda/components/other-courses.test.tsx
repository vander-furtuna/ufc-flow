// @vitest-environment jsdom
import type { RequirementExpr } from '@ufc-flow/academic-core'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  gradeRulesOf,
  mergeCourseClassGroups,
} from '@/lib/planning/extra-courses'
import type { ClassSection, ScheduledClass, StorageClass } from '@/types/class'
import type { Subject } from '@/types/course'

const mocks = vi.hoisted(() => ({
  course: {} as Record<string, unknown>,
  classes: {} as Record<string, unknown>,
  schedule: {} as Record<string, unknown>,
}))
vi.mock('@/contexts/course', () => ({ useCourse: () => mocks.course }))
vi.mock('@/contexts/class', () => ({ useClass: () => mocks.classes }))
vi.mock('@/contexts/schedule', () => ({ useSchedule: () => mocks.schedule }))
vi.mock('@/contexts/filter', () => ({
  useFilter: () => ({ normalizedQueryFilter: '' }),
}))
vi.mock('@/components/floy', () => ({
  FloyCard: ({ children }: { children: React.ReactNode }) => children,
  FloyIcon: () => null,
}))

import { SelectedSubjectDialog } from './selected-subject-dialog'
import { OtherCoursesPanel } from './subjects-sidebar/other-courses-panel'
import { SubjectItem } from './subjects-sidebar/subject-item'

const subject = (
  code: string,
  name: string,
  equivalences: string[] = [],
  equivalenceExpr?: RequirementExpr,
): Subject => ({
  id: code,
  code,
  name,
  semester: 1,
  duration: 64,
  nature: 'OBRIGATÓRIA',
  type: 'DISCIPLINA',
  branch: [],
  prerequisites: [],
  corequisites: [],
  equivalences,
  ...(equivalenceExpr ? { equivalenceExpr } : {}),
  slug: '',
})

const ownSubjects = [
  subject('SBL0057', 'CÁLCULO I'),
  subject('SBL0080', 'INTELIGÊNCIA', ['EEL0072']),
  subject('SBL0090', 'CIRCUITOS', ['EEL0001', 'EEL0002'], {
    kind: 'and',
    items: [
      { kind: 'subject', code: 'EEL0001' },
      { kind: 'subject', code: 'EEL0002' },
    ],
  }),
]

const section = (
  code: string,
  name: string,
  sectionId: string,
  day: string,
): ClassSection => ({
  id: `${code}-${sectionId}`,
  term: '2026.2',
  sectionId,
  instructors: [],
  reservedSeats: 20,
  schedule: [{ id: 's', day, startTime: '08:00', endTime: '10:00' }],
  validity: { startDate: '', endDate: '' },
  code,
  name,
})

const listOf = (
  classes: ClassSection[],
  source: 'api' | 'sigaa' = 'api',
): StorageClass => ({
  year: 2026,
  semester: 2,
  source,
  classGroup: [...new Set(classes.map((cls) => cls.code))].map((code) => ({
    code,
    name: classes.find((cls) => cls.code === code)!.name,
    classes: classes.filter((cls) => cls.code === code),
  })),
})

const own = listOf([section('SBL0057', 'CÁLCULO I', '01', 'SEG')])
const other = [
  section('SBL0057', 'CÁLCULO I', '02', 'TER'),
  section('EEL0072', 'REDES NEURAIS', '01', 'QUA'),
  section('EEL0001', 'CIRCUITOS A', '01', 'SEG'),
  section('EEL0999', 'ANTENAS', '01', 'SEX'),
]

function setup({
  extraCourseIds = ['2'],
  extra = listOf(other) as StorageClass | null,
  scheduled = [] as ScheduledClass[],
  mode = 'local',
} = {}) {
  const curriculum = { slug: 'a', subjects: ownSubjects, isCurrent: true }
  const home = {
    id: '1',
    name: 'Engenharia de Computação',
    curriculumStructures: [curriculum],
  }
  mocks.course = {
    courses: [
      home,
      { id: '2', name: 'Engenharia Elétrica', curriculumStructures: [] },
      ...['3', '4', '5'].map((id) => ({
        id,
        name: `Curso ${id}`,
        curriculumStructures: [],
      })),
    ],
    selectedCourse: home,
    selectedCurriculum: curriculum,
  }
  const merged = mergeCourseClassGroups([
    { courseId: '1', data: own },
    ...(extra ? [{ courseId: '2', data: extra }] : []),
  ])
  const find = (groups: StorageClass['classGroup'], code: string) =>
    groups.find((group) => group.code === code) ?? null
  mocks.classes = {
    extraClassGroups: extra ? { '2': extra } : {},
    isExtraClassLoading: false,
    isClassLoading: false,
    currentClassGroup: own,
    currentYear: 2026,
    currentSemester: 2,
    handleRefreshSubjectInformations: vi.fn(),
    getSubjectInformationByCode: (code: string) => find(own.classGroup, code),
    getMergedSubjectInformationByCode: (code: string) => find(merged, code),
  }
  mocks.schedule = {
    currentSchedule: { extraCourseIds },
    scheduleClasses: scheduled,
    gradeRules: gradeRulesOf(curriculum),
    completedSubjects: [],
    sync: { mode },
    setScheduleExtraCourses: vi.fn(),
    addClassToSchedule: vi.fn(),
    removeClassFromSchedule: vi.fn(),
    toggleCompletedSubject: vi.fn(),
  }
  return userEvent.setup()
}

beforeEach(() => vi.clearAllMocks())
afterEach(cleanup)

describe('OtherCoursesPanel', () => {
  it('mostra o que cada disciplina conta, da grade para a optativa livre', () => {
    setup()
    render(<OtherCoursesPanel />)
    const labels = [
      'Da sua grade',
      'Equivale a Inteligência',
      'Equivale a Circuitos junto de EEL0002',
      'Optativa livre',
    ]
    const cards = screen
      .getAllByRole('button')
      .map((button) => button.textContent)
      .filter((text) => labels.some((label) => text.includes(label)))
    expect(cards).toHaveLength(4)
    labels.forEach((label, index) => expect(cards[index]).toContain(label))
  })

  it('escolhe e tira cursos, e no limite some o + Curso', async () => {
    const user = setup()
    const { rerender } = render(<OtherCoursesPanel />)
    await user.click(screen.getByRole('button', { name: 'Curso' }))
    await user.click(screen.getByRole('button', { name: 'Curso 3' }))
    expect(mocks.schedule.setScheduleExtraCourses).toHaveBeenLastCalledWith([
      '2',
      '3',
    ])
    await user.click(
      screen.getByRole('button', {
        name: 'Tirar Engenharia Elétrica da agenda',
      }),
    )
    expect(mocks.schedule.setScheduleExtraCourses).toHaveBeenLastCalledWith([])

    setup({ extraCourseIds: ['2', '3', '4'] })
    rerender(<OtherCoursesPanel />)
    expect(screen.queryByRole('button', { name: 'Curso' })).toBeNull()
  })

  it('diz quando a lista falhou e quando não dá para guardar na conta', async () => {
    const user = setup({ extra: null })
    const { rerender } = render(<OtherCoursesPanel />)
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(
      mocks.classes.handleRefreshSubjectInformations,
    ).toHaveBeenCalledOnce()

    setup({ extra: listOf(other, 'sigaa'), mode: 'account' })
    rerender(<OtherCoursesPanel />)
    expect(screen.getByText(/ainda não coletou as turmas/)).toBeTruthy()
  })
})

describe('SelectedSubjectDialog', () => {
  it('separa as turmas do curso, de outros cursos e a equivalente', async () => {
    const user = setup()
    render(
      <SelectedSubjectDialog subject={ownSubjects[0]!}>
        <button type="button">abrir</button>
      </SelectedSubjectDialog>,
    )
    await user.click(screen.getByText('abrir'))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('Para Engenharia de Computação')).toBeTruthy()
    expect(dialog.getByText('De outros cursos')).toBeTruthy()
    expect(
      dialog.getByText(/Vagas reservadas para Engenharia Elétrica/),
    ).toBeTruthy()

    await user.click(dialog.getByRole('switch', { name: /Já concluída/ }))
    expect(mocks.schedule.toggleCompletedSubject).toHaveBeenCalledWith(
      'SBL0057',
    )
    await user.click(dialog.getByRole('button', { name: 'Adicionar turma 02' }))
    expect(mocks.schedule.addClassToSchedule).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'SBL0057-02', offeringCourseId: '2' }),
    )
  })

  it('a equivalente com E conflita com a agenda e não toma a vaga', async () => {
    const user = setup({
      scheduled: [
        { ...section('SBL0057', 'CÁLCULO I', '01', 'SEG'), color: 'blue' },
      ],
    })
    render(
      <SelectedSubjectDialog subject={ownSubjects[2]!}>
        <button type="button">abrir</button>
      </SelectedSubjectDialog>,
    )
    await user.click(screen.getByText('abrir'))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText(/junto de EEL0002/)).toBeTruthy()
    expect(dialog.getByText(/Conflita com: Cálculo I/)).toBeTruthy()
    expect(
      dialog
        .getByRole('button', { name: 'Adicionar turma 01' })
        .hasAttribute('disabled'),
    ).toBe(true)
  })
})

describe('SubjectItem', () => {
  it('a turma equivalente conta como agendada e a lixeira a tira', async () => {
    const equivalent: ScheduledClass = {
      ...section('EEL0072', 'REDES NEURAIS', '01', 'QUA'),
      color: 'teal',
    }
    const user = setup({ scheduled: [equivalent] })
    render(
      <SubjectItem index={0} subject={ownSubjects[1]!} colors={['#000']} />,
    )
    expect(screen.getByText(/por equivalência \(EEL0072\)/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Tirar da agenda' }))
    expect(mocks.schedule.removeClassFromSchedule).toHaveBeenCalledWith(
      equivalent,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Inteligência' }))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('avisa que há turma em outro curso', () => {
    setup()
    render(
      <SubjectItem index={0} subject={ownSubjects[0]!} colors={['#000']} />,
    )
    expect(screen.getByText('+1 turma em outro curso')).toBeTruthy()
  })
})
