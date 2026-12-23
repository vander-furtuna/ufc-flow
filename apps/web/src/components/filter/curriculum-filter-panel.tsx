'use client'

import { useMemo } from 'react'

import type { FilterPanelProps } from '@/components/app-search-bar'
import { OptionGroup } from '@/components/option-group'
import { OptionsPanel } from '@/components/options-panel'
import { Button } from '@/components/ui/button'
import { useCourse } from '@/contexts/course'
import { useFilter } from '@/contexts/filter'
import { NATURE_CONFIG } from '@/data/colors'
import { useOfferedSubjects } from '@/hooks/use-offered-subjects'
import { capitalizeWords } from '@/utils/capitalize-words'
import { getDurations, getSemesters } from '@/utils/subject-groups'

/** Todos os filtros da grade juntos, com o resultado no botão de baixo */
export function CurriculumFilterPanel(props: FilterPanelProps) {
  const { selectedCurriculum, filteredSubjects, unscheduledElectives } =
    useCourse()
  const {
    natureFilter,
    branchFilter,
    semesterFilter,
    durationFilter,
    changeNatureFilter,
    changeBranchFilter,
    changeSemesterFilter,
    changeDurationFilter,
    setNatureFilter,
    setBranchFilter,
    setSemesterFilter,
    setDurationFilter,
    isFiltersActive,
    clearAllFilters,
  } = useFilter()

  const resultCount = useOfferedSubjects(filteredSubjects)?.length ?? 0

  const { natures, semesters, durations } = useMemo(() => {
    const subjects = selectedCurriculum?.subjects ?? []
    const present = new Set<string>(subjects.map(({ nature }) => nature))
    return {
      natures: NATURE_CONFIG.filter(({ value }) => present.has(value)),
      semesters: getSemesters(
        subjects.filter(({ code }) => !unscheduledElectives.has(code)),
      ).map(Number),
      durations: getDurations(subjects),
    }
  }, [selectedCurriculum, unscheduledElectives])

  const mode = (checked: boolean) => (checked ? 'add' : 'remove')

  return (
    <OptionsPanel
      {...props}
      title="Filtros"
      side="top"
      className="w-120"
      footer={
        <>
          <Button
            variant="outline"
            className="h-12 rounded-full bg-transparent px-5"
            disabled={!isFiltersActive}
            onClick={clearAllFilters}
          >
            Limpar
          </Button>
          <Button
            className="h-12 flex-1 rounded-full"
            aria-live="polite"
            onClick={() => props.onOpenChange(false)}
          >
            {resultCount === 0
              ? 'Nenhuma disciplina'
              : `Ver ${resultCount} ${resultCount === 1 ? 'disciplina' : 'disciplinas'}`}
          </Button>
        </>
      }
    >
      <OptionGroup
        title="Tipo"
        options={natures}
        selected={natureFilter}
        onToggle={(value, checked) => changeNatureFilter(value, mode(checked))}
        onClear={() => setNatureFilter([])}
      />
      {!!selectedCurriculum?.branchs.length && (
        <OptionGroup
          title="Vertente"
          options={selectedCurriculum.branchs.map(({ id, name, color }) => ({
            value: id,
            label: capitalizeWords(name),
            color,
          }))}
          selected={branchFilter}
          onToggle={(value, checked) =>
            changeBranchFilter(value, mode(checked))
          }
          onClear={() => setBranchFilter([])}
        />
      )}
      <OptionGroup
        title="Semestre"
        columns={semesters.length > 10 ? 6 : 5}
        options={semesters.map((value) => ({ value, label: `${value}º` }))}
        selected={semesterFilter}
        onToggle={(value, checked) =>
          changeSemesterFilter(value, mode(checked))
        }
        onClear={() => setSemesterFilter([])}
      />
      <OptionGroup
        title="Duração"
        columns={durations.length > 6 ? 4 : 3}
        options={durations.map((value) => ({ value, label: `${value} h` }))}
        selected={durationFilter}
        onToggle={(value, checked) =>
          changeDurationFilter(value, mode(checked))
        }
        onClear={() => setDurationFilter([])}
      />
    </OptionsPanel>
  )
}
