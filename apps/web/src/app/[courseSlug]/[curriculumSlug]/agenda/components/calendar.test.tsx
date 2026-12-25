// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ScheduledClass } from '@/types/class'

const mocks = vi.hoisted(() => ({
  scheduleClasses: [] as unknown[],
}))
vi.mock('@/contexts/course', () => ({
  useCourse: () => ({
    courses: [],
    selectedCourse: null,
    selectedCurriculum: null,
  }),
}))
vi.mock('@/contexts/class', () => ({
  useClass: () => ({ getMergedSubjectInformationByCode: () => undefined }),
}))
vi.mock('@/contexts/schedule', () => ({
  useSchedule: () => ({
    scheduleClasses: mocks.scheduleClasses,
    removeClassFromSchedule: vi.fn(),
  }),
}))
vi.mock('@/hooks/use-media-query', () => ({ useMediaQuery: () => false }))
vi.mock('./selected-subject-dialog', () => ({
  SelectedSubjectDialog: () => null,
}))

import { Calendar } from './calendar'

const classOn = (day: string) =>
  ({
    id: `turma-${day}`,
    code: 'SBL0057',
    name: 'CÁLCULO I',
    sectionId: '01',
    color: 'blue',
    schedule: [{ id: day, day, startTime: '08:00', endTime: '10:00' }],
  }) as unknown as ScheduledClass

beforeEach(() => {
  mocks.scheduleClasses = []
})
afterEach(cleanup)

describe('Calendar', () => {
  it('vai de segunda a sexta sem aula no fim de semana', () => {
    mocks.scheduleClasses = [classOn('SEX')]
    render(<Calendar />)
    expect(screen.getByText('Sexta')).toBeTruthy()
    expect(screen.queryByText('Sábado')).toBeNull()
  })

  it('mostra o sábado e a aula dele', () => {
    mocks.scheduleClasses = [classOn('SAB')]
    render(<Calendar />)
    expect(screen.getByText('Sábado')).toBeTruthy()
    expect(screen.getByText('Cálculo I')).toBeTruthy()
    expect(screen.queryByText('Domingo')).toBeNull()
  })
})
