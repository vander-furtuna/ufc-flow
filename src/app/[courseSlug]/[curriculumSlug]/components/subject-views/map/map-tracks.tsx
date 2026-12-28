import { XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { SemesterTitle } from '@/components/title'
import { Button } from '@/components/ui/button'
import { useCourse } from '@/contexts/course'
import { cn } from '@/lib/utils'
import type { Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'
import { getGradientColor } from '@/utils/get-gradient-color'
import {
  getShownTrack,
  LOOSE_TRACK,
  type MapColumn,
  type MapLane,
} from '@/utils/curriculum-map'

import { SectionTitle } from '../../sidebar/section-title'
import { SubjectCardSmall } from '../../subject-card-small'
import { SubjectViewBase } from '../subject-view-base'
import type { MapState } from './map-view'

/** No celular, uma trilha por vez, com a miniatura do curso como menu */
export function MapTracks({
  map,
  getVisible,
  focused,
  requires,
  unlocks,
  focus,
  openDetails,
  getCardProps,
}: MapState) {
  const { selectedSubject } = useCourse()
  const menuRef = useRef<HTMLElement>(null)
  const [chosenTrack, setChosenTrack] = useState(
    map.lanes[0]?.key ?? LOOSE_TRACK,
  )
  const trackKey = getShownTrack(map, chosenTrack, getVisible)

  const lane = map.lanes.find(({ key }) => key === trackKey)
  const looseCount = getVisible(map.loose.flatMap((g) => g.subjects)).length
  const linked = new Set([focused, ...requires, ...unlocks])
  const grid = {
    gridTemplateColumns: `7.25rem repeat(${map.columns.length}, minmax(0, 1fr))`,
  }

  useEffect(() => {
    if (!focused) return
    // Traz a disciplina escolhida para cima da folha
    document
      .getElementById(focused.slug)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [focused, trackKey])

  useEffect(() => {
    if (!focused) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') focus(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [focused, focus])

  const openTrack = (key: string) => {
    setChosenTrack(key)
    focus(null)
  }

  const goTo = (subject: Subject) => {
    const isIn = ({ cells }: MapLane) => cells.flat().includes(subject)
    if (!lane || !isIn(lane)) {
      setChosenTrack(map.lanes.find(isIn)?.key ?? LOOSE_TRACK)
    }
    focus(subject)
  }

  const getTrackCardProps = (subject: Subject) => {
    const cardProps = getCardProps(subject)
    return {
      ...cardProps,
      className: cn('scroll-mt-20 scroll-mb-115', cardProps.className),
    }
  }

  const rowClassName = (key: string) =>
    cn(
      'min-h-11 w-full items-center gap-x-[3px] rounded-md border border-transparent px-2 py-1 text-left text-[13px] font-medium disabled:text-muted-foreground',
      key === trackKey && 'border-border bg-accent',
    )

  return (
    <div className="flex w-full flex-col">
      <nav
        ref={menuRef}
        aria-label="Trilhas do curso"
        className="-mx-2 flex scroll-mt-4 flex-col gap-0.5"
      >
        <div
          aria-hidden="true"
          className="text-muted-foreground grid gap-x-[3px] px-[9px] text-center text-xs"
          style={grid}
        >
          <span />
          {map.columns.map((column) => (
            <span key={column.semester}>{shortLabel(column)}</span>
          ))}
        </div>

        {map.lanes.map(({ key, title, color, phases, cells }) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === trackKey}
            // Sem nada para mostrar com os filtros de agora
            disabled={getVisible(cells.flat()).length === 0}
            onClick={() => openTrack(key)}
            className={cn('grid', rowClassName(key))}
            style={grid}
          >
            <span className="line-clamp-2 pr-1 leading-tight">{title}</span>
            {cells.map((cell, index) => {
              const count = getVisible(cell).length
              const barColor =
                phases.find(({ start, end }) => index >= start && index <= end)
                  ?.color ?? color
              return (
                <span
                  key={map.columns[index]!.semester}
                  aria-hidden="true"
                  className={cn(
                    'rounded-full transition-opacity',
                    count === 0 && 'bg-foreground/10',
                    focused && !cell.some((s) => linked.has(s)) && 'opacity-25',
                  )}
                  style={
                    count > 0 && barColor
                      ? {
                          height: 8 + Math.min(count, 8) * 2,
                          borderRadius: 6,
                          background: getGradientColor(barColor),
                        }
                      : { height: 2 }
                  }
                />
              )
            })}
          </button>
        ))}

        {looseCount > 0 && (
          <button
            type="button"
            aria-pressed={trackKey === LOOSE_TRACK}
            onClick={() => openTrack(LOOSE_TRACK)}
            className={cn('flex justify-between', rowClassName(LOOSE_TRACK))}
          >
            Sem semestre definido
            <span className="text-muted-foreground font-normal">
              {looseCount} {looseCount === 1 ? 'disciplina' : 'disciplinas'}
            </span>
          </button>
        )}
      </nav>

      <div className="bg-background sticky top-0 z-20 -mx-6 flex items-center gap-4 px-6 py-2.5">
        <SemesterTitle
          side="left"
          size="md"
          color={lane?.color}
          className="min-w-0 flex-1"
        >
          {lane?.title ?? 'Sem semestre definido'}
        </SemesterTitle>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => menuRef.current?.scrollIntoView()}
        >
          Trocar
        </Button>
      </div>

      <div className="flex flex-col gap-8 pt-3">
        {lane
          ? lane.cells.map((cell, index) => {
              const column = map.columns[index]!
              const phase = lane.phases.find(
                ({ start, end }) => index >= start && index <= end,
              )
              return (
                <SubjectViewBase
                  key={`${lane.key}-${column.semester}`}
                  title={`${column.label} período`}
                  description={
                    [phase?.name, lane.notes[index]]
                      .filter(Boolean)
                      .join('. ') || undefined
                  }
                  subjects={getVisible(cell)}
                  getCardProps={getTrackCardProps}
                />
              )
            })
          : map.loose.map(({ key, title, subjects }) => (
              <SubjectViewBase
                key={key}
                title={title}
                subjects={getVisible(subjects)}
                getCardProps={getTrackCardProps}
              />
            ))}
      </div>

      {focused &&
        !selectedSubject &&
        getVisible([focused]).length > 0 &&
        // Fora da seção da página, que é um `@container` e em alguns
        // navegadores prende os elementos fixos
        createPortal(
          <section
            aria-label="Disciplina escolhida"
            className="bg-background fixed inset-x-0 bottom-0 z-60 flex flex-col gap-4 rounded-t-xl border-t px-6 pt-4 pb-5 shadow-lg"
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <strong className="font-clash block text-lg leading-tight font-semibold">
                  {capitalizeWords(focused.name)}
                </strong>
                <span className="text-muted-foreground text-sm">
                  {focused.code} · {focused.duration} h
                </span>
              </div>
              <Button
                size="icon"
                variant="outline"
                className="size-11 shrink-0"
                aria-label="Fechar"
                onClick={() => focus(null)}
              >
                <XIcon weight="bold" className="size-4" />
              </Button>
            </div>

            {[
              {
                title: 'Exige',
                empty: 'Não exige nenhuma',
                subjects: requires,
              },
              {
                title: 'Libera',
                empty: 'Não libera nenhuma',
                subjects: unlocks,
              },
            ].map(({ title, empty, subjects }) => (
              <div key={title} className="flex flex-col gap-2">
                <SectionTitle side="left">
                  {subjects.length > 0 ? `${title} ${subjects.length}` : empty}
                </SectionTitle>
                {subjects.length > 0 && (
                  <div className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 py-1">
                    {subjects.map((subject, index) => (
                      <SubjectCardSmall
                        key={`${focused.code}-${subject.code}`}
                        subject={subject}
                        // Os internatos exigem mais de 50: só anima as primeiras
                        childIndex={Math.min(index, 4)}
                        onSelect={() => goTo(subject)}
                        className="w-36"
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}

            <Button className="h-11 shrink-0" onClick={openDetails}>
              Detalhes
            </Button>
          </section>,
          document.body,
        )}
    </div>
  )
}

/** "9º ao 12º" vira "9+" na miniatura */
function shortLabel({ semester, label }: MapColumn) {
  return label.includes(' ao ') ? `${Number.parseInt(label)}+` : semester
}
