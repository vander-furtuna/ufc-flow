import {
  backupSchedulesOnce,
  getAllSchedules,
  saveCompletedSubjects,
  saveSchedule,
  deleteSchedule as dbDeleteSchedule,
  getCompletedSubjects,
} from '@/lib/indexeddb'
import type {
  ClassSection,
  ScheduledClass,
  ScheduledClassColor,
} from '@/types/class'
import type { Schedule } from '@/types/schedule'
import { checkTimeConflict } from '@/utils/check-time-conflict'
import { getRenamedCurriculumSlug } from '@/utils/renamed-curriculums'
import { resolveLegacyScheduleCourse } from '@/utils/resolve-schedule-course'
import {
  classifySubject,
  gradeSlotOf,
  migrateSchedule,
  needsMigration,
  SCHEDULE_SCHEMA_VERSION,
} from '@/utils/cross-course'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { toast } from 'sonner'
import { useCourse } from './course'
import { useClass } from './class'

import { v4 as uuidv4 } from 'uuid'

const DEFAULT_YEAR = process.env.NEXT_PUBLIC_CURRENT_YEAR
  ? parseInt(process.env.NEXT_PUBLIC_CURRENT_YEAR)
  : new Date().getFullYear()

const DEFAULT_SEMESTER = process.env.NEXT_PUBLIC_CURRENT_SEMESTER
  ? parseInt(process.env.NEXT_PUBLIC_CURRENT_SEMESTER)
  : 2

const DISCIPLINE_COLORS: ScheduledClassColor[] = [
  'red',
  'orange',
  'lime',
  'emerald',
  'teal',
  'cyan',
  'blue',
  'violet',
  'fuschia',
  'pink',
  'rose',
]

type ScheduleContextData = {
  currentSchedule: Schedule | null
  completedSubjects: string[]
  schedules: Schedule[]
  isScheduleLoading: boolean
  scheduleClasses: ScheduledClass[]
  selectSchedule: (schedule: Schedule) => void
  toggleCompletedSubject: (subjectCode: string) => void
  toggleSubjectsCompleted: (subjectCodes: string[]) => void
  addClassToSchedule: (section: ClassSection) => void
  removeClassFromSchedule: (section: ScheduledClass) => void
  createSchedule: (name?: string) => Promise<void>
  deleteSchedule: (id: string) => Promise<void>
  /** Troca os cursos extras de onde a agenda aberta puxa turmas */
  setScheduleExtraCourses: (courseIds: string[]) => Promise<void>
}

export const ScheduleContext = createContext<ScheduleContextData>(
  {} as ScheduleContextData,
)

export function ScheduleProvider({ children }: { children: React.ReactNode }) {
  const { courses, selectedCourse, selectedCurriculum } = useCourse()
  const { currentYear, currentSemester, setExtraCourseIds } = useClass()

  const [allSchedules, setAllSchedules] = useState<Schedule[]>([])
  const [currentSchedule, setCurrentSchedule] = useState<Schedule | null>(null)
  const [completedSubjects, setCompletedSubjects] = useState<string[]>([])
  const [isScheduleLoading, setIsScheduleLoading] = useState<boolean>(true)

  const activeYear = currentYear ?? DEFAULT_YEAR
  const activeSemester = currentSemester ?? DEFAULT_SEMESTER

  const schedules = useMemo(() => {
    return allSchedules.filter(
      (s) => s.year === activeYear && s.semester === activeSemester,
    )
  }, [allSchedules, activeYear, activeSemester])

  const toggleCompletedSubject = async (subjectCode: string) => {
    const isNowCompleted = !completedSubjects.includes(subjectCode)

    if (isNowCompleted) {
      // Check if this subject is currently in the plan
      const conflictingClass = scheduleClasses.find(
        (p) => p.code === subjectCode,
      )
      if (conflictingClass) {
        const newClasses = scheduleClasses.filter(
          (c) => c.id !== conflictingClass.id,
        )
        await updateCurrentSchedule(newClasses)
        toast.info('Disciplina removida da agenda', {
          description: `"${conflictingClass.name}" foi marcada como concluída.`,
        })
      }
    }

    const newSubjects = isNowCompleted
      ? [...completedSubjects, subjectCode]
      : completedSubjects.filter((c) => c !== subjectCode)

    setCompletedSubjects(newSubjects)
    await saveCompletedSubjects(newSubjects)
  }

  const toggleSubjectsCompleted = async (subjectCodes: string[]) => {
    if (subjectCodes.length === 0) return

    const areAllCompleted = subjectCodes.every((code) =>
      completedSubjects.includes(code),
    )

    let newSubjects: string[]
    if (areAllCompleted) {
      newSubjects = completedSubjects.filter(
        (code) => !subjectCodes.includes(code),
      )
    } else {
      const toAdd = subjectCodes.filter(
        (code) => !completedSubjects.includes(code),
      )
      newSubjects = [...completedSubjects, ...toAdd]

      const conflictingClasses = scheduleClasses.filter((p) =>
        toAdd.includes(p.code),
      )

      if (conflictingClasses.length > 0) {
        const conflictingIds = new Set(conflictingClasses.map((c) => c.id))
        const newClasses = scheduleClasses.filter(
          (c) => !conflictingIds.has(c.id),
        )
        await updateCurrentSchedule(newClasses)
        toast.info('Disciplinas removidas da agenda', {
          description: `${conflictingClasses.length} disciplina(s) marcada(s) como concluída(s) foram removida(s) da agenda.`,
        })
      }
    }

    setCompletedSubjects(newSubjects)
    await saveCompletedSubjects(newSubjects)
  }

  const createSchedule = async (name?: string) => {
    if (!selectedCourse || !selectedCurriculum) {
      toast.error('Selecione um curso antes de criar uma agenda.')
      return
    }

    const scheduleName = name || `Agenda ${schedules.length + 1}`
    const newSchedule: Schedule = {
      id: uuidv4(),
      name: scheduleName,
      courseId: selectedCourse.id,
      courseSlug: selectedCourse.slug,
      curriculumSlug: selectedCurriculum.slug,
      year: activeYear,
      semester: activeSemester,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      classes: [],
      schemaVersion: SCHEDULE_SCHEMA_VERSION,
      extraCourseIds: [],
    }

    await saveSchedule(newSchedule)
    setAllSchedules((prev) => [...prev, newSchedule])
    setCurrentSchedule(newSchedule)
  }

  const selectSchedule = (schedule: Schedule) => {
    setCurrentSchedule(schedule)
  }

  const updateCurrentSchedule = async (newClassses: ScheduledClass[]) => {
    if (!currentSchedule) return
    const updatedSchedule = {
      ...currentSchedule,
      classes: newClassses,
      updatedAt: Date.now(),
    }
    setAllSchedules((prev) =>
      prev.map((s) => (s.id === updatedSchedule.id ? updatedSchedule : s)),
    )
    setCurrentSchedule(updatedSchedule)
    await saveSchedule(updatedSchedule)
  }

  const scheduleClasses = currentSchedule?.classes || []

  const setScheduleExtraCourses = async (courseIds: string[]) => {
    if (!currentSchedule) return
    const unique = [...new Set(courseIds)].filter(
      (id) => id && id !== selectedCourse?.id,
    )
    const updatedSchedule = {
      ...currentSchedule,
      extraCourseIds: unique,
      updatedAt: Date.now(),
    }
    setAllSchedules((prev) =>
      prev.map((s) => (s.id === updatedSchedule.id ? updatedSchedule : s)),
    )
    setCurrentSchedule(updatedSchedule)
    await saveSchedule(updatedSchedule)
  }

  // A agenda aberta diz de quais cursos extras vêm turmas
  const currentExtraCourseIds = currentSchedule?.extraCourseIds
  useEffect(() => {
    setExtraCourseIds(currentExtraCourseIds ?? [])
  }, [currentExtraCourseIds, setExtraCourseIds])

  const addClassToSchedule = (section: ClassSection) => {
    // Uma turma por disciplina da grade: um equivalente toma o lugar da
    // disciplina que ele cumpre, e vice-versa
    const countsAs = selectedCurriculum
      ? classifySubject(section.code, selectedCurriculum)
      : undefined
    const slot = gradeSlotOf({ code: section.code, countsAs })
    const existingClassForSubject = scheduleClasses.find(
      (c) => gradeSlotOf(c) === slot,
    )
    const otherClasses = scheduleClasses.filter((c) => gradeSlotOf(c) !== slot)

    const conflicts = checkTimeConflict(section, otherClasses)
    if (conflicts.length > 0) {
      toast.error(
        `Conflito de horário com ${conflicts.map((c) => c.name).join(', ')}`,
      )
      return
    }

    const usedColors = otherClasses
      .map((c) => c.color)
      .filter(Boolean) as ScheduledClassColor[]
    const availableColors = DISCIPLINE_COLORS.filter(
      (c) => !usedColors.includes(c),
    )
    const newColor =
      existingClassForSubject?.color ||
      (availableColors.length > 0
        ? availableColors[Math.floor(Math.random() * availableColors.length)]
        : DISCIPLINE_COLORS[
            Math.floor(Math.random() * DISCIPLINE_COLORS.length)
          ])

    const newClasses = [
      ...otherClasses,
      { ...section, color: newColor, ...(countsAs ? { countsAs } : {}) },
    ]
    updateCurrentSchedule(newClasses)
  }

  const removeClassFromSchedule = (section: ScheduledClass) => {
    const newClasses = scheduleClasses.filter((cls) => cls.id !== section.id)
    updateCurrentSchedule(newClasses)
  }

  const deleteSchedule = async (id: string) => {
    if (schedules.length <= 1) {
      toast.warning('Você não pode excluir a última agenda.')
      return
    }

    await dbDeleteSchedule(id)
    const remainingAll = allSchedules.filter((s) => s.id !== id)
    setAllSchedules(remainingAll)

    if (currentSchedule?.id === id) {
      const remainingFiltered = remainingAll.filter(
        (s) => s.year === activeYear && s.semester === activeSemester,
      )
      setCurrentSchedule(remainingFiltered[0] || null)
    }
  }

  useEffect(() => {
    const initGlobal = async () => {
      try {
        const savedSubjects = await getCompletedSubjects()
        setCompletedSubjects(savedSubjects)
      } catch (error) {
        console.error('Failed to initialize global prefs:', error)
      }
    }
    initGlobal()
  }, [])

  const init = useCallback(async () => {
    try {
      setIsScheduleLoading(true)

      if (!selectedCourse || !selectedCurriculum) {
        console.warn('No curriculum selected, skipping schedule init.')
        return
      }

      // Agendas antigas não guardavam o curso, só o id da estrutura curricular
      // (que se repete entre cursos). Atribui o curso e persiste.
      const storedSchedules = await getAllSchedules()
      const resolvedSchedules = await Promise.all(
        storedSchedules.map(async (schedule) => {
          if (schedule.courseSlug && schedule.curriculumSlug) {
            const curriculumSlug = getRenamedCurriculumSlug(
              schedule.courseSlug,
              schedule.curriculumSlug,
            )
            if (!curriculumSlug) return schedule

            // A grade mudou de endereço: a agenda vai junto
            const moved = { ...schedule, curriculumSlug }
            await saveSchedule(moved)
            return moved
          }

          const key = resolveLegacyScheduleCourse(
            schedule,
            courses,
            selectedCourse.slug,
          )
          if (!key) return schedule

          const migrated = { ...schedule, ...key }
          await saveSchedule(migrated)
          return migrated
        }),
      )

      // Formato 2 (turmas de outros cursos): cada turma ganha o que conta
      // para o estudante. A versão original fica guardada antes.
      const curriculumOf = (schedule: Schedule) =>
        courses
          .find((course) => course.slug === schedule.courseSlug)
          ?.curriculumStructures.find(
            (curriculum) => curriculum.slug === schedule.curriculumSlug,
          )

      const toMigrate = resolvedSchedules.filter(
        (schedule) => needsMigration(schedule) && curriculumOf(schedule),
      )
      if (toMigrate.length > 0) {
        await backupSchedulesOnce(toMigrate)
      }

      const migratedSchedules = await Promise.all(
        resolvedSchedules.map(async (schedule) => {
          if (!toMigrate.includes(schedule)) return schedule
          const migrated = migrateSchedule(schedule, curriculumOf(schedule)!)
          await saveSchedule(migrated)
          return migrated
        }),
      )

      const savedSchedules = migratedSchedules.filter(
        (s) =>
          s.courseSlug === selectedCourse.slug &&
          s.curriculumSlug === selectedCurriculum.slug,
      )

      const normalizedSchedules = savedSchedules.map((s) => ({
        ...s,
        year: s.year ?? DEFAULT_YEAR,
        semester: s.semester ?? DEFAULT_SEMESTER,
      }))

      const filtered = normalizedSchedules.filter(
        (s) => s.year === activeYear && s.semester === activeSemester,
      )

      if (filtered.length === 0) {
        const defaultSchedule: Schedule = {
          id: uuidv4(),
          courseId: selectedCourse.id,
          courseSlug: selectedCourse.slug,
          curriculumSlug: selectedCurriculum.slug,
          year: activeYear,
          semester: activeSemester,
          name: 'Meu Cronograma',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          classes: [],
          schemaVersion: SCHEDULE_SCHEMA_VERSION,
          extraCourseIds: [],
        }

        await saveSchedule(defaultSchedule)
        setAllSchedules([...normalizedSchedules, defaultSchedule])
        setCurrentSchedule(defaultSchedule)
      } else {
        const sortedSchedules = filtered.sort(
          (a, b) => a.updatedAt - b.updatedAt,
        )

        setAllSchedules(normalizedSchedules)
        setCurrentSchedule((prev) => {
          const stillExists = sortedSchedules.find((s) => s.id === prev?.id)
          return stillExists ? prev : sortedSchedules[0]
        })
      }
    } catch (error) {
      console.error('Error initializing schedule context:', error)
    } finally {
      setIsScheduleLoading(false)
    }
  }, [courses, selectedCourse, selectedCurriculum, activeYear, activeSemester])

  useEffect(() => {
    init()
  }, [init])

  const value = {
    schedules,
    currentSchedule,
    completedSubjects,
    isScheduleLoading,
    scheduleClasses,
    selectSchedule,
    toggleCompletedSubject,
    toggleSubjectsCompleted,
    addClassToSchedule,
    removeClassFromSchedule,
    createSchedule,
    deleteSchedule,
    setScheduleExtraCourses,
  }

  return (
    <ScheduleContext.Provider value={value}>
      {children}
    </ScheduleContext.Provider>
  )
}

export function useSchedule() {
  const context = useContext(ScheduleContext)

  if (!context) {
    throw new Error('useSchedule must be used within a ScheduleProvider')
  }

  return context
}
