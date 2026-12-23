'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { FloyMini } from '@/components/floy'
import { Button } from '@/components/ui/button'
import { isSameCourse } from '@/hooks/use-choose-curriculum'
import { useOwnCourse } from '@/hooks/use-own-course'
import { saveSlugToCookie } from '@/services/slug/save-slug'

type VisitingNoticeProps = {
  /** A grade aberta, como "/musica/2020-1" */
  path: string
  savedCoursePath?: string
}

/** Ao abrir a grade de outro curso, o Floy lembra que o do estudante não mudou */
export function VisitingNotice({ path, savedCoursePath }: VisitingNoticeProps) {
  const router = useRouter()
  const [isSaving, setIsSaving] = useState(false)

  const own = useOwnCourse(savedCoursePath)
  if (!own.path || !own.course || isSameCourse(path, own.path)) return null

  const makeOwnCourse = async () => {
    setIsSaving(true)
    try {
      await saveSlugToCookie(path)
      router.refresh()
    } catch (error) {
      console.error('Error saving slug to cookie:', error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <aside
      aria-label="Visitando outro curso"
      className="flex w-full flex-wrap items-center gap-x-3 gap-y-3 rounded-3xl border border-border bg-accent py-3 pr-4 pl-3.5"
    >
      <FloyMini state="ocioso" size={40} />
      <p className="flex-[1_1_12rem] text-sm leading-snug">
        Você está só visitando. Seu curso continua sendo {own.course.name}.
      </p>
      {/* O curso da matrícula só muda na Minha área */}
      {!own.isEnrolled && (
        <Button
          className="h-11 rounded-full px-4.5"
          disabled={isSaving}
          onClick={makeOwnCourse}
        >
          Usar como meu curso
        </Button>
      )}
    </aside>
  )
}
