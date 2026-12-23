import { useCourse } from '@/contexts/course'
import { getRequiredElectiveHours, getSemesters } from '@/utils/subject-groups'
import { useMemo } from 'react'
import { SubjectViewBase } from './subject-view-base'

export function SemesterView() {
  const { filteredSubjects, selectedCurriculum, unscheduledElectives } =
    useCourse()

  const scheduledSubjects = useMemo(
    () => filteredSubjects.filter((s) => !unscheduledElectives.has(s.code)),
    [filteredSubjects, unscheduledElectives],
  )

  const electives = useMemo(
    () => filteredSubjects.filter((s) => unscheduledElectives.has(s.code)),
    [filteredSubjects, unscheduledElectives],
  )

  const requiredHours = getRequiredElectiveHours(selectedCurriculum)

  return (
    <>
      {getSemesters(scheduledSubjects).map((period) => (
        <SubjectViewBase
          key={period}
          title={`${period}º PERÍODO`}
          subjects={scheduledSubjects.filter(
            (subject) => subject.semester === period,
          )}
        />
      ))}

      <SubjectViewBase
        title="OPTATIVAS"
        description={
          requiredHours &&
          `O curso exige pelo menos ${requiredHours} h de optativas.`
        }
        subjects={electives}
      />
    </>
  )
}
