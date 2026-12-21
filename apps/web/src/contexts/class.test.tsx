// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { StorageClass } from '@/types/class'

const mocks = vi.hoisted(() => ({
  session: { data: { id: 'u1' } as { id: string } | null },
  course: {
    courses: [
      { id: '1', slug: 'eng-comp' },
      { id: '2', slug: 'eng-eletrica' },
      { id: '3', slug: 'psicologia' },
    ],
    selectedCourse: { id: '1', slug: 'eng-comp' },
  },
  manager: { fetchScheduleData: vi.fn(), refreshScheduleData: vi.fn() },
}))

vi.mock('@/lib/auth/use-session', () => ({ useSession: () => mocks.session }))
vi.mock('@/lib/indexeddb', () => ({ useScheduleManager: () => mocks.manager }))
vi.mock('./course', () => ({ useCourse: () => mocks.course }))

import { ClassProvider, useClass } from './class'

const listOf = (sectionId: string): StorageClass => ({
  year: 2026,
  semester: 2,
  source: 'api',
  classGroup: [
    {
      code: 'SBL0057',
      name: 'CÁLCULO I',
      classes: [
        {
          id: sectionId,
          term: '2026.2',
          sectionId,
          instructors: [],
          reservedSeats: 10,
          schedule: [],
          validity: { startDate: '', endDate: '' },
          code: 'SBL0057',
          name: 'CÁLCULO I',
        },
      ],
    },
  ],
})

const current = { api: null as unknown as ReturnType<typeof useClass> }

function Probe() {
  const api = useClass()
  useLayoutEffect(() => {
    current.api = api
  })
  const sections = (
    group: ReturnType<typeof api.getSubjectInformationByCode>,
  ) => group?.classes.map((cls) => cls.sectionId).join(',') ?? ''
  return (
    <p data-testid="probe">
      {sections(api.getSubjectInformationByCode('SBL0057'))}|
      {sections(api.getMergedSubjectInformationByCode('SBL0057'))}|
      {api.isExtraClassLoading ? 'carregando' : 'pronto'}
    </p>
  )
}

const probe = () => screen.getByTestId('probe').textContent

const renderProvider = () =>
  render(
    <ClassProvider initialTerm={{ year: 2026, semester: 2 }}>
      <Probe />
    </ClassProvider>,
  )

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  mocks.manager.fetchScheduleData.mockImplementation(async (id: string) => {
    if (id === '3') throw new Error('fora do ar')
    return listOf(`T${id}`)
  })
})
afterEach(cleanup)

describe('ClassProvider com cursos extras', () => {
  it('junta as turmas dos extras; o que falha não derruba os outros', async () => {
    renderProvider()
    await waitFor(() => expect(probe()).toBe('T1|T1|pronto'))
    act(() => current.api.setExtraCourseIds(['2', '3', '1']))
    expect(probe()).toBe('T1|T1|carregando')
    await waitFor(() => expect(probe()).toBe('T1|T1,T2|pronto'))
    expect(Object.keys(current.api.extraClassGroups)).toEqual(['2'])
    // Logado, a lista do extra também precisa vir da API, pelo slug
    expect(mocks.manager.fetchScheduleData).toHaveBeenCalledWith(
      '2',
      2026,
      2,
      false,
      'eng-eletrica',
      true,
    )
    expect(mocks.manager.fetchScheduleData).toHaveBeenCalledTimes(3)
  })

  it('atualizar relê também os extras e mantém o que falhar', async () => {
    renderProvider()
    act(() => current.api.setExtraCourseIds(['2']))
    await waitFor(() => expect(probe()).toBe('T1|T1,T2|pronto'))

    mocks.manager.refreshScheduleData.mockImplementation(async (id: string) =>
      listOf(`N${id}`),
    )
    await act(async () => current.api.handleRefreshSubjectInformations())
    await waitFor(() => expect(probe()).toBe('N1|N1,N2|pronto'))

    mocks.manager.refreshScheduleData.mockImplementation(async (id: string) => {
      if (id === '2') throw new Error('fora do ar')
      return listOf(`M${id}`)
    })
    await act(async () => current.api.handleRefreshSubjectInformations())
    await waitFor(() => expect(probe()).toBe('M1|M1,N2|pronto'))
  })

  it('trocar de semestre busca os extras do semestre novo', async () => {
    renderProvider()
    act(() => current.api.setExtraCourseIds(['2']))
    await waitFor(() => expect(probe()).toBe('T1|T1,T2|pronto'))
    act(() => current.api.changeSemester(1))
    expect(probe()).toContain('carregando')
    await waitFor(() => expect(probe()).toContain('pronto'))
    expect(mocks.manager.fetchScheduleData).toHaveBeenCalledWith(
      '2',
      2026,
      1,
      false,
      'eng-eletrica',
      true,
    )
  })
})
