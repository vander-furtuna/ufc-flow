import { useState } from 'react'

import { Line, SemesterTitle } from '@/components/title'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Subject } from '@/types/course'
import { capitalizeWords } from '@/utils/capitalize-words'
import type { MapLane } from '@/utils/curriculum-map'
import { isElective } from '@/utils/subject-groups'

import { SubjectCardSmall } from '../../subject-card-small'
import type { MapState } from './map-view'

/** Optativas à mostra por semestre com a trilha recolhida */
const FOLDED_SIZE = 3

/** No desktop, um semestre por coluna e uma vertente por faixa */
export function MapBoard({
  map,
  getVisible,
  focused,
  requires,
  unlocks,
  focus,
  openDetails,
  getCardProps,
}: MapState) {
  const [openLanes, setOpenLanes] = useState<string[]>([])

  const columns = {
    gridTemplateColumns: `repeat(${map.columns.length}, minmax(0, 1fr))`,
  }
  const linked = new Set([focused, ...requires, ...unlocks])

  // Recolhida, a trilha mostra todas as obrigatórias, as optativas ligadas à
  // disciplina em foco e outras até completar o limite
  const fold = (cell: Subject[]) => {
    const kept = cell.filter((s) => !isElective(s) || linked.has(s))
    const others = cell.filter((s) => !kept.includes(s))
    const room = Math.max(0, FOLDED_SIZE - kept.length)
    const shown = new Set([...kept, ...others.slice(0, room)])
    return cell.filter((s) => shown.has(s))
  }

  const toggleLane = (key: string) =>
    setOpenLanes((open) =>
      open.includes(key) ? open.filter((k) => k !== key) : [...open, key],
    )

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="bg-background sticky top-0 z-20 -mx-1 flex flex-col gap-3 px-1 pt-3 pb-2">
        <div aria-live="polite" className="flex min-h-11 items-center gap-2">
          {focused ? (
            <>
              <strong className="font-clash min-w-0 truncate text-lg font-semibold">
                {capitalizeWords(focused.name)}
              </strong>
              <span className="text-muted-foreground mr-auto shrink-0 text-sm">
                {focused.code} · {focused.duration} h
              </span>
              {[
                {
                  label: requires.length
                    ? `Exige ${requires.length}`
                    : 'Não exige nenhuma',
                  marker: 'border-foreground',
                },
                {
                  label: unlocks.length
                    ? `Libera ${unlocks.length}`
                    : 'Não libera nenhuma',
                  marker: 'border-muted-foreground border-dashed',
                },
              ].map(({ label, marker }) => (
                <span
                  key={marker}
                  className="bg-accent border-border flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium"
                >
                  <span
                    aria-hidden="true"
                    className={cn('h-3 w-4 rounded-[4px] border-2', marker)}
                  />
                  {label}
                </span>
              ))}
              <Button size="sm" className="ml-2" onClick={openDetails}>
                Detalhes
              </Button>
              <Button size="sm" variant="outline" onClick={() => focus(null)}>
                Limpar
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">
              Clique em uma disciplina para ver o que ela exige e o que ela
              libera.
            </p>
          )}
        </div>

        <div className="grid gap-2" style={columns}>
          {map.columns.map(({ semester, label, hours }) => (
            <div key={semester} className="flex flex-col text-center">
              <strong className="font-clash text-foreground/90 text-lg leading-tight">
                {label}
              </strong>
              <span className="text-muted-foreground text-xs">
                {hours > 0 ? `${hours} h obrig.` : '\u00a0'}
              </span>
              <Line className="mt-1.5" />
            </div>
          ))}
        </div>
      </div>

      {map.lanes.map((lane) => {
        const cells = lane.cells.map(getVisible)
        if (cells.every((cell) => cell.length === 0)) return null

        const isOpen = openLanes.includes(lane.key)
        const canFold = cells.some((cell) => fold(cell).length < cell.length)

        return (
          <section
            key={lane.key}
            aria-label={lane.title}
            className="flex flex-col gap-4"
          >
            {/* As fases já têm título próprio */}
            {lane.phases.length === 0 && (
              <div className="flex min-h-9 items-center gap-4">
                <SemesterTitle
                  side="left"
                  size="md"
                  color={lane.color}
                  className="flex-1 uppercase"
                >
                  {lane.title}
                  <span className="text-muted-foreground ml-2 font-sans text-sm font-normal normal-case">
                    {describeLane(lane)}
                  </span>
                </SemesterTitle>
                {(canFold || isOpen) && (
                  <Button
                    size="sm"
                    variant="outline"
                    aria-expanded={isOpen}
                    onClick={() => toggleLane(lane.key)}
                  >
                    {isOpen ? 'Mostrar menos' : 'Mostrar todas'}
                  </Button>
                )}
              </div>
            )}

            <div className="grid items-start gap-2" style={columns}>
              {lane.phases.map(({ id, name, color, start, end }) => (
                <SemesterTitle
                  key={id}
                  size="sm"
                  color={color}
                  className="mb-1 self-center"
                  style={{ gridColumn: `${start + 1} / ${end + 2}` }}
                >
                  {name}
                </SemesterTitle>
              ))}
              {cells.map((cell, index) => {
                const shown = isOpen ? cell : fold(cell)
                return (
                  <div
                    key={map.columns[index]!.semester}
                    className="flex min-w-0 flex-col items-center gap-2"
                  >
                    {shown.map((subject, position) => {
                      const cardProps = getCardProps(subject)
                      return (
                        <SubjectCardSmall
                          {...cardProps}
                          key={subject.code}
                          id={subject.slug}
                          subject={subject}
                          childIndex={position}
                          className={cn(
                            'before:bg-card dark:before:bg-card px-1.5',
                            cardProps.className,
                          )}
                        />
                      )
                    })}
                    {shown.length < cell.length && (
                      <span className="text-muted-foreground text-xs">
                        +{cell.length - shown.length}
                      </span>
                    )}
                    {lane.notes[index] && (
                      <p className="text-muted-foreground text-center text-xs text-balance">
                        {lane.notes[index]}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function describeLane({ mandatoryCount, electiveCount }: MapLane) {
  const count = (value: number, one: string, many: string) =>
    value > 0 && `${value} ${value === 1 ? one : many}`
  return [
    count(mandatoryCount, 'obrigatória', 'obrigatórias'),
    count(electiveCount, 'optativa', 'optativas'),
  ]
    .filter(Boolean)
    .join(' e ')
}
