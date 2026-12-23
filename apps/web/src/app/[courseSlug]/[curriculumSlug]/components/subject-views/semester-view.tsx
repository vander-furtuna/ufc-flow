import { useCourse } from '@/contexts/course'
import { getSemesterSections } from '@/utils/subject-groups'
import { useMemo } from 'react'
import { SubjectViewBase } from './subject-view-base'

export function SemesterView() {
  const { filteredSubjects, selectedCurriculum } = useCourse()

  const sections = useMemo(
    () => getSemesterSections(filteredSubjects, selectedCurriculum),
    [filteredSubjects, selectedCurriculum],
  )

  return sections.map(({ key, title, description, subjects }) => (
    <SubjectViewBase
      key={key}
      title={title}
      description={description}
      subjects={subjects}
    />
  ))
}
