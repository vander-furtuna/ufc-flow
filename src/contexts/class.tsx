'use client'

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { useScheduleManager } from '@/lib/indexeddb'
import type { StorageClass, SubjectGroup } from '@/types/class'
import { mergeCourseClassGroups } from '@/utils/cross-course'
import { useCourse } from './course'

type ClassContextType = {
  currentYear: number | null
  currentSemester: number | null
  currentClassGroup: StorageClass | null
  isClassLoading: boolean
  changeYear: (year: number) => void
  changeSemester: (semester: number) => void
  getSubjectInformationByCode: (code: string) => SubjectGroup | null
  handleRefreshSubjectInformations: () => void
  /** Cursos extras da agenda aberta, de onde também vêm turmas */
  extraCourseIds: string[]
  setExtraCourseIds: (courseIds: string[]) => void
  /** Turmas dos cursos extras já carregadas, por id SIGAA do curso */
  extraClassGroups: Record<string, StorageClass>
  isExtraClassLoading: boolean
  /**
   * Turmas da disciplina no curso aberto e nos cursos extras, sem repetir a
   * mesma turma. Cada turma diz de qual curso veio.
   */
  getMergedSubjectInformationByCode: (code: string) => SubjectGroup | null
}

export const ClassContext = createContext<ClassContextType>(
  {} as ClassContextType,
)

export function ClassProvider({ children }: { children: ReactNode }) {
  const { selectedCourse } = useCourse()
  const { fetchScheduleData, refreshScheduleData } = useScheduleManager()

  const [currentYear, setCurrentYear] = useState<number>(
    process.env.NEXT_PUBLIC_CURRENT_YEAR
      ? parseInt(process.env.NEXT_PUBLIC_CURRENT_YEAR)
      : new Date().getFullYear(),
  )
  const [currentSemester, setCurrentSemester] = useState<number>(
    process.env.NEXT_PUBLIC_CURRENT_SEMESTER
      ? parseInt(process.env.NEXT_PUBLIC_CURRENT_SEMESTER)
      : 2,
  )
  const [isClassLoading, setIsClassLoading] = useState<boolean>(false)

  const [currentClassGroup, setCurrentClassGroup] =
    useState<StorageClass | null>(null)

  const [extraCourseIds, setExtraCourseIdsState] = useState<string[]>([])
  const [extraClassGroups, setExtraClassGroups] = useState<
    Record<string, StorageClass | null>
  >({})

  const setExtraCourseIds = useCallback((courseIds: string[]) => {
    setExtraCourseIdsState((prev) =>
      prev.length === courseIds.length &&
      prev.every((id, index) => id === courseIds[index])
        ? prev
        : courseIds,
    )
  }, [])

  // const handleSaveScheduleData = useCallback(async () => {
  //   const data = await fetchScheduleData(
  //     currentYear ?? 2025,
  //     currentSemester ?? 1,
  //   )

  //   setCurrentClassGroup(data)
  // }, [currentSemester, currentYear, fetchScheduleData])

  const changeYear = useCallback((year: number) => {
    setCurrentYear(year)
  }, [])

  const changeSemester = useCallback((semester: number) => {
    setCurrentSemester(semester)
  }, [])

  const getSubjectInformationByCode = useCallback(
    (code: string) => {
      if (currentClassGroup) {
        const subject = currentClassGroup.classGroup.find(
          (subject) => subject.code === code,
        )

        return subject ?? null
      }
      return null
    },
    [currentClassGroup],
  )

  const handleFetchScheduleData = useCallback(
    async (courseId: string, year: number, semester: number) => {
      try {
        if (!selectedCourse) return
        setIsClassLoading(true)
        const data = await fetchScheduleData(courseId, year, semester)
        setCurrentClassGroup(data)
      } catch (error) {
        console.error('Error fetching schedule data:', error)
        setCurrentClassGroup(null)
      } finally {
        setIsClassLoading(false)
      }
    },
    [fetchScheduleData, selectedCourse],
  )

  const handleRefreshSubjectInformations = useCallback(async () => {
    try {
      if (!selectedCourse) return
      setIsClassLoading(true)
      const data = await refreshScheduleData(
        selectedCourse.id,
        currentYear,
        currentSemester,
      )
      setCurrentClassGroup(data)
    } catch (error) {
      console.error('Error refreshing schedule data:', error)
      setCurrentClassGroup(null)
    } finally {
      setIsClassLoading(false)
    }
  }, [refreshScheduleData, currentYear, currentSemester, selectedCourse])

  useEffect(() => {
    handleFetchScheduleData(
      selectedCourse?.id ?? '',
      currentYear,
      currentSemester,
    )
  }, [currentYear, currentSemester, selectedCourse, handleFetchScheduleData])

  // Turmas dos cursos extras, no mesmo semestre e com o mesmo cache por
  // curso do curso aberto. A chave inclui o semestre, para nunca misturar
  // turmas de semestres diferentes; null marca uma busca que falhou.
  const extraKey = useCallback(
    (courseId: string) => `${courseId}|${currentYear}.${currentSemester}`,
    [currentYear, currentSemester],
  )

  const activeExtraCourseIds = useMemo(
    () => extraCourseIds.filter((id) => id && id !== selectedCourse?.id),
    [extraCourseIds, selectedCourse],
  )

  useEffect(() => {
    const missing = activeExtraCourseIds.filter(
      (id) => !(extraKey(id) in extraClassGroups),
    )
    if (missing.length === 0) return

    let cancelled = false
    Promise.all(
      missing.map(async (courseId) => {
        try {
          const data = await fetchScheduleData(
            courseId,
            currentYear,
            currentSemester,
          )
          return [extraKey(courseId), data] as const
        } catch (error) {
          console.error(`Error fetching classes of course ${courseId}:`, error)
          return [extraKey(courseId), null] as const
        }
      }),
    ).then((entries) => {
      if (cancelled) return
      setExtraClassGroups((prev) => ({
        ...prev,
        ...Object.fromEntries(entries),
      }))
    })

    return () => {
      cancelled = true
    }
  }, [
    activeExtraCourseIds,
    extraClassGroups,
    extraKey,
    currentYear,
    currentSemester,
    fetchScheduleData,
  ])

  const isExtraClassLoading = activeExtraCourseIds.some(
    (id) => !(extraKey(id) in extraClassGroups),
  )

  const loadedExtraClassGroups = useMemo(() => {
    const loaded: Record<string, StorageClass> = {}
    for (const courseId of activeExtraCourseIds) {
      const data = extraClassGroups[extraKey(courseId)]
      if (data) loaded[courseId] = data
    }
    return loaded
  }, [activeExtraCourseIds, extraClassGroups, extraKey])

  const mergedClassGroups = useMemo(() => {
    const sources = []
    if (selectedCourse && currentClassGroup) {
      sources.push({ courseId: selectedCourse.id, data: currentClassGroup })
    }
    for (const [courseId, data] of Object.entries(loadedExtraClassGroups)) {
      sources.push({ courseId, data })
    }
    return mergeCourseClassGroups(sources)
  }, [selectedCourse, currentClassGroup, loadedExtraClassGroups])

  const getMergedSubjectInformationByCode = useCallback(
    (code: string) =>
      mergedClassGroups.find((group) => group.code === code) ?? null,
    [mergedClassGroups],
  )

  const value = useMemo(
    () => ({
      currentYear,
      currentSemester,
      currentClassGroup,
      isClassLoading,
      changeYear,
      changeSemester,
      getSubjectInformationByCode,
      handleRefreshSubjectInformations,
      extraCourseIds,
      setExtraCourseIds,
      extraClassGroups: loadedExtraClassGroups,
      isExtraClassLoading,
      getMergedSubjectInformationByCode,
    }),
    [
      extraCourseIds,
      setExtraCourseIds,
      loadedExtraClassGroups,
      isExtraClassLoading,
      getMergedSubjectInformationByCode,
      currentYear,
      currentSemester,
      currentClassGroup,
      isClassLoading,
      changeYear,
      changeSemester,
      getSubjectInformationByCode,
      handleRefreshSubjectInformations,
    ],
  )

  return <ClassContext.Provider value={value}>{children}</ClassContext.Provider>
}

export function useClass() {
  const context = useContext(ClassContext)
  if (!context) {
    throw new Error('useClass must be used within a ClassProvider')
  }
  return context
}
