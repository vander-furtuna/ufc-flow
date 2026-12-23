'use client'

import { CaretRightIcon } from '@phosphor-icons/react'
import type { ComponentProps } from 'react'

import { useChooseCurriculum } from '@/hooks/use-choose-curriculum'
import type { Course } from '@/types/course'

import { CourseDynamicIcon } from './course-dynamic-icon'
import { CurriculumPicker } from './curriculum-picker'
import { Glow } from './glow'

type CourseLinkProps = {
  course: Course
  savedCoursePath?: string
  showCity?: boolean
}

export function CourseLink({
  course,
  savedCoursePath,
  showCity = false,
}: CourseLinkProps) {
  const chooseCurriculum = useChooseCurriculum(savedCoursePath)
  const [mainCurriculum, ...others] = course.curriculumStructures

  const details = [
    `Grade ${mainCurriculum.period}`,
    others.length > 0 &&
      ` e ${others.length} ${others.length === 1 ? 'anterior' : 'anteriores'}`,
    showCity && ` · ${mainCurriculum.city}`,
  ]
    .filter(Boolean)
    .join('')

  if (others.length === 0) {
    return (
      <CourseCard
        course={course}
        details={details}
        onClick={() =>
          chooseCurriculum(`/${course.slug}/${mainCurriculum.slug}`)
        }
      />
    )
  }

  return (
    <CurriculumPicker
      course={course}
      savedCoursePath={savedCoursePath}
      trigger={<CourseCard course={course} details={details} />}
    />
  )
}

function CourseCard({
  course,
  details,
  ...props
}: { course: Course; details: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className="group/link relative flex min-h-24 w-full cursor-pointer items-center gap-4 overflow-hidden rounded-md border border-border bg-accent px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      {...props}
    >
      <Glow
        className="absolute -left-12 z-0 size-24 opacity-35 blur-xl transition-all duration-500 group-hover/link:-left-8 group-hover/link:opacity-100 group-data-[state=open]/link:-left-8 group-data-[state=open]/link:opacity-100"
        colors={course.color ?? '#22d3ee'}
      />
      <CourseDynamicIcon
        name={course.icon}
        weight="bold"
        className="z-10 size-8 shrink-0 text-muted-foreground transition-all group-hover/link:text-foreground/90 group-data-[state=open]/link:text-foreground/90"
      />
      <span className="z-10 flex min-w-0 flex-1 flex-col gap-1">
        <strong className="font-clash text-xl leading-tight font-medium">
          {course.name}
        </strong>
        <span className="text-sm text-muted-foreground">{details}</span>
      </span>
      <CaretRightIcon
        weight="bold"
        className="z-10 size-5 shrink-0 text-muted-foreground/70 transition group-hover/link:translate-x-1 group-hover/link:text-muted-foreground"
      />
    </button>
  )
}
