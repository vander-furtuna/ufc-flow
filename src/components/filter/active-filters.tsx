'use client'

import { BroomIcon, XIcon } from '@phosphor-icons/react'

import { useCourse } from '@/contexts/course'
import { useFilter } from '@/contexts/filter'
import { NATURE_CONFIG } from '@/data/colors'
import { useHorizontalScrollWithOverlay } from '@/hooks/use-horizontal-scroll-with-overlay'
import { capitalizeWords } from '@/utils/capitalize-words'
import { getSelectedGradient } from '@/utils/get-gradient-color'

const byNumber = (a: number, b: number) => a - b

/** Os filtros marcados, à vista com o painel fechado; tocar em um tira ele */
export function ActiveFilters() {
  const { selectedCurriculum } = useCourse()
  const {
    natureFilter,
    branchFilter,
    semesterFilter,
    durationFilter,
    changeNatureFilter,
    changeBranchFilter,
    changeSemesterFilter,
    changeDurationFilter,
    clearAllFilters,
  } = useFilter()
  const { scrollRef, showLeftShadow, showRightShadow } =
    useHorizontalScrollWithOverlay<HTMLDivElement>()

  const chips = [
    ...natureFilter.map((value) => {
      const nature = NATURE_CONFIG.find((item) => item.value === value)
      return {
        key: value,
        label: nature?.label ?? capitalizeWords(value),
        color: nature?.color,
        remove: () => changeNatureFilter(value, 'remove'),
      }
    }),
    ...branchFilter.map((id) => {
      const branch = selectedCurriculum?.branchs.find((item) => item.id === id)
      return {
        key: id,
        // O filtro é guardado por curso, e as vertentes mudam entre as grades
        label: branch
          ? capitalizeWords(branch.name)
          : 'Vertente de outra grade',
        color: branch?.color,
        remove: () => changeBranchFilter(id, 'remove'),
      }
    }),
    ...[...semesterFilter].sort(byNumber).map((semester) => ({
      key: `semester-${semester}`,
      label: `${semester}º semestre`,
      color: undefined,
      remove: () => changeSemesterFilter(semester, 'remove'),
    })),
    ...[...durationFilter].sort(byNumber).map((duration) => ({
      key: `duration-${duration}`,
      label: `${duration} h`,
      color: undefined,
      remove: () => changeDurationFilter(duration, 'remove'),
    })),
  ]

  return (
    <>
      <div
        ref={scrollRef}
        className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto rounded-full"
        style={{
          maskImage: `linear-gradient(to right, transparent, black ${showLeftShadow ? '10%' : '0%'}, black ${showRightShadow ? '90%' : '100%'}, transparent)`,
        }}
      >
        {chips.map(({ key, label, color, remove }) => (
          <button
            key={key}
            type="button"
            onClick={remove}
            aria-label={`Tirar o filtro ${label}`}
            className="focus-visible:ring-ring flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#020618] transition-transform outline-none focus-visible:ring-2 focus-visible:ring-inset active:scale-95 sm:h-9"
            style={{ background: getSelectedGradient(color) }}
          >
            {label}
            <XIcon weight="bold" className="size-3" />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={clearAllFilters}
        className="center size-10 shrink-0 rounded-full transition-transform active:scale-90 sm:size-9"
        aria-label="Limpar todos os filtros"
      >
        <BroomIcon weight="bold" className="text-foreground/90 size-5" />
      </button>
    </>
  )
}
