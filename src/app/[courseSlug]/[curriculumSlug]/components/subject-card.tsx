import { motion } from 'motion/react'
import { type ComponentProps, useCallback, useMemo } from 'react'

import { useCourse } from '@/contexts/course'
import { cn } from '@/lib/utils'
import type { Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'

import { SubjectBar } from './subject-bar'

export type SubjectCardProps = Pick<
  ComponentProps<'button'>,
  'id' | 'className' | 'title' | 'aria-pressed'
> & {
  subject: Subject
  childIndex?: number
  isActive?: boolean
  isDimmed?: boolean
  /** Sem estes dois, o card abre os detalhes da disciplina */
  isSelected?: boolean
  onSelect?: () => void
}

export function SubjectCard({
  subject,
  id,
  childIndex = 0,
  isActive = true,
  isDimmed = false,
  isSelected,
  onSelect,
  className,
  title,
  'aria-pressed': ariaPressed,
}: SubjectCardProps) {
  const { selectedSubject, setSelectedSubject } = useCourse()
  const name = useMemo(
    () => subject.shortName ?? capitalizeWords(subject.name),
    [subject],
  )

  const handleClickSubject = useCallback(() => {
    if (selectedSubject?.code === subject.code) {
      setSelectedSubject(null)
    } else {
      setSelectedSubject(subject)
    }
  }, [selectedSubject, setSelectedSubject, subject])

  const selectedStatus =
    (isSelected ?? selectedSubject?.code === subject.code)
      ? 'selected'
      : 'unselected'

  const opacity = isDimmed
    ? 0.35
    : isActive || selectedStatus === 'selected'
      ? 1
      : 0.6

  return (
    <motion.button
      id={id}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ duration: 0.15, delay: 0.03 * childIndex }}
      key={subject.code}
      className={cn(
        "group ring-border center before:bg-card relative flex h-24 w-full max-w-50 shrink-0 cursor-pointer flex-col gap-1 rounded-lg bg-transparent px-4 text-center ring-1 transition-all duration-300 before:absolute before:-z-20 before:size-full before:rounded-lg before:content-[''] after:absolute after:right-0 after:-z-10 after:size-full after:rounded-lg after:bg-black after:opacity-0 after:transition-all after:duration-300 after:content-[''] hover:shadow-lg hover:ring-0 active:scale-95 data-[selected=selected]:shadow-lg data-[selected=selected]:ring-0 data-[state=inactive]:opacity-60 dark:ring-slate-700 dark:hover:after:opacity-15 dark:data-[selected=selected]:after:opacity-15",
        className,
      )}
      title={title}
      aria-pressed={ariaPressed}
      onClick={onSelect ?? handleClickSubject}
      data-selected={selectedStatus}
      data-state={isActive ? 'active' : 'inactive'}
    >
      <span className="text-accent-foreground line-clamp-3 text-[13px] font-medium drop-shadow-sm">
        {name}
      </span>

      <SubjectBar nature={subject.nature} branch={subject.branch} />
    </motion.button>
  )
}
