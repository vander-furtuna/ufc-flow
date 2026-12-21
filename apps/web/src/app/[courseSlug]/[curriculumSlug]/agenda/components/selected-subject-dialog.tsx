'use client'

import {
  classifySubject,
  gradeSlotOf,
  type CountsAs,
} from '@ufc-flow/academic-core'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { ClassSection, SubjectGroup } from '@/types/class'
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
  countsAsLabel,
  courseAbbreviation,
  findSubjectInCourses,
} from '@/lib/planning/extra-courses'
import { sectionKey } from '@/lib/planning/import-candidates'
import { FloyIcon } from '@/components/floy'

const isSameSection = (a: ClassSection, b?: ClassSection) =>
  a.code === b?.code && a.sectionId === b.sectionId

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
    gradeRules,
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
  const countsAs = classifySubject(subject.code, gradeRules)
  const slotOf = (code: string) => gradeSlotOf(code, gradeRules)
  const nameOf = (code: string) => {
    const found = selectedCurriculum?.subjects.find((s) => s.code === code)
    return found ? capitalizeWords(found.name) : code
  }

  // A turma da agenda que esta trocaria, e as outras, com que pode conflitar.
  // Quem equivale só junto de outra tem a própria vaga, mesmo neste diálogo.
  const scheduleFor = (classItem: ClassSection) => {
    const slot = slotOf(classItem.code)
    return {
      current: scheduleClasses.find((c) => slotOf(c.code) === slot),
      others: scheduleClasses.filter((c) => slotOf(c.code) !== slot),
    }
  }

  const handleAddClass = (classItem: ClassSection) => {
    addClassToSchedule(classItem)
    setIsOpen?.(false)
  }

  // Turmas que o curso do estudante lista (também as que outro curso divide)
  // e turmas que só outros cursos listam
  const isOwnOffer = (classItem: ClassSection) =>
    !classItem.offeringCourseId ||
    classItem.offeringCourseId === selectedCourse?.id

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
  ].find((classItem) => {
    // Só serve a que ocupa a mesma vaga da disciplina aberta
    if (slotOf(classItem.code) !== slotOf(subject.code)) return false
    const { current, others } = scheduleFor(classItem)
    return (
      !isSameSection(classItem, current) &&
      checkTimeConflict(classItem, others).length === 0
    )
  })

  const courseName = (courseId?: string) =>
    courses.find((course) => course.id === courseId)?.name

  const renderClass = (classItem: ClassSection) => {
    const { current, others } = scheduleFor(classItem)
    return (
      <ClassCard
        key={sectionKey(classItem.code, classItem.sectionId)}
        classItem={classItem}
        isCurrentClass={isSameSection(classItem, current)}
        conflicts={checkTimeConflict(classItem, others)}
        fittingClass={fittingClass}
        onAdd={handleAddClass}
        offeringCourseName={
          isOwnOffer(classItem)
            ? undefined
            : courseName(classItem.offeringCourseId)
        }
      />
    )
  }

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
        <DialogHeader className="border-b border-border p-5">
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
            nameOf={nameOf}
            freeElectiveHours={selectedCurriculum?.maxOptativeFreeHours}
          />
          {isInOwnCurriculum && (
            <label
              htmlFor={completedSwitchId}
              className="mt-2 flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border/60 bg-accent/50 px-3 py-2"
            >
              <span className="flex flex-col">
                <span className="text-sm font-medium text-foreground">
                  Já concluída
                </span>
                <span className="text-xs text-muted-foreground">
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
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              <span className="text-sm font-medium text-muted-foreground">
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
                <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-border/50 bg-accent/20 py-8 text-center">
                  <p className="text-sm font-medium text-muted-foreground">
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
                const groupCountsAs = classifySubject(group.code, gradeRules)
                return (
                  <div key={group.code} className="flex flex-col gap-2">
                    <SectionTitle>
                      Equivalente: {capitalizeWords(group.name)} ({group.code}
                      {location && ` · ${location.course.name}`})
                    </SectionTitle>
                    {groupCountsAs.kind === 'partial-equivalent' && (
                      <p className="text-xs text-muted-foreground">
                        {countsAsLabel(groupCountsAs, nameOf)}. Sozinha, não
                        cumpre a disciplina.
                      </p>
                    )}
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
    <h4 className="mt-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
    </h4>
  )
}

function CountsAsBadge({
  countsAs,
  nameOf,
  freeElectiveHours,
}: {
  countsAs: CountsAs
  nameOf: (code: string) => string
  freeElectiveHours?: number
}) {
  if (countsAs.kind === 'curriculum') return null

  if (countsAs.kind === 'equivalent') {
    return (
      <span className="mt-1 w-fit rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
        Conta como {nameOf(countsAs.forCode)}
      </span>
    )
  }

  if (countsAs.kind === 'partial-equivalent') {
    return (
      <span className="mt-1 w-fit rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
        {countsAsLabel(countsAs, nameOf)}
      </span>
    )
  }

  return (
    <span className="mt-1 flex w-fit flex-col gap-0.5">
      <span className="w-fit rounded-md border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-xs font-semibold text-violet-800 dark:text-violet-300">
        Optativa livre
      </span>
      {freeElectiveHours ? (
        <span className="text-xs text-muted-foreground">
          Seu curso aceita até {freeElectiveHours} h de optativas livres.
        </span>
      ) : null}
    </span>
  )
}

function ClassCard({
  classItem,
  isCurrentClass,
  conflicts,
  fittingClass,
  onAdd,
  offeringCourseName,
}: {
  classItem: ClassSection
  isCurrentClass: boolean
  conflicts: ClassSection[]
  fittingClass?: ClassSection
  onAdd: (classItem: ClassSection) => void
  offeringCourseName?: string
}) {
  const hasConflict = conflicts.length > 0

  return (
    <div
      className={cn(
        'flex flex-col gap-4 rounded-md border border-border/50 bg-accent/30 px-4 py-4 sm:flex-row',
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
            <span className="flex items-center gap-1 rounded-md bg-accent/50 px-2 py-1 text-sm">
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
              <p key={instructor.siape} className="text-sm text-foreground/90">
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
          <p className="text-xs text-muted-foreground">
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
          <div className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-background/60 px-2.5 py-2 text-xs">
            <FloyIcon size={20} aria-hidden />
            <span className="flex-1 text-foreground/90">
              A turma {fittingClass.sectionId}
              {fittingClass.code !== classItem.code &&
                ` de ${capitalizeWords(fittingClass.name)}`}{' '}
              cabe na sua agenda.
            </span>
            <button
              type="button"
              onClick={() => onAdd(fittingClass)}
              className="rounded-full bg-primary px-3 py-1 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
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
