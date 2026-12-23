import {
  CaretDownIcon,
  CaretUpDownIcon,
  HourglassIcon,
  TagIcon,
} from '@phosphor-icons/react'
import { useState, type ComponentProps, type JSX } from 'react'

import { useCourse } from '@/contexts/course'
import { cn } from '@/lib/utils'
import { CurriculumPicker } from './curriculum-picker'
import { Button } from './ui/button'
import Link from 'next/link'
import { SubjectTypeSubtitle } from '@/app/[courseSlug]/[curriculumSlug]/components/subject-type-subtitle'
import { AnimatePresence, motion } from 'motion/react'

type CurriculumInformationsProps = ComponentProps<'div'> & {
  savedCoursePath?: string
}

type InfoPillProps = {
  label: string
  icon: JSX.Element
  postIcon?: JSX.Element
} & ComponentProps<'button'>
function InfoPill({
  label,
  icon: Icon,
  postIcon,
  className,
  ...rest
}: InfoPillProps) {
  return (
    <button
      className={cn(
        'flex h-9 w-fit items-center gap-0.5 rounded-full border border-border bg-accent px-2.5 pl-2',
        className,
        postIcon && 'pr-2',
      )}
      {...rest}
    >
      <div className="flex items-center gap-1">
        {Icon}
        <span className="text-sm font-medium text-nowrap">{label}</span>
      </div>
      {postIcon}
    </button>
  )
}

export function CurriculumInformations({
  savedCoursePath,
  className,
  ...rest
}: CurriculumInformationsProps) {
  const [showBranchs, setShowBranchs] = useState(false)
  const { selectedCourse, selectedCurriculum } = useCourse()

  const curriculumIcon = (
    <HourglassIcon weight="bold" className="size-4 text-accent-foreground/80" />
  )

  return (
    <div
      className={cn(
        'flex w-full flex-col items-start justify-center gap-2',
        className,
      )}
      {...rest}
    >
      <div className="flex w-full items-center gap-2">
        <div className="flex flex-col">
          <span className="text-xs font-medium uppercase">Curso:</span>
          <strong className="font-clash text-3xl font-semibold text-accent-foreground">
            {selectedCourse?.name}
          </strong>
        </div>
        <Link href="/cursos">
          <Button variant="ghost" size="icon" aria-label="Escolher outro curso">
            <CaretUpDownIcon
              weight="bold"
              className="size-5 text-muted-foreground/70"
            />
          </Button>
        </Link>
      </div>

      {selectedCurriculum && (
        <div className="flex gap-1">
          {selectedCourse && selectedCourse.curriculumStructures.length > 1 ? (
            <CurriculumPicker
              course={selectedCourse}
              currentSlug={selectedCurriculum.slug}
              savedCoursePath={savedCoursePath}
              align="start"
              trigger={
                <InfoPill
                  label={`Grade ${selectedCurriculum.period}`}
                  aria-label={`Grade ${selectedCurriculum.period}, trocar`}
                  icon={curriculumIcon}
                  postIcon={
                    <CaretDownIcon
                      weight="bold"
                      className="size-4 text-muted-foreground/70"
                    />
                  }
                />
              }
            />
          ) : (
            <InfoPill
              label={`Grade ${selectedCurriculum.period}`}
              icon={curriculumIcon}
            />
          )}
          <InfoPill
            label="Vertentes"
            icon={
              <TagIcon
                weight="bold"
                className="size-4 text-accent-foreground/80"
              />
            }
            postIcon={
              <CaretDownIcon
                weight="bold"
                className="size-4 text-muted-foreground/70"
              />
            }
            onClick={() => setShowBranchs(!showBranchs)}
          />
        </div>
      )}

      <AnimatePresence>
        {showBranchs && (
          <motion.div
            className="flex w-full flex-col items-start justify-start gap-2"
            initial={{ opacity: 0, height: 0, filter: 'blur(8px)' }}
            animate={{ opacity: 1, height: 'auto', filter: 'blur(0px)' }}
            exit={{ opacity: 0, height: 0, filter: 'blur(8px)' }}
            transition={{ duration: 0.2 }}
          >
            <SubjectTypeSubtitle />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
