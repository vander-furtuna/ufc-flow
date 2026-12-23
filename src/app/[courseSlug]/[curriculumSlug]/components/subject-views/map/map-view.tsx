'use client'

import { useCallback, useMemo, useState } from 'react'

import { useCourse } from '@/contexts/course'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useOfferedSubjects } from '@/hooks/use-offered-subjects'
import type { CurriculumStructure, Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'
import {
  buildCurriculumMap,
  getMapSubjects,
  getSubjectLinks,
  type CurriculumMap,
} from '@/utils/curriculum-map'
import { getRequiredElectiveHours } from '@/utils/subject-groups'

import type { SubjectCardProps } from '../../subject-card'
import { SubjectViewBase } from '../subject-view-base'
import { MapBoard } from './map-board'
import { MapTracks } from './map-tracks'

// Menos que isso por coluna corta nomes como "Otorrinolaringologia"
const MIN_COLUMN_WIDTH = 108
const COLUMN_GAP = 8
const PAGE_PADDING = 48

export type MapState = {
  map: CurriculumMap
  /** Tira de cada semestre o que os filtros escondem */
  getVisible: (subjects: Subject[]) => Subject[]
  focused: Subject | null
  /** O que a disciplina em foco exige e o que ela libera */
  requires: Subject[]
  unlocks: Subject[]
  focus: (subject: Subject | null) => void
  openDetails: () => void
  getCardProps: (subject: Subject) => Partial<SubjectCardProps>
}

export function MapView({ curriculum }: { curriculum: CurriculumStructure }) {
  const { filteredSubjects, selectedSubject, setSelectedSubject } = useCourse()
  const offeredSubjects = useOfferedSubjects(filteredSubjects)
  const [focusedSubject, setFocusedSubject] = useState<Subject | null>(null)

  const map = useMemo(() => buildCurriculumMap(curriculum), [curriculum])
  const mapSubjects = useMemo(() => getMapSubjects(map), [map])

  const activeByCode = useMemo(
    () => new Map(offeredSubjects?.map((s) => [s.code, s.isActive])),
    [offeredSubjects],
  )

  // Com os detalhes abertos, vale a disciplina que está neles. As outras
  // visões guardam uma cópia dela, então procura a do mapa pelo código
  const current = selectedSubject ?? focusedSubject
  const focused = mapSubjects.find((s) => s.code === current?.code) ?? current

  const { requires, unlocks } = useMemo(
    () =>
      focused
        ? getSubjectLinks(focused, mapSubjects)
        : { requires: [], unlocks: [] },
    [focused, mapSubjects],
  )

  const focus = useCallback(
    (subject: Subject | null) => {
      setFocusedSubject(subject)
      // Os detalhes abertos acompanham a nova disciplina, ou fecham
      if (selectedSubject) setSelectedSubject(subject)
    },
    [selectedSubject, setSelectedSubject],
  )

  const openDetails = useCallback(() => {
    if (!focused) return
    setFocusedSubject(focused)
    setSelectedSubject(focused)
  }, [focused, setSelectedSubject])

  const getVisible = (subjects: Subject[]) =>
    subjects.filter(({ code }) => activeByCode.has(code))

  const getCardProps = (subject: Subject): Partial<SubjectCardProps> => {
    const isIn = (list: Subject[]) => list.some((s) => s.code === subject.code)
    const isFocused = focused?.code === subject.code
    const isRequired = isIn(requires)
    const isUnlocked = isIn(unlocks)
    const isLinked = isFocused || isRequired || isUnlocked

    return {
      isActive: isLinked || activeByCode.get(subject.code),
      isDimmed: focused !== null && !isLinked,
      isSelected: isFocused,
      'aria-pressed': isFocused,
      title: `${subject.code} · ${capitalizeWords(subject.name)} · ${subject.duration} h`,
      onSelect: () => focus(isFocused ? null : subject),
      className: isRequired
        ? 'outline-2 outline-foreground'
        : isUnlocked
          ? 'outline-2 outline-dashed outline-muted-foreground'
          : undefined,
    }
  }

  const state: MapState = {
    map,
    getVisible,
    focused,
    requires,
    unlocks,
    focus,
    openDetails,
    getCardProps,
  }

  const columnCount = map.columns.length
  const boardWidth =
    columnCount * MIN_COLUMN_WIDTH +
    (columnCount - 1) * COLUMN_GAP +
    PAGE_PADDING
  const fitsBoard = useMediaQuery(`(min-width: ${boardWidth}px)`)
  const requiredElectiveHours = getRequiredElectiveHours(curriculum)

  if (!fitsBoard) return <MapTracks {...state} />

  return (
    <>
      <MapBoard {...state} />
      {map.loose.map(({ key, title, subjects }) => (
        <SubjectViewBase
          key={key}
          title={title}
          description={
            key === 'electives' &&
            requiredElectiveHours &&
            `O curso exige pelo menos ${requiredElectiveHours} h de optativas.`
          }
          subjects={getVisible(subjects)}
          getCardProps={getCardProps}
        />
      ))}
    </>
  )
}
