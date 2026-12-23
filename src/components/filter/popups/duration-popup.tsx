import { ClockIcon } from '@phosphor-icons/react'
import { useCallback, useMemo } from 'react'

import { FilterCheckbox } from '@/components/filter-checkbox'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useCourse } from '@/contexts/course'
import { useFilter } from '@/contexts/filter'
import { getDurations } from '@/utils/subject-groups'

import { ClearButton } from './clear-button'
import { PopupTrigger } from './popup-trigger'

export function DurationPopup() {
  const { durationFilter, changeDurationFilter, setDurationFilter } =
    useFilter()

  const { selectedCurriculum } = useCourse()
  const durationOptions = useMemo(
    () => getDurations(selectedCurriculum?.subjects),
    [selectedCurriculum],
  )

  const handleCheckDuration = useCallback(
    (duration: string, checked: boolean) => {
      if (checked) {
        changeDurationFilter(duration, 'add')
      } else {
        changeDurationFilter(duration, 'remove')
      }
    },
    [changeDurationFilter],
  )

  const isDurationFilterActive = useMemo(
    () => durationFilter.length > 0,
    [durationFilter],
  )

  return (
    <Popover>
      <PopoverTrigger asChild className="group">
        <PopupTrigger
          icon={<ClockIcon weight="bold" className="size-4" />}
          label="Duração"
          isActive={isDurationFilterActive}
        />
      </PopoverTrigger>
      <PopoverContent className="border-border flex w-44 flex-col gap-4 bg-slate-100/50 backdrop-blur-md dark:bg-slate-800/50">
        <strong className="text-center text-slate-600 dark:text-slate-100">
          Duração
        </strong>
        <form className="mx-auto grid grid-cols-2 gap-x-6 gap-y-4">
          {durationOptions.map((duration) => (
            <fieldset
              key={duration}
              className="flex items-center justify-start gap-2 rounded-md"
            >
              <FilterCheckbox
                onCheckedChange={handleCheckDuration}
                value={duration.toString()}
                checked={durationFilter.includes(Number(duration))}
                label={`${duration}h`}
              />
            </fieldset>
          ))}
        </form>
        <div>
          <ClearButton onClick={() => setDurationFilter([])} />
        </div>
      </PopoverContent>
    </Popover>
  )
}
