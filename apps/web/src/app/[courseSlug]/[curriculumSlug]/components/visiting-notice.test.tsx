// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  enrollment: null as unknown,
  refresh: vi.fn(),
  saveSlugToCookie: vi.fn(async () => undefined),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: mocks.refresh, push: vi.fn() }),
}))
vi.mock('@/services/slug/save-slug', () => ({
  saveSlugToCookie: mocks.saveSlugToCookie,
}))
vi.mock('@/lib/academic-record/use-academic', () => ({
  useCurrentEnrollment: () => ({ enrollment: mocks.enrollment }),
}))
vi.mock('@/contexts/course', () => ({
  useCourse: () => ({
    courses: [
      {
        slug: 'medicina',
        name: 'Medicina',
        curriculumStructures: [{ slug: '2024-1' }, { slug: '2017-1' }],
      },
      {
        slug: 'musica',
        name: 'Música',
        curriculumStructures: [{ slug: '2020-1' }],
      },
    ],
  }),
}))

import { VisitingNotice } from './visiting-notice'

const enrolledIn = (course: string, curriculum: string) => ({
  course: { slug: course },
  curriculum: { slug: curriculum },
})

beforeEach(() => {
  mocks.enrollment = null
  vi.clearAllMocks()
})
afterEach(cleanup)

describe('VisitingNotice', () => {
  it('não aparece no próprio curso, nem sem curso salvo', () => {
    const { rerender } = render(
      <VisitingNotice
        path="/medicina/2017-1"
        savedCoursePath="/medicina/2024-1"
      />,
    )
    expect(screen.queryByRole('complementary')).toBeNull()
    rerender(<VisitingNotice path="/musica/2020-1" />)
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('em outro curso, oferece trocar o salvo', async () => {
    render(
      <VisitingNotice
        path="/musica/2020-1"
        savedCoursePath="/medicina/2024-1"
      />,
    )
    expect(screen.getByText(/continua sendo Medicina/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button'))
    expect(mocks.saveSlugToCookie).toHaveBeenCalledWith('/musica/2020-1')
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled())
  })

  it('com matrícula, vale o curso dela, que não muda por aqui', () => {
    mocks.enrollment = enrolledIn('musica', '2020-1')
    render(
      <VisitingNotice
        path="/medicina/2024-1"
        savedCoursePath="/medicina/2024-1"
      />,
    )
    expect(screen.getByText(/continua sendo Música/)).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
