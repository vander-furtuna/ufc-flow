'use client'

import { useClass } from '@/contexts/class'
import { selectableTerms } from '@/utils/academic-term'
import { useMemo } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function SemesterSelector() {
  const {
    currentYear,
    currentSemester,
    changeYear,
    changeSemester,
    isClassLoading,
  } = useClass()

  // Até o semestre seguinte ao corrente (que já tem as disciplinas)
  const semesterOptions = useMemo(
    () =>
      selectableTerms().map(({ year, semester }) => ({
        value: `${year}-${semester}`,
        label: `${year}.${semester}`,
      })),
    [],
  )

  const handleSemesterChange = (value: string) => {
    const [yearStr, semesterStr] = value.split('-')
    const year = parseInt(yearStr)
    const semester = parseInt(semesterStr)
    changeYear(year)
    changeSemester(semester)
  }

  return (
    <Select
      value={`${currentYear ?? 2026}-${currentSemester ?? 2}`}
      onValueChange={handleSemesterChange}
      disabled={isClassLoading}
    >
      <SelectTrigger
        aria-label="Semestre letivo"
        className="bg-accent/70 border-border/70 hover:bg-accent text-foreground h-7 w-fit gap-1 rounded-full px-2.5 py-0 text-xs font-medium shadow-none transition-colors"
      >
        <SelectValue placeholder="Semestre" />
      </SelectTrigger>
      <SelectContent className="z-900">
        {semesterOptions.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
