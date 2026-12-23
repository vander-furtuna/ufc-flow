import { CalendarBlankIcon } from '@phosphor-icons/react'
import { useCallback, useMemo } from 'react'

import { FilterCheckbox } from '@/components/filter-checkbox'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useCourse } from '@/contexts/course'
import { useFilter } from '@/contexts/filter'
import { getSemesters } from '@/utils/subject-groups'

import { ClearButton } from './clear-button'
import { PopupTrigger } from './popup-trigger'

export function SemesterPopup() {
  const { selectedCurriculum, unscheduledElectives } = useCourse()
  const semesters = useMemo(
    () =>
      getSemesters(
        selectedCurriculum?.subjects.filter(
          (subject) => !unscheduledElectives.has(subject.code),
        ),
      ),
    [selectedCurriculum, unscheduledElectives],
  )

  const { semesterFilter, changeSemesterFilter, setSemesterFilter } =
    useFilter()

  const handleCheckedSemester = useCallback(
    (semester: string, checked: boolean) => {
      if (checked) {
        changeSemesterFilter(semester, 'add')
      } else {
        changeSemesterFilter(semester, 'remove')
      }
    },
    [changeSemesterFilter],
  )

  const isSemesterFilterActive = useMemo(
    () => semesterFilter.length > 0,
    [semesterFilter],
  )

  return (
    <Popover>
      <PopoverTrigger asChild>
        <PopupTrigger
          icon={<CalendarBlankIcon weight="bold" className="size-4" />}
          label="Semestre"
          isActive={isSemesterFilterActive}
        />
      </PopoverTrigger>
      <PopoverContent className="border-border flex w-40 flex-col gap-4 bg-slate-100/50 backdrop-blur-md dark:bg-slate-800/50">
        <strong className="text-center text-slate-700 dark:text-slate-100">
          Semestres
        </strong>
        <div className="flex flex-wrap justify-center gap-4">
          {semesters.map((semester) => (
            <fieldset
              key={semester}
              className="flex w-12 items-center justify-start gap-1.5 rounded-md"
            >
              <FilterCheckbox
                label={`${semester}º`}
                value={semester}
                checked={semesterFilter.includes(Number(semester))}
                onCheckedChange={handleCheckedSemester}
              />
            </fieldset>
          ))}
        </div>
        <div>
          <ClearButton onClick={() => setSemesterFilter([])} />
        </div>
      </PopoverContent>
    </Popover>
  )
}
