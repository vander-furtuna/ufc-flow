'use client'

import { NoResultCard } from '@/components/no-result-card'

import { useCourse } from '@/contexts/course'
import { groupByAlias, useTools } from '@/contexts/tools'
import { MapFloyTip } from './map-floy-tip'
import { BranchView } from './subject-views/branch-view'
import { DurationView } from './subject-views/duration-view'
import { MapView } from './subject-views/map/map-view'
import { SemesterView } from './subject-views/semester-view'
import { ListIcon, MapTrifoldIcon } from '@phosphor-icons/react'
import { Tools } from '@/components/tools/tools'
import { useOfferedSubjects } from '@/hooks/use-offered-subjects'
import { useRef } from 'react'

export function SubjectDiagram() {
  const { filteredSubjects, selectedCurriculum } = useCourse()
  const { groupBy, selectGroupBy } = useTools()
  // Com a disponibilidade, os filtros podem não deixar nenhuma
  const offeredSubjects = useOfferedSubjects(filteredSubjects)
  const articleRef = useRef<HTMLElement>(null)

  const showMap = () => {
    selectGroupBy('map')
    articleRef.current?.scrollIntoView()
  }

  return (
    <article
      ref={articleRef}
      className="flex w-full scroll-mt-4 flex-col items-center justify-start gap-2"
    >
      <div className="flex w-full items-center justify-between gap-2 py-2">
        <div className="flex items-center gap-1">
          {groupBy === 'map' ? (
            <MapTrifoldIcon
              weight="bold"
              className="size-5 text-muted-foreground"
            />
          ) : (
            <ListIcon weight="bold" className="size-5 text-muted-foreground" />
          )}
          <strong className="font-clash text-xl font-medium">
            {groupByAlias(groupBy)}
          </strong>
        </div>

        <Tools />
      </div>

      {offeredSubjects?.length ? (
        <div className="flex w-full flex-col items-center justify-start gap-8">
          {groupBy === 'semester' && <SemesterView />}
          {groupBy === 'map' && selectedCurriculum && (
            // A chave zera a disciplina e a trilha abertas ao trocar de grade
            <MapView
              key={selectedCurriculum.id}
              curriculum={selectedCurriculum}
            />
          )}
          {groupBy === 'branch' && <BranchView />}
          {groupBy === 'duration' && <DurationView />}
        </div>
      ) : (
        <div className="center size-full">
          <NoResultCard />
        </div>
      )}

      <MapFloyTip isMapOpen={groupBy === 'map'} onShowMap={showMap} />
    </article>
  )
}
