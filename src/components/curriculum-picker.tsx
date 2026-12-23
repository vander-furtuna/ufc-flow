'use client'

import { CaretRightIcon, CheckIcon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'

import { useChooseCurriculum } from '@/hooks/use-choose-curriculum'
import { cn } from '@/lib/utils'
import type { Course } from '@/types/course'
import { getEffectivePeriod } from '@/utils/curriculum-periods'
import { getSelectedGradient } from '@/utils/get-gradient-color'

import { getConnectedRadius } from './option-group'
import { OptionsPanel } from './options-panel'

type CurriculumPickerProps = {
  course: Course
  /** A grade aberta ou salva, em destaque na lista */
  currentSlug?: string
  savedCoursePath?: string
  align?: 'start' | 'end'
  trigger: ReactNode
}

/** Escolha entre as grades de um curso, com o período em que cada uma valeu */
export function CurriculumPicker({
  course,
  currentSlug,
  savedCoursePath,
  align = 'end',
  trigger,
}: CurriculumPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const chooseCurriculum = useChooseCurriculum(savedCoursePath)
  const { curriculumStructures } = course

  return (
    <OptionsPanel
      eyebrow={course.name}
      title="Qual é a sua grade?"
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      side="bottom"
      align={align}
      className="w-104"
      trigger={trigger}
    >
      <ul className="-mx-1 flex flex-col gap-1">
        {curriculumStructures.map((curriculum, index) => {
          const isSelected = curriculum.slug === currentSlug
          const Icon = isSelected ? CheckIcon : CaretRightIcon

          return (
            <li key={curriculum.id}>
              <button
                type="button"
                aria-current={isSelected || undefined}
                onClick={() => {
                  setIsOpen(false)
                  if (!isSelected) {
                    void chooseCurriculum(`/${course.slug}/${curriculum.slug}`)
                  }
                }}
                className={cn(
                  'bg-background dark:bg-accent focus-visible:ring-ring flex min-h-18 w-full items-center gap-3 border px-4.5 py-3 text-left outline-none focus-visible:ring-2',
                  isSelected &&
                    'border-transparent bg-origin-border text-[#020618]',
                )}
                style={
                  isSelected
                    ? { borderRadius: 36, background: getSelectedGradient() }
                    : {
                        borderRadius: getConnectedRadius(
                          index,
                          curriculumStructures.length,
                          1,
                        ),
                      }
                }
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2.5">
                    <strong className="font-clash text-xl leading-tight font-semibold">
                      {curriculum.period}
                    </strong>
                    {curriculum.isCurrent && (
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-xs font-semibold',
                          isSelected
                            ? 'bg-[#020618]/12'
                            : 'bg-primary text-primary-foreground',
                        )}
                      >
                        Vigente
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'text-sm',
                      !isSelected && 'text-muted-foreground',
                    )}
                  >
                    {getEffectivePeriod(curriculum, curriculumStructures) ??
                      (curriculum.isCurrent ? 'Grade atual' : 'Grade anterior')}
                  </span>
                </span>
                <Icon weight="bold" className="size-4.5 shrink-0" />
              </button>
            </li>
          )
        })}
      </ul>
      <p className="-mt-1 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
        Na dúvida, veja o campo <b className="font-semibold">Currículo</b> no
        seu histórico do SIGAA.
      </p>
    </OptionsPanel>
  )
}
