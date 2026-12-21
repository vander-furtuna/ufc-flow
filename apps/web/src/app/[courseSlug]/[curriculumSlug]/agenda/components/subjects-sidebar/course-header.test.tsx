// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  classes: {} as Record<string, unknown>,
  extraCourseIds: [] as string[],
}))
vi.mock('@/contexts/course', () => ({
  useCourse: () => ({
    selectedCourse: { id: '1', name: 'Engenharia de Computação' },
    selectedCurriculum: { slug: 'a', period: '2006.2' },
  }),
}))
vi.mock('@/contexts/class', () => ({ useClass: () => mocks.classes }))
vi.mock('@/contexts/schedule', () => ({
  useSchedule: () => ({
    currentSchedule: { extraCourseIds: mocks.extraCourseIds },
  }),
}))
vi.mock('@/components/notifications/notification-bell', () => ({
  NotificationBell: () => <span>sino</span>,
}))
vi.mock('@/components/user-menu', () => ({
  UserMenu: () => <span>conta</span>,
}))

import { CourseHeader } from './course-header'

beforeEach(() => {
  mocks.extraCourseIds = []
  mocks.classes = {
    currentYear: 2026,
    currentSemester: 1,
    isClassLoading: false,
    officialTerm: { year: 2026, semester: 1 },
    changeYear: vi.fn(),
    changeSemester: vi.fn(),
    handleRefreshSubjectInformations: vi.fn(),
  }
})
afterEach(cleanup)

describe('CourseHeader', () => {
  it('mostra curso, semestre e grade, e atualiza as turmas', async () => {
    const user = userEvent.setup()
    render(<CourseHeader onShowExtras={vi.fn()} />)
    expect(
      screen.getByRole('heading', { name: 'Engenharia de Computação' }),
    ).toBeTruthy()
    expect(screen.getByText('Grade 2006.2')).toBeTruthy()
    expect(screen.queryByText(/curso(s)?$/)).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Atualizar turmas' }))
    expect(
      mocks.classes.handleRefreshSubjectInformations,
    ).toHaveBeenCalledOnce()
    await user.click(
      screen.getByRole('button', { name: 'Semestre letivo 2026.1, alterar' }),
    )
    expect(
      screen.getByRole('dialog', { name: 'Alterar Semestre' }),
    ).toBeTruthy()
  })

  it('o chip conta os cursos extras e abre a aba deles', async () => {
    const user = userEvent.setup()
    const onShowExtras = vi.fn()
    mocks.extraCourseIds = ['2']
    const { rerender } = render(<CourseHeader onShowExtras={onShowExtras} />)
    await user.click(screen.getByRole('button', { name: '+1 curso' }))
    expect(onShowExtras).toHaveBeenCalledOnce()

    mocks.extraCourseIds = ['2', '3']
    rerender(<CourseHeader onShowExtras={onShowExtras} />)
    expect(screen.getByRole('button', { name: '+2 cursos' })).toBeTruthy()
  })

  it('só no celular traz o sino e a conta', () => {
    const { rerender } = render(<CourseHeader onShowExtras={vi.fn()} />)
    expect(screen.queryByText('sino')).toBeNull()
    rerender(<CourseHeader isMobile onShowExtras={vi.fn()} />)
    expect(screen.getByText('sino')).toBeTruthy()
    expect(screen.getByText('conta')).toBeTruthy()
  })
})
