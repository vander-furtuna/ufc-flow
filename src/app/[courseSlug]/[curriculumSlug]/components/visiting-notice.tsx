'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { FloyMini } from '@/components/floy'
import { Button } from '@/components/ui/button'
import { isSameCourse } from '@/hooks/use-choose-curriculum'
import { saveSlugToCookie } from '@/services/slug/save-slug'
import { findCurriculumByPath } from '@/utils/find-curriculum-by-path'

type VisitingNoticeProps = {
  /** A grade aberta, como "/musica/2020-1" */
  path: string
  savedCoursePath?: string
}

/** Ao abrir a grade de outro curso, o Floy lembra que o do estudante não mudou */
export function VisitingNotice({ path, savedCoursePath }: VisitingNoticeProps) {
  const { refresh } = useRouter()
  const [isSaving, setIsSaving] = useState(false)

  const saved = findCurriculumByPath(savedCoursePath)
  if (!saved || !savedCoursePath || isSameCourse(path, savedCoursePath)) {
    return null
  }

  const makeOwnCourse = async () => {
    setIsSaving(true)
    try {
      await saveSlugToCookie(path)
      refresh()
    } catch (error) {
      console.error('Error saving slug to cookie:', error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <aside
      aria-label="Visitando outro curso"
      className="bg-accent border-border flex w-full flex-wrap items-center gap-x-3 gap-y-3 rounded-3xl border py-3 pr-4 pl-3.5"
    >
      <FloyMini state="ocioso" size={40} />
      <p className="flex-[1_1_12rem] text-sm leading-snug">
        Você está só visitando. Seu curso continua sendo {saved.course.name}.
      </p>
      <Button
        className="h-11 rounded-full px-4.5"
        disabled={isSaving}
        onClick={makeOwnCourse}
      >
        Usar como meu curso
      </Button>
    </aside>
  )
}
