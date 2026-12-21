'use client'

import { gradeSlotOf } from '@ufc-flow/academic-core'

import { Glow } from '@/components/glow'
import { useSchedule } from '@/contexts/schedule'
import { getGlowColor } from '@/utils/get-glow-color'
import { cn } from '@/lib/utils'
import type { Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'
import { checkPrerequisites } from '@/utils/check-prerequesites'
import { getSubjectStyle } from '@/utils/get-subject-style'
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
      fuchsia:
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
    gradeRules,
    scheduleClasses,
    removeClassFromSchedule,
  } = useSchedule()
  const {
    getSubjectInformationByCode,
    getMergedSubjectInformationByCode,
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
    (scheduled) => gradeSlotOf(scheduled.code, gradeRules) === subject.code,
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
  const otherCourseClassCount = !isDataStale
    ? (getMergedSubjectInformationByCode(subject.code)?.classes ?? []).filter(
        (cls) =>
          cls.offeringCourseId && cls.offeringCourseId !== selectedCourse?.id,
      ).length
    : 0

  const globalFirstSubject = index === 0

  const cardId = globalFirstSubject ? 'tour-subject-card' : undefined

  return (
    <div
      {...props}
      id={cardId}
      className={cn(
        'group relative flex w-full cursor-pointer items-start justify-between gap-2 overflow-hidden rounded-md border border-border/50 bg-accent/70 px-3 py-3 text-foreground/90 transition-all duration-300 hover:border-border hover:bg-accent/90 aria-disabled:opacity-80',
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
      <div className="flex h-full w-full flex-col items-start justify-between gap-1">
        <div className="flex items-center justify-start gap-1">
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
                aria-label={`Código de ${capitalizeWords(subject.name)}`}
                className="relative z-20 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xs p-0.5 text-muted-foreground/80 transition-colors hover:text-foreground focus:outline-hidden"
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
              className="flex w-auto items-center gap-2 border-border/80 bg-popover/95 px-2.5 py-1.5 text-popover-foreground shadow-md backdrop-blur-xs"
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
                  void navigator.clipboard.writeText(subject.code)
                  setIsCopied(true)
                  toast.success(`Código ${subject.code} copiado!`)
                  setTimeout(() => setIsCopied(false), 2000)
                }}
                className="flex items-center justify-center rounded-xs p-1 text-muted-foreground transition-colors hover:bg-accent/80 hover:text-foreground"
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
          {/* O botão cobre o card inteiro; código e lixeira ficam por cima */}
          <SelectedSubjectDialog
            subject={subject}
            scheduleInfo={scheduleInfo!}
            missingPreRequisites={missingPreRequisites}
          >
            <button
              type="button"
              className="text-start text-sm text-foreground after:absolute after:inset-0 after:z-10 after:rounded-md focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {capitalizeWords(subject.name)}
            </button>
          </SelectedSubjectDialog>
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
      {isScheduled && (
        <button
          type="button"
          onClick={() => {
            const cls = scheduleClasses.find(
              (p) => gradeSlotOf(p.code, gradeRules) === subject.code,
            )
            if (cls) removeClassFromSchedule(cls)
          }}
          className="relative z-20 ml-auto shrink-0 rounded-md bg-red-500/20 p-1 text-red-500 transition-colors hover:bg-red-500/30"
          aria-label="Tirar da agenda"
        >
          <TrashIcon weight="bold" className="size-4" />
        </button>
      )}
    </div>
  )
}
