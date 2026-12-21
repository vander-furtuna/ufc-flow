'use client'

import { FilterCheckbox } from '@/components/filter-checkbox'
import { Glow } from '@/components/glow'
import { useSchedule } from '@/contexts/schedule'
import { getGlowColor } from '@/utils/get-glow-color'
import { cn } from '@/lib/utils'
import type { Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'
import { checkPrerequisites } from '@/utils/check-prerequesites'
import { getSubjectStyle } from '@/utils/get-subject-style'
import { gradeSlotOf } from '@/utils/cross-course'
import {
  CalendarBlankIcon,
  CheckIcon,
  CopyIcon,
  TagIcon,
  TrashIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { SelectedSubjectDialog } from '../selected-subject-dialog'
import { useClass } from '@/contexts/class'
import { useCourse } from '@/contexts/course'
import { cva } from 'class-variance-authority'
import * as React from 'react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export const cardContainerVariants = cva('', {
  variants: {
    color: {
      red: 'bg-red-100 border-red-200 text-red-800 dark:bg-red-900/90 dark:hover:bg-red-900 dark:border-red-700 dark:text-red-300',
      orange:
        'bg-amber-100 border-amber-200 text-amber-800 dark:bg-amber-900/90 dark:hover:bg-amber-900 dark:border-amber-700 dark:text-amber-300',
      lime: 'bg-lime-100 border-lime-200 text-lime-800 dark:bg-lime-900/90 dark:hover:bg-lime-900 dark:border-lime-700 dark:text-lime-300',
      green:
        'bg-green-100 border-green-200 text-green-800 dark:bg-green-900/90 dark:hover:bg-green-900 dark:border-green-700 dark:text-green-300',
      emerald:
        'bg-emerald-100 border-emerald-200 text-emerald-800 dark:bg-emerald-900/90 dark:hover:bg-emerald-900 dark:border-emerald-700 dark:text-emerald-300',
      teal: 'bg-teal-100 border-teal-200 text-teal-800 dark:bg-teal-900/90 dark:hover:bg-teal-900 dark:border-teal-700 dark:text-teal-300',
      cyan: 'bg-cyan-100 border-cyan-200 text-cyan-800 dark:bg-cyan-900/90 dark:hover:bg-cyan-900 dark:border-cyan-700 dark:text-cyan-300',
      blue: 'bg-blue-100 border-blue-200 text-blue-800 dark:bg-blue-900/90 dark:hover:bg-blue-900 dark:border-blue-700 dark:text-blue-300',
      violet:
        'bg-violet-100 border-violet-200 text-violet-800 dark:bg-violet-900/90 dark:hover:bg-violet-900 dark:border-violet-700 dark:text-violet-300',
      fuschia:
        'bg-fuchsia-100 border-fuchsia-200 text-fuchsia-800 dark:bg-fuchsia-900/90 dark:hover:bg-fuchsia-900 dark:border-fuchsia-700 dark:text-fuchsia-300',
      pink: 'bg-pink-100 border-pink-200 text-pink-800 dark:bg-pink-900/90 dark:hover:bg-pink-900 dark:border-pink-700 dark:text-pink-300',
      rose: 'bg-rose-100 border-rose-200 text-rose-800 dark:bg-rose-900/90 dark:hover:bg-rose-900 dark:border-rose-700 dark:text-rose-300',
    },
  },
  defaultVariants: { color: 'blue' },
})

interface SubjectItemProps extends React.HTMLAttributes<HTMLDivElement> {
  index: number
  subject: Subject
  colors: string[]
  isActive?: boolean
}

export function SubjectItem({
  subject,
  colors,
  index,
  isActive = true,
  ...props
}: SubjectItemProps) {
  const [isCopied, setIsCopied] = useState(false)
  const [isPopoverOpen, setIsPopoverOpen] = useState(false)
  const [isPinned, setIsPinned] = useState(false)
  const {
    completedSubjects,
    toggleCompletedSubject,
    scheduleClasses,
    removeClassFromSchedule,
  } = useSchedule()
  const {
    getSubjectInformationByCode,
    getMergedSubjectInformationByCode,
    extraCourseIds,
    currentYear,
    currentSemester,
    isClassLoading,
    currentClassGroup,
  } = useClass()
  const { selectedCourse, selectedCurriculum } = useCourse()

  const subjectColor = getSubjectStyle(colors, subject.nature, 180)

  const glowColor = getGlowColor(subject?.nature, colors)

  const allSubjects = selectedCurriculum?.subjects || []
  const missingPreRequisites = checkPrerequisites(
    subject,
    completedSubjects,
    allSubjects,
  )

  const isCompleted = completedSubjects.includes(subject.code)
  const isLocked = missingPreRequisites.length > 0
  // Um equivalente de outro curso também agenda esta disciplina
  const scheduledClass = scheduleClasses.find(
    (scheduled) => gradeSlotOf(scheduled) === subject.code,
  )

  const isDataStale =
    isClassLoading ||
    !currentClassGroup ||
    currentClassGroup.year !== currentYear ||
    currentClassGroup.semester !== currentSemester

  const scheduleInfo =
    !isDataStale && subject?.code
      ? getSubjectInformationByCode(subject.code)
      : null

  const isScheduled = !!scheduledClass

  // Turmas desta disciplina que só os cursos extras da agenda listam
  const otherCourseClassCount =
    !isDataStale && extraCourseIds.length > 0
      ? (getMergedSubjectInformationByCode(subject.code)?.classes ?? []).filter(
          (cls) =>
            cls.offeringCourseId &&
            cls.offeringCourseId !== selectedCourse?.id &&
            !cls.offers?.some((offer) => offer.courseId === selectedCourse?.id),
        ).length
      : 0

  const globalFirstSubject = index === 0

  const cardId = globalFirstSubject ? 'tour-subject-card' : undefined
  const checkId = globalFirstSubject ? 'tour-subject-check' : undefined

  return (
    <div
      {...props}
      id={cardId}
      className={cn(
        'bg-accent/70 border-border/50 group hover:border-border text-foreground/90 hover:bg-accent/90 relative flex w-full cursor-pointer items-start justify-between gap-2 overflow-hidden rounded-md border px-3 py-3 transition-all duration-300 aria-disabled:opacity-80',
        isCompleted &&
          'border-emerald-300 bg-emerald-300/20 hover:border-emerald-400 hover:bg-emerald-300/30 dark:border-emerald-400/50 dark:bg-emerald-400/30 hover:dark:border-emerald-400 hover:dark:bg-emerald-400/40',
        isScheduled &&
          'border-blue-300 bg-blue-300/20 hover:border-blue-400 hover:bg-blue-300/30 dark:border-blue-400/50 dark:bg-blue-400/30 hover:dark:border-blue-400 hover:dark:bg-blue-400/40',
        isScheduled &&
          scheduledClass?.color &&
          cardContainerVariants({ color: scheduledClass.color }),
        !isActive && 'opacity-60',
      )}
    >
      <Glow
        colors={glowColor}
        className="absolute -left-32 z-1 size-24 opacity-60 blur-xl transition-all duration-300 group-hover:-left-12"
      />
      <div
        style={{ background: subjectColor }}
        className="absolute top-0 left-0 z-10 h-full w-1"
      />
      <SelectedSubjectDialog
        subject={subject}
        scheduleInfo={scheduleInfo!}
        missingPreRequisites={missingPreRequisites}
      >
        <div
          className={cn(
            'flex h-full w-full cursor-pointer flex-col items-start justify-between gap-1',
            (isScheduled || isCompleted) && 'pointer-events-none',
          )}
        >
          <div className="relative z-10 flex items-center justify-start gap-1">
            <Popover
              open={isPopoverOpen}
              onOpenChange={(open) => {
                if (!open) {
                  setIsPinned(false)
                  setIsPopoverOpen(false)
                }
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onMouseEnter={() => setIsPopoverOpen(true)}
                  onMouseLeave={() => {
                    if (!isPinned) setIsPopoverOpen(false)
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    e.preventDefault()
                    setIsPinned((prev) => {
                      const nextPinned = !prev
                      setIsPopoverOpen(nextPinned)
                      return nextPinned
                    })
                  }}
                  className="text-muted-foreground/80 hover:text-foreground inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xs p-0.5 transition-colors focus:outline-hidden"
                >
                  <TagIcon weight="bold" className="size-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="start"
                sideOffset={4}
                onMouseEnter={() => setIsPopoverOpen(true)}
                onMouseLeave={() => {
                  if (!isPinned) setIsPopoverOpen(false)
                }}
                className="bg-popover/95 border-border/80 text-popover-foreground flex w-auto items-center gap-2 px-2.5 py-1.5 shadow-md backdrop-blur-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="font-mono text-xs font-semibold select-all">
                  {subject.code}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    e.preventDefault()
                    navigator.clipboard.writeText(subject.code)
                    setIsCopied(true)
                    toast.success(`Código ${subject.code} copiado!`)
                    setTimeout(() => setIsCopied(false), 2000)
                  }}
                  className="hover:bg-accent/80 text-muted-foreground hover:text-foreground flex items-center justify-center rounded-xs p-1 transition-colors"
                  title="Copiar código"
                >
                  {isCopied ? (
                    <CheckIcon
                      weight="bold"
                      className="size-3.5 text-emerald-500 dark:text-emerald-400"
                    />
                  ) : (
                    <CopyIcon weight="bold" className="size-3.5" />
                  )}
                </button>
              </PopoverContent>
            </Popover>
            <span className="text-foreground text-start text-sm">
              {capitalizeWords(subject.name)}
            </span>
          </div>
          {isLocked && (
            <div className="flex items-center gap-1 text-red-600 dark:text-red-400">
              <WarningCircleIcon weight="bold" className="size-3" />
              <span className="text-xs">
                {missingPreRequisites.length === 1
                  ? 'Falta 1 pré-requisito'
                  : `Faltam ${missingPreRequisites.length} pré-requisitos`}
              </span>
            </div>
          )}
          {isScheduled && (
            <div className="flex w-full items-center gap-1 text-xs text-inherit">
              <CalendarBlankIcon weight="bold" className="size-4" />
              <span>
                Agendado
                {scheduledClass && scheduledClass.code !== subject.code
                  ? ` por equivalência (${scheduledClass.code})`
                  : ''}
              </span>
            </div>
          )}
          {!isScheduled && otherCourseClassCount > 0 && (
            <span className="text-xs text-sky-700 dark:text-sky-300">
              {otherCourseClassCount === 1
                ? '+1 turma em outro curso'
                : `+${otherCourseClassCount} turmas em outros cursos`}
            </span>
          )}
        </div>
      </SelectedSubjectDialog>
      <div className="flex h-full flex-col items-center justify-between gap-2">
        <FilterCheckbox
          id={checkId}
          onCheckedChange={() => toggleCompletedSubject(subject.code)}
          checked={isCompleted}
        />
        {isScheduled && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              const cls = scheduleClasses.find(
                (p) => gradeSlotOf(p) === subject.code,
              )
              if (cls) removeClassFromSchedule(cls)
            }}
            className="ml-auto rounded-md bg-red-500/20 p-1 text-red-500 hover:underline"
          >
            <TrashIcon weight="bold" className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}
