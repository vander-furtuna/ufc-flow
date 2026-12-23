import type { Subject } from '@/types/course'
import { SemesterTitle } from '@/components/title'
import { AnimatePresence } from 'motion/react'
import { useOfferedSubjects } from '@/hooks/use-offered-subjects'
import { SubjectCard, type SubjectCardProps } from '../subject-card'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

type SubjectViewBaseProps = {
  subjects?: Subject[]
  title: string
  description?: ReactNode
  getCardProps?: (subject: Subject) => Partial<SubjectCardProps>
} & React.HTMLAttributes<HTMLDivElement>

export function SubjectViewBase({
  subjects,
  title,
  description,
  getCardProps,
  className,
  ...props
}: SubjectViewBaseProps) {
  const mappedSubjects = useOfferedSubjects(subjects)

  return mappedSubjects && mappedSubjects.length > 0 ? (
    <div className={cn('flex w-full flex-col gap-4', className)} {...props}>
      <SemesterTitle className="uppercase">{title}</SemesterTitle>
      {description && (
        <p className="-mt-2 text-center text-sm text-balance text-muted-foreground">
          {description}
        </p>
      )}
      <div className="grid w-full grid-flow-dense auto-rows-25 grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] justify-items-center gap-4">
        <AnimatePresence>
          {mappedSubjects.map((subject, index) => {
            if (!subject) {
              return null
            }

            return (
              <SubjectCard
                childIndex={index}
                subject={subject}
                key={subject.code}
                id={subject.slug}
                isActive={subject.isActive}
                {...getCardProps?.(subject)}
              />
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  ) : null
}
