'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type {
  ClassSection,
  CountsAs,
  ScheduledClass,
  SubjectGroup,
} from '@/types/class'
import type { Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'
import {
  ArrowSquareOutIcon,
  CheckIcon,
  PlusIcon,
  UserIcon,
  WarningCircleIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { useMemo, useState, type ComponentProps, type ReactNode } from 'react'
import { TimePill } from './time-pill'
import { useSchedule } from '@/contexts/schedule'
import { checkTimeConflict } from '@/utils/check-time-conflict'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { useClass } from '@/contexts/class'

import { useCourse } from '@/contexts/course'

import { checkPrerequisites } from '@/utils/check-prerequesites'
import {
  classifySubject,
  courseAbbreviation,
  findSubjectInCourses,
  gradeSlotOf,
  sectionKey,
} from '@/utils/cross-course'
import { FloyIcon } from '@/components/floy'

type SelectedSubjectDialogProps = ComponentProps<typeof Dialog> & {
  subject: Subject
  scheduleInfo?: SubjectGroup
  missingPreRequisites?: string[]
}

export function SelectedSubjectDialog({
  children,
  subject,
  scheduleInfo: propScheduleInfo,
  missingPreRequisites: propMissingPreRequisites,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  ...props
}: SelectedSubjectDialogProps) {
  const {
    addClassToSchedule,
    scheduleClasses,
    completedSubjects,
    toggleCompletedSubject,
  } = useSchedule()
  const { courses, selectedCourse, selectedCurriculum } = useCourse()
  const {
    getMergedSubjectInformationByCode,
    isClassLoading,
    currentClassGroup,
    currentYear,
    currentSemester,
  } = useClass()

  const [internalOpen, setInternalOpen] = useState(false)

  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : internalOpen
  const setIsOpen = isControlled ? controlledOnOpenChange : setInternalOpen

  // A disciplina pode ser de outro curso: pré-requisitos e nomes vêm da
  // grade dela
  const origin = useMemo(
    () =>
      findSubjectInCourses(
        subject.code,
        courses,
        selectedCourse && selectedCurriculum
          ? { course: selectedCourse, curriculum: selectedCurriculum }
          : null,
      ),
    [subject.code, courses, selectedCourse, selectedCurriculum],
  )
  const originSubjects =
    origin?.curriculum.subjects ?? selectedCurriculum?.subjects ?? []

  const missingPreRequisites =
    propMissingPreRequisites !== undefined
      ? propMissingPreRequisites
      : checkPrerequisites(subject, completedSubjects, originSubjects)

  const isDataStale =
    isClassLoading ||
    !currentClassGroup ||
    currentClassGroup.year !== currentYear ||
    currentClassGroup.semester !== currentSemester

  const scheduleInfo = isDataStale
    ? null
    : getMergedSubjectInformationByCode(subject.code) || propScheduleInfo

  // Disciplina da grade que esta ocupa: um equivalente ocupa a que ele cumpre
  const countsAs = selectedCurriculum
    ? classifySubject(subject.code, selectedCurriculum)
    : undefined
  const slot = gradeSlotOf({ code: subject.code, countsAs })
  const slotSubject = selectedCurriculum?.subjects.find((s) => s.code === slot)

  const currentScheduledClass = scheduleClasses.find(
    (c) => gradeSlotOf(c) === slot,
  )
  const otherScheduleClasses = scheduleClasses.filter(
    (c) => gradeSlotOf(c) !== slot,
  )

  const handleAddClass = (classItem: ClassSection) => {
    addClassToSchedule(classItem)
    setIsOpen?.(false)
  }

  // Turmas que o curso do estudante lista (também as que outro curso divide)
  // e turmas que só outros cursos listam
  const isOwnOffer = (classItem: ClassSection) =>
    !classItem.offeringCourseId ||
    classItem.offeringCourseId === selectedCourse?.id ||
    !!classItem.offers?.some((offer) => offer.courseId === selectedCourse?.id)

  const ownClasses = scheduleInfo?.classes.filter(isOwnOffer) ?? []
  const otherClasses =
    scheduleInfo?.classes.filter((classItem) => !isOwnOffer(classItem)) ?? []

  // Equivalentes, de outro código, que têm turma num curso extra
  const equivalentGroups = isDataStale
    ? []
    : (subject.equivalences ?? [])
        .filter((code) => code !== subject.code)
        .map((code) => getMergedSubjectInformationByCode(code))
        .filter((group): group is SubjectGroup => !!group?.classes.length)

  const hasNoClasses =
    ownClasses.length === 0 &&
    otherClasses.length === 0 &&
    equivalentGroups.length === 0

  // O Floy sugere, nas turmas em conflito, uma turma que cabe: da mesma
  // disciplina, de outro curso ou de um equivalente
  const fittingClass = [
    ...ownClasses,
    ...otherClasses,
    ...equivalentGroups.flatMap((group) => group.classes),
  ].find(
    (classItem) =>
      (!currentScheduledClass ||
        sectionKey(classItem) !== sectionKey(currentScheduledClass)) &&
      checkTimeConflict(classItem, otherScheduleClasses).length === 0,
  )

  const courseName = (courseId?: string) =>
    courses.find((course) => course.id === courseId)?.name

  const renderClass = (classItem: ClassSection) => (
    <ClassCard
      key={sectionKey(classItem)}
      classItem={classItem}
      currentScheduledClass={currentScheduledClass}
      otherScheduleClasses={otherScheduleClasses}
      fittingClass={fittingClass}
      onAdd={handleAddClass}
      offeringCourseName={
        isOwnOffer(classItem)
          ? undefined
          : courseName(classItem.offeringCourseId)
      }
    />
  )

  const hasOtherSources = otherClasses.length > 0 || equivalentGroups.length > 0

  // Só as disciplinas da grade do aluno podem ser marcadas como concluídas
  const isInOwnCurriculum = !!selectedCurriculum?.subjects.some(
    (s) => s.code === subject.code,
  )
  const isCompleted = completedSubjects.includes(subject.code)
  const completedSwitchId = `completed-${subject.code}`

  return (
    <Dialog {...props} open={isOpen} onOpenChange={setIsOpen}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent className="z-800 max-h-[90dvh] overflow-y-auto p-0">
        <DialogHeader className="border-border border-b p-5">
          <DialogTitle className="font-clash text-xl">
            {capitalizeWords(subject.name)}
          </DialogTitle>
          <DialogDescription>
            {subject.code}
            {origin && origin.course.id !== selectedCourse?.id && (
              <> · {origin.course.name}</>
            )}
          </DialogDescription>
          <CountsAsBadge
            countsAs={countsAs}
            slotName={slotSubject ? capitalizeWords(slotSubject.name) : slot}
            freeElectiveHours={selectedCurriculum?.maxOptativeFreeHours}
          />
          {isInOwnCurriculum && (
            <label
              htmlFor={completedSwitchId}
              className="bg-accent/50 border-border/60 mt-2 flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2"
            >
              <span className="flex flex-col">
                <span className="text-foreground text-sm font-medium">
                  Já concluída
                </span>
                <span className="text-muted-foreground text-xs">
                  Libera os pré-requisitos das próximas disciplinas.
                </span>
              </span>
              <Switch
                id={completedSwitchId}
                checked={isCompleted}
                onCheckedChange={() => toggleCompletedSubject(subject.code)}
              />
            </label>
          )}
        </DialogHeader>

        <div className="flex flex-col gap-2 px-3 pb-4 sm:px-5">
          {isDataStale ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8">
              <div className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"></div>
              <span className="text-muted-foreground text-sm font-medium">
                Carregando turmas...
              </span>
            </div>
          ) : (
            <>
              {missingPreRequisites.length > 0 && (
                <div className="flex w-full flex-col gap-1.5 rounded-md border border-amber-300 bg-amber-500/20 p-3 text-amber-800 dark:border-amber-400/50 dark:bg-amber-400/20 dark:text-amber-300">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <WarningCircleIcon
                      weight="bold"
                      className="size-4 shrink-0"
                    />
                    <span>
                      {missingPreRequisites.length === 1
                        ? 'Pré-requisito pendente:'
                        : 'Pré-requisitos pendentes:'}
                    </span>
                  </div>
                  <ul className="ml-6 list-disc space-y-0.5 text-xs">
                    {missingPreRequisites.map((reqItem) => {
                      const codes = reqItem.split(' ou ')
                      const names = codes
                        .map((c) => {
                          const s = originSubjects.find((sub) => sub.code === c)
                          return s ? capitalizeWords(s.name) : null
                        })
                        .filter(Boolean)

                      const uniqueNames = Array.from(new Set(names))
                      const nameLabel =
                        uniqueNames.length > 0
                          ? ` - ${uniqueNames.join(' / ')}`
                          : ''

                      return (
                        <li key={reqItem}>
                          <span className="font-mono font-semibold">
                            {reqItem}
                          </span>
                          {nameLabel}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
              {hasNoClasses && (
                <div className="border-border/50 bg-accent/20 flex flex-col items-center justify-center gap-2 rounded-md border py-8 text-center">
                  <p className="text-muted-foreground text-sm font-medium">
                    Não há turmas disponíveis esse semestre
                  </p>
                </div>
              )}

              {hasOtherSources && ownClasses.length > 0 && (
                <SectionTitle>
                  Para {selectedCourse?.name ?? 'o seu curso'}
                </SectionTitle>
              )}
              {ownClasses.map(renderClass)}

              {otherClasses.length > 0 && (
                <>
                  <SectionTitle>De outros cursos</SectionTitle>
                  {otherClasses.map(renderClass)}
                </>
              )}

              {equivalentGroups.map((group) => {
                const location = findSubjectInCourses(group.code, courses)
                return (
                  <div key={group.code} className="flex flex-col gap-2">
                    <SectionTitle>
                      Equivalente: {capitalizeWords(group.name)} ({group.code}
                      {location && ` · ${location.course.name}`})
                    </SectionTitle>
                    {group.classes.map(renderClass)}
                  </div>
                )
              })}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h4 className="text-muted-foreground mt-2 text-[11px] font-semibold tracking-wider uppercase">
      {children}
    </h4>
  )
}

function CountsAsBadge({
  countsAs,
  slotName,
  freeElectiveHours,
}: {
  countsAs: CountsAs | undefined
  slotName: string
  freeElectiveHours?: number
}) {
  if (!countsAs || countsAs.kind === 'curriculum') return null

  if (countsAs.kind === 'equivalent') {
    return (
      <span className="mt-1 w-fit rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
        Conta como {slotName}
      </span>
    )
  }

  return (
    <span className="mt-1 flex w-fit flex-col gap-0.5">
      <span className="w-fit rounded-md border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-xs font-semibold text-violet-800 dark:text-violet-300">
        Optativa livre
      </span>
      {freeElectiveHours ? (
        <span className="text-muted-foreground text-xs">
          Seu curso aceita até {freeElectiveHours} h de optativas livres.
        </span>
      ) : null}
    </span>
  )
}

function ClassCard({
  classItem,
  currentScheduledClass,
  otherScheduleClasses,
  fittingClass,
  onAdd,
  offeringCourseName,
}: {
  classItem: ClassSection
  currentScheduledClass?: ScheduledClass
  otherScheduleClasses: ScheduledClass[]
  fittingClass?: ClassSection
  onAdd: (classItem: ClassSection) => void
  offeringCourseName?: string
}) {
  const conflicts = checkTimeConflict(classItem, otherScheduleClasses)
  const hasConflict = conflicts.length > 0
  const isCurrentClass =
    !!currentScheduledClass &&
    sectionKey(classItem) === sectionKey(currentScheduledClass)

  return (
    <div
      className={cn(
        'bg-accent/30 border-border/50 flex flex-col gap-4 rounded-md border px-4 py-4 sm:flex-row',
        isCurrentClass &&
          'border-emerald-500/50 bg-emerald-500/10 dark:border-emerald-400/50 dark:bg-emerald-400/10',
        hasConflict &&
          !isCurrentClass &&
          'border-red-300 bg-red-500/20 dark:border-red-400/50 dark:bg-red-400/20',
      )}
    >
      <div className="flex w-full flex-col items-start gap-2">
        <div className="flex w-fit flex-col items-start">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <strong className="font-clash text-lg font-semibold">
              Turma {classItem.sectionId}
            </strong>
            {isCurrentClass && (
              <span className="flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-300">
                <CheckIcon weight="bold" className="size-3.5" /> Selecionada
              </span>
            )}
            <span className="bg-accent/50 flex items-center gap-1 rounded-md px-2 py-1 text-sm">
              <UserIcon weight="bold" className="size-4" />{' '}
              {classItem.reservedSeats}
            </span>
            {offeringCourseName && (
              <span
                className="flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-800 dark:text-sky-300"
                title={offeringCourseName}
              >
                <ArrowSquareOutIcon weight="bold" className="size-3.5" />
                {courseAbbreviation(offeringCourseName)}
              </span>
            )}
          </div>
          <div>
            {classItem?.instructors?.map((instructor) => (
              <p key={instructor.siape} className="text-foreground/90 text-sm">
                {capitalizeWords(instructor.name)}
              </p>
            ))}
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-1">
          {classItem.schedule.map((time) => (
            <TimePill time={time} key={time.id} />
          ))}
        </div>
        {offeringCourseName && (
          <p className="text-muted-foreground text-xs">
            Vagas reservadas para {offeringCourseName}. Confira no SIGAA se dá
            para se matricular.
          </p>
        )}
        {hasConflict && !isCurrentClass && (
          <div className="flex items-center gap-2 text-xs text-red-600">
            <WarningCircleIcon weight="bold" className="size-4 shrink-0" />
            <span>
              Conflita com:{' '}
              {conflicts.map((c) => capitalizeWords(c.name)).join(', ')}
            </span>
          </div>
        )}
        {hasConflict && !isCurrentClass && fittingClass && (
          <div className="bg-background/60 flex w-full flex-wrap items-center gap-2 rounded-xl px-2.5 py-2 text-xs">
            <FloyIcon size={20} aria-hidden />
            <span className="text-foreground/90 flex-1">
              A turma {fittingClass.sectionId}
              {fittingClass.code !== classItem.code &&
                ` de ${capitalizeWords(fittingClass.name)}`}{' '}
              cabe na sua agenda.
            </span>
            <button
              type="button"
              onClick={() => onAdd(fittingClass)}
              className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-3 py-1 font-medium transition-colors"
            >
              Usar turma {fittingClass.sectionId}
            </button>
          </div>
        )}
      </div>

      <Button
        size="sm"
        onClick={() => onAdd(classItem)}
        className={cn(
          'self-end sm:self-auto',
          isCurrentClass &&
            'border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600',
          hasConflict &&
            !isCurrentClass &&
            'cursor-not-allowed bg-red-500 text-white opacity-80 dark:border-red-500 dark:bg-red-400/50',
        )}
        disabled={hasConflict || isCurrentClass}
        aria-label={`Adicionar turma ${classItem.sectionId}`}
      >
        {isCurrentClass ? (
          <CheckIcon weight="bold" className="size-5" />
        ) : hasConflict ? (
          <WarningIcon weight="bold" className="size-5" />
        ) : (
          <PlusIcon weight="bold" className="size-5" />
        )}
      </Button>
    </div>
  )
}
