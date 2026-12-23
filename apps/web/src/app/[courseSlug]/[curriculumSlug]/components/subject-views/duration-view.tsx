import { useCourse } from '@/contexts/course'
import { getDurations } from '@/utils/subject-groups'
import { useMemo } from 'react'
import { SubjectViewBase } from './subject-view-base'

export function DurationView() {
  const { filteredSubjects } = useCourse()

  const durations = useMemo(
    () => getDurations(filteredSubjects),
    [filteredSubjects],
  )

  return durations.map((duration) => {
    if (filteredSubjects.some((course) => course.duration === duration)) {
      return (
        <SubjectViewBase
          key={duration}
          title={`${duration} HORAS`}
          subjects={filteredSubjects.filter(
            (subject) => subject.duration === duration,
          )}
        />
      )
    }
    return null
  })
}
