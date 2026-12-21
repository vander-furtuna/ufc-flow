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

import type { CurrentTerm } from '@/lib/classes/classes-api'
import { useSession } from '@/lib/auth/use-session'
import { useScheduleManager } from '@/lib/indexeddb'
import { mergeCourseClassGroups } from '@/lib/planning/extra-courses'
import type { StorageClass, SubjectGroup } from '@/types/class'
import { useCourse } from './course'

type ClassContextType = {
  // Semestre vigente (API ou ambiente), base dos semestres selecionáveis
  officialTerm: CurrentTerm
  currentYear: number | null
  currentSemester: number | null
  currentClassGroup: StorageClass | null
  isClassLoading: boolean
  changeYear: (year: number) => void
  changeSemester: (semester: number) => void
  getSubjectInformationByCode: (code: string) => SubjectGroup | null
  handleRefreshSubjectInformations: () => void
  // Cursos extras da agenda aberta (ids SIGAA), de onde também vêm turmas
  setExtraCourseIds: (courseIds: string[]) => void
  // Turmas dos cursos extras já carregadas, por id do curso. Curso cuja busca
  // falhou não aparece aqui.
  extraClassGroups: Record<string, StorageClass>
  isExtraClassLoading: boolean
  // Turmas da disciplina no curso aberto e nos extras, sem repetir turma
  getMergedSubjectInformationByCode: (code: string) => SubjectGroup | null
}

const NO_COURSES: string[] = []

export const ClassContext = createContext<ClassContextType>(
  {} as ClassContextType,
)

export function ClassProvider({
  children,
  initialTerm,
}: {
  children: ReactNode
  // Semestre vigente lido no servidor (API ou variáveis de ambiente)
  initialTerm: CurrentTerm
}) {
  const { courses, selectedCourse } = useCourse()
  const { fetchScheduleData, refreshScheduleData } = useScheduleManager()
  // Logado, a agenda referencia as turmas pelos ids da API
  const requireApiSource = Boolean(useSession().data)

  const [currentYear, setCurrentYear] = useState<number>(initialTerm.year)
  const [currentSemester, setCurrentSemester] = useState<number>(
    initialTerm.semester,
  )
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)

  const [currentClassGroup, setCurrentClassGroup] =
    useState<StorageClass | null>(null)

  const [extraCourseIds, setExtraCourseIdsState] =
    useState<string[]>(NO_COURSES)
  // Por curso, semestre e modo (conta ou local), para nunca misturar turmas
  // de semestres diferentes; null marca uma busca que falhou
  const [extraResults, setExtraResults] = useState<
    Record<string, StorageClass | null>
  >({})
  const extraKey = useCallback(
    (courseId: string) =>
      `${courseId}|${currentYear}.${currentSemester}|${requireApiSource}`,
    [currentYear, currentSemester, requireApiSource],
  )
  const extraCourses = useMemo(
    () =>
      extraCourseIds.flatMap((id) => {
        const course = courses.find((item) => item.id === id)
        return course && id !== selectedCourse?.id ? [course] : []
      }),
    [courses, extraCourseIds, selectedCourse],
  )

  const setExtraCourseIds = useCallback((courseIds: string[]) => {
    // A mesma lista não troca o estado, para não refazer as buscas
    setExtraCourseIdsState((prev) =>
      prev.join() === courseIds.join() ? prev : courseIds,
    )
  }, [])

  // Carregando enquanto as turmas do curso e semestre atuais não chegaram
  const classGroupKey = selectedCourse
    ? `${selectedCourse.id}-${currentYear}-${currentSemester}`
    : null
  const isClassLoading =
    isRefreshing || (classGroupKey !== null && loadedKey !== classGroupKey)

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

  const handleRefreshSubjectInformations = useCallback(async () => {
    try {
      if (!selectedCourse) return
      setIsRefreshing(true)
      const refresh = (course: { id: string; slug: string }) =>
        refreshScheduleData(
          course.id,
          currentYear,
          currentSemester,
          course.slug,
        )
      // Um curso extra que falhar não derruba a lista do curso aberto
      const [data, ...extras] = await Promise.all([
        refresh(selectedCourse),
        ...extraCourses.map((course) =>
          refresh(course).catch((error: unknown) => {
            console.error(`Error refreshing course ${course.slug}:`, error)
            return null
          }),
        ),
      ])
      setCurrentClassGroup(data)
      setExtraResults((prev) => ({
        ...prev,
        ...Object.fromEntries(
          extraCourses.map((course, index) => {
            const key = extraKey(course.id)
            return [key, extras[index] ?? prev[key] ?? null]
          }),
        ),
      }))
    } catch (error) {
      console.error('Error refreshing schedule data:', error)
      setCurrentClassGroup(null)
    } finally {
      setIsRefreshing(false)
    }
  }, [
    refreshScheduleData,
    currentYear,
    currentSemester,
    selectedCourse,
    extraCourses,
    extraKey,
  ])

  useEffect(() => {
    if (!selectedCourse || !classGroupKey) return

    // Descarta a resposta se o curso ou o semestre mudarem antes dela chegar
    let cancelled = false
    void fetchScheduleData(
      selectedCourse.id,
      currentYear,
      currentSemester,
      false,
      selectedCourse.slug,
      requireApiSource,
    )
      .catch((error: unknown) => {
        console.error('Error fetching schedule data:', error)
        return null
      })
      .then((data) => {
        if (cancelled) return
        setCurrentClassGroup(data)
        setLoadedKey(classGroupKey)
      })

    return () => {
      cancelled = true
    }
  }, [
    classGroupKey,
    currentYear,
    currentSemester,
    selectedCourse,
    fetchScheduleData,
    requireApiSource,
  ])

  useEffect(() => {
    const missing = extraCourses.filter(
      (course) => !(extraKey(course.id) in extraResults),
    )
    if (missing.length === 0) return

    let cancelled = false
    void Promise.all(
      missing.map((course) =>
        fetchScheduleData(
          course.id,
          currentYear,
          currentSemester,
          false,
          course.slug,
          requireApiSource,
        )
          .catch((error: unknown) => {
            console.error(`Error fetching course ${course.slug}:`, error)
            return null
          })
          .then((data) => [extraKey(course.id), data] as const),
      ),
    ).then((entries) => {
      if (cancelled) return
      setExtraResults((prev) => ({ ...prev, ...Object.fromEntries(entries) }))
    })

    return () => {
      cancelled = true
    }
  }, [
    extraCourses,
    extraKey,
    extraResults,
    currentYear,
    currentSemester,
    fetchScheduleData,
    requireApiSource,
  ])

  const isExtraClassLoading = extraCourses.some(
    (course) => !(extraKey(course.id) in extraResults),
  )

  const extraClassGroups = useMemo(
    () =>
      Object.fromEntries(
        extraCourses.flatMap((course) => {
          const data = extraResults[extraKey(course.id)]
          return data ? [[course.id, data] as const] : []
        }),
      ),
    [extraCourses, extraKey, extraResults],
  )

  const mergedClassGroups = useMemo(
    () =>
      mergeCourseClassGroups([
        ...(selectedCourse && currentClassGroup
          ? [{ courseId: selectedCourse.id, data: currentClassGroup }]
          : []),
        ...extraCourses.flatMap(({ id }) => {
          const data = extraClassGroups[id]
          return data ? [{ courseId: id, data }] : []
        }),
      ]),
    [selectedCourse, currentClassGroup, extraCourses, extraClassGroups],
  )

  const getMergedSubjectInformationByCode = useCallback(
    (code: string) =>
      mergedClassGroups.find((group) => group.code === code) ?? null,
    [mergedClassGroups],
  )

  const value = useMemo(
    () => ({
      officialTerm: initialTerm,
      currentYear,
      currentSemester,
      currentClassGroup,
      isClassLoading,
      changeYear,
      changeSemester,
      getSubjectInformationByCode,
      handleRefreshSubjectInformations,
      setExtraCourseIds,
      extraClassGroups,
      isExtraClassLoading,
      getMergedSubjectInformationByCode,
    }),
    [
      initialTerm,
      currentYear,
      currentSemester,
      currentClassGroup,
      isClassLoading,
      changeYear,
      changeSemester,
      getSubjectInformationByCode,
      handleRefreshSubjectInformations,
      setExtraCourseIds,
      extraClassGroups,
      isExtraClassLoading,
      getMergedSubjectInformationByCode,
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
