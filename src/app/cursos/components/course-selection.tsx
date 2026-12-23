'use client'

import { useState } from 'react'

import { AppSearchBar } from '@/components/app-search-bar'
import { CourseLink } from '@/components/couse-link'
import { Header } from '@/components/header'
import { NoResultCard } from '@/components/no-result-card'
import { Line } from '@/components/title'
import { Button } from '@/components/ui/button'
import { COURSES_DATA } from '@/data/courses'
import { findCurriculumByPath } from '@/utils/find-curriculum-by-path'
import { searchCourses } from '@/utils/search-courses'

import { SavedCourseCard } from './saved-course-card'

/** A cidade só ajuda a escolher quando há cursos em mais de uma */
const HAS_MANY_CITIES =
  new Set(
    COURSES_DATA.flatMap(({ curriculumStructures }) =>
      curriculumStructures.map(({ city }) => city),
    ),
  ).size > 1

type CourseSelectionProps = {
  savedCoursePath?: string
}

export function CourseSelection({ savedCoursePath }: CourseSelectionProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const saved = findCurriculumByPath(savedCoursePath)
  const isSearching = searchQuery.trim() !== ''
  const filteredCourses = searchCourses(COURSES_DATA, searchQuery).filter(
    // O curso salvo já está no topo; na busca, ele volta para a lista
    (course) => isSearching || course.id !== saved?.course.id,
  )

  return (
    <main className="flex min-h-dvh w-full justify-center-safe px-6 pt-12 pb-32">
      <section className="flex w-full max-w-4xl flex-col gap-10">
        <Header />

        {saved && !isSearching && (
          <SavedCourseCard {...saved} savedCoursePath={savedCoursePath} />
        )}

        <article className="flex w-full flex-col gap-5">
          <div className="flex w-full items-center gap-3 sm:gap-6">
            <Line />
            <h1 className="font-clash text-foreground text-2xl font-semibold text-nowrap uppercase md:text-3xl">
              {isSearching
                ? 'Resultados'
                : saved
                  ? 'Outros cursos'
                  : 'Escolha um curso'}
            </h1>
            <Line />
          </div>
          {!saved && !isSearching && (
            <p className="text-muted-foreground -mt-2 text-center text-[15px] text-balance">
              Veja a grade inteira, o que cada disciplina exige e as turmas do
              semestre.
            </p>
          )}

          {filteredCourses.length > 0 ? (
            <div className="grid w-full grid-cols-1 gap-3 lg:grid-cols-2">
              {filteredCourses.map((course) => (
                <CourseLink
                  key={course.id}
                  course={course}
                  savedCoursePath={savedCoursePath}
                  showCity={HAS_MANY_CITIES}
                />
              ))}
            </div>
          ) : (
            <NoResultCard
              className="py-8"
              title={`Nenhum curso com “${searchQuery.trim()}”`}
              description="Confira a escrita. Se ele não aparecer na lista completa, ainda não chegou ao Flow."
              action={
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => setSearchQuery('')}
                >
                  Ver todos os cursos
                </Button>
              }
            />
          )}
        </article>
      </section>

      <div className="fixed bottom-8 left-0 z-50 flex w-full justify-center px-4">
        <AppSearchBar
          placeholder="Pesquisar curso"
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery('')}
          currentNavId="cursos"
          resultCount={filteredCourses.length}
        />
      </div>
      <div className="to-background pointer-events-none fixed bottom-0 z-49 h-12 w-full bg-linear-to-b from-transparent" />
    </main>
  )
}
