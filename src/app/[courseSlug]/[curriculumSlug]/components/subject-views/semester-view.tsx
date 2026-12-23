import { useCourse } from '@/contexts/course'
import { getSemesters } from '@/utils/subject-groups'
import { useMemo } from 'react'
import { SubjectViewBase } from './subject-view-base'

export function SemesterView() {
  const { filteredSubjects } = useCourse()

  const semestersValues = useMemo(
    () => getSemesters(filteredSubjects),
    [filteredSubjects],
  )

  return semestersValues.map((period) => {
    if (filteredSubjects.some((course) => course.semester === period)) {
      return (
        <SubjectViewBase
          key={period}
          title={`${period}º PERÍODO`}
          subjects={filteredSubjects.filter(
            (subject) => subject.semester === period,
          )}
        />
      )
    }
    return null
  })
}
