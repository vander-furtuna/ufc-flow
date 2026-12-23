import { ArrowRightIcon } from '@phosphor-icons/react'
import Link from 'next/link'

import { CourseDynamicIcon } from '@/components/course-dynamic-icon'
import { CurriculumPicker } from '@/components/curriculum-picker'
import { Glow } from '@/components/glow'
import { Button } from '@/components/ui/button'
import type { Course, CurriculumStructure } from '@/types/course'

type SavedCourseCardProps = {
  course: Course
  curriculum: CurriculumStructure
  savedCoursePath?: string
}

/** O curso do estudante, no topo da seleção para quem está voltando */
export function SavedCourseCard({
  course,
  curriculum,
  savedCoursePath,
}: SavedCourseCardProps) {
  return (
    <section
      aria-label="Seu curso"
      className="bg-accent border-border relative flex flex-wrap items-center gap-5 overflow-hidden rounded-[28px] border px-5 py-5.5 sm:px-7 sm:py-6.5"
    >
      <Glow
        className="absolute top-1/2 -left-20 size-52 -translate-y-1/2 opacity-60 blur-3xl"
        colors={course.color ?? '#22d3ee'}
      />
      <div className="z-10 flex min-w-0 flex-[1_1_16rem] items-center gap-4">
        <CourseDynamicIcon
          name={course.icon}
          weight="bold"
          className="size-10 shrink-0"
        />
        <div className="flex min-w-0 flex-col">
          <span className="text-[13px] font-medium">Seu curso</span>
          <strong className="font-clash text-2xl leading-tight font-semibold sm:text-[26px]">
            {course.name}
          </strong>
          <span className="text-muted-foreground mt-1 text-sm">
            Grade {curriculum.period}
            {curriculum.isCurrent && ', a vigente'}
          </span>
        </div>
      </div>

      <div className="z-10 flex flex-[1_1_100%] gap-2 sm:flex-none">
        {course.curriculumStructures.length > 1 && (
          <CurriculumPicker
            course={course}
            currentSlug={curriculum.slug}
            savedCoursePath={savedCoursePath}
            trigger={
              <Button
                variant="outline"
                className="h-12 flex-1 rounded-full px-5 text-[15px]"
              >
                Trocar grade
              </Button>
            }
          />
        )}
        <Button
          asChild
          className="h-12 flex-1 gap-2 rounded-full px-5.5 text-[15px]"
        >
          <Link href={`/${course.slug}/${curriculum.slug}`}>
            Continuar
            <ArrowRightIcon weight="bold" className="size-4" />
          </Link>
        </Button>
      </div>
    </section>
  )
}
