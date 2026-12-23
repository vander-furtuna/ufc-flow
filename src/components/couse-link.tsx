'use client'

import { saveSlugToCookie } from '@/services/slug/save-slug'
import type { Course, CourseIconName } from '@/types/course'
import {
  CaretRightIcon,
  HourglassIcon,
  MapPinIcon,
  StarIcon,
} from '@phosphor-icons/react'
import { useCallback, useRef, useState, type ComponentProps } from 'react'
import { useRouter } from 'next/navigation'
import { CourseDynamicIcon } from './course-dynamic-icon'
import { AnimatePresence, motion } from 'motion/react'
import { Glow } from './glow'
import { cn } from '@/lib/utils'

type CourseLinkProps = {
  course: Course
  icon: CourseIconName
} & ComponentProps<'button'>

export function CourseLink({ course, icon, ...props }: CourseLinkProps) {
  const [isOpen, setIsOpen] = useState(false)
  const curriculumsRef = useRef<HTMLUListElement>(null)

  const { push } = useRouter()

  const handleSaveSlug = useCallback(
    async (slug: string) => {
      try {
        push(slug)
        await saveSlugToCookie(slug)
      } catch (error) {
        console.error('Error saving slug to cookie:', error)
      }
    },
    [push],
  )

  const hasOneStructure = course.curriculumStructures.length === 1

  return (
    <div
      className={cn(
        'flex w-full flex-col rounded-md transition-all',
        isOpen && 'bg-accent/60',
      )}
    >
      <button
        key={course.id}
        type="button"
        aria-expanded={hasOneStructure ? undefined : isOpen}
        onClick={() =>
          hasOneStructure
            ? handleSaveSlug(
                `/${course.slug}/${course.curriculumStructures[0].slug}`,
              )
            : setIsOpen(!isOpen)
        }
        className="bg-accent border-border group/link relative flex h-24 cursor-pointer items-center justify-between overflow-hidden rounded-md border px-4"
        {...props}
      >
        <Glow
          className={cn(
            'absolute -left-12 z-0 size-24 opacity-0 blur-xl transition-all duration-500 group-hover/link:-left-8 group-hover/link:opacity-100',
            isOpen && '-left-8 opacity-100',
          )}
          colors={course.color ?? '#22d3ee'}
        />

        <div className="z-20 flex items-center gap-4">
          <CourseDynamicIcon
            name={icon}
            weight="bold"
            className={cn(
              'text-muted-foreground group-hover/link:text-foreground/90 size-8 transition-all',
              isOpen && 'text-foreground/90',
            )}
          />
          <div className="flex flex-col items-start justify-center gap-1">
            <strong className="font-clash text-left text-xl leading-tight font-medium">
              {course.name}
            </strong>
            <div className="flex gap-0.5 text-left text-sm">
              {hasOneStructure && (
                <span className="bg-background/30 border-border/50 flex items-center gap-1 rounded-full border px-2 py-0.5">
                  <HourglassIcon weight="bold" className="size-4" />
                  {course.curriculumStructures[0].period}
                </span>
              )}
              <span className="border-border/50 bg-background/30 flex items-center gap-1 rounded-full border px-2 py-0.5">
                <MapPinIcon weight="bold" className="size-4" />
                {course.curriculumStructures[0].city}
              </span>
            </div>
          </div>
        </div>
        <CaretRightIcon
          weight="bold"
          className={cn(
            'text-muted-foreground/70 group-hover/link:text-muted-foreground size-6 transition',
            hasOneStructure && 'group-hover/link:translate-x-2',
            isOpen && 'rotate-90',
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
            // No fim da lista, as grades abririam atrás da barra de busca
            onAnimationComplete={(target) => {
              const isOpening =
                typeof target === 'object' &&
                'height' in target &&
                target.height === 'auto'
              if (isOpening) {
                curriculumsRef.current?.scrollIntoView({
                  block: 'nearest',
                  behavior: 'smooth',
                })
              }
            }}
          >
            <ul
              ref={curriculumsRef}
              className="flex scroll-mb-28 flex-wrap gap-2 px-4 py-3"
            >
              {course.curriculumStructures.map((structure) => (
                <li key={structure.id}>
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveSlug(`/${course.slug}/${structure.slug}`)
                    }
                    className="bg-accent border-border group/link relative flex min-h-11 cursor-pointer items-center justify-between gap-1 overflow-hidden rounded-full border pr-2.5 pl-4"
                  >
                    {structure.isCurrent && (
                      <StarIcon
                        weight="bold"
                        aria-label="Grade vigente"
                        className="text-foreground size-4"
                      />
                    )}
                    <strong className="font-clash text-left text-lg leading-tight font-medium">
                      {structure.period}
                    </strong>
                    <CaretRightIcon
                      weight="bold"
                      className="text-muted-foreground/70 group-hover/link:text-muted-foreground size-4 transition group-hover/link:translate-x-1"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
