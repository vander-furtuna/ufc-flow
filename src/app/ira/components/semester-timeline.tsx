'use client'

import { CaretDownIcon, ListBulletsIcon } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'

import { iraGrade } from '@/lib/academic-record/calculate-ira'
import { formatGrade, formatIra } from '@/lib/academic-record/insights'
import { cn } from '@/lib/utils'
import { capitalizeWords } from '@/utils/capitalize-words'
import { normalizeWords } from '@/utils/normalize-words'
import type {
  AcademicComponent,
  IraBreakdown,
  SemesterStats,
} from '@/types/academic-record'

const TREATMENT_LABEL: Record<AcademicComponent['treatment'], string> = {
  counted: '',
  'failed-attendance': 'Reprovado por falta · conta como 0',
  locked: 'Trancado · penaliza o IRA',
  'excluded-transfer': 'Aproveitamento · fora do IRA',
  'excluded-activity': 'Atividade · fora do IRA',
  'excluded-other': 'Fora do IRA',
  'in-progress': 'Em andamento',
}

export function filterSemesters(semesters: SemesterStats[], query: string) {
  const q = normalizeWords(query.trim())
  if (!q) return semesters
  return semesters
    .map((s) => ({
      ...s,
      components: s.components.filter(
        (c) =>
          normalizeWords(c.name).includes(q) ||
          normalizeWords(c.code).includes(q),
      ),
    }))
    .filter((s) => s.components.length > 0)
}

export function SemesterTimeline({
  breakdown,
  query,
}: {
  breakdown: IraBreakdown
  query: string
}) {
  const reduceMotion = useReducedMotion()
  const semesters = [...filterSemesters(breakdown.semesters, query)].reverse()
  const isSearching = query.trim().length > 0
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(breakdown.semesters.slice(-1).map((s) => s.period)),
  )

  const toggle = (period: string) =>
    setOpen((previous) => {
      const next = new Set(previous)
      if (next.has(period)) next.delete(period)
      else next.add(period)
      return next
    })

  return (
    <section className="flex flex-col gap-3">
      <header className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
            <ListBulletsIcon className="size-5" />
            Semestres
          </h2>
          <p className="text-muted-foreground text-xs">
            Do mais recente ao primeiro. Toque para ver as disciplinas.
          </p>
        </div>
      </header>

      {semesters.length === 0 && (
        <p className="text-muted-foreground bg-card/40 rounded-2xl border border-dashed p-6 text-center text-sm">
          Nenhuma disciplina com “{query}”.
        </p>
      )}

      <ul className="grid gap-3 lg:grid-cols-2">
        {semesters.map((semester, index) => {
          const isOpen = isSearching || open.has(semester.period)
          return (
            <motion.li
              key={semester.period}
              layout={!reduceMotion}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.04, 0.3) }}
              className="bg-card/40 border-border/60 h-fit overflow-hidden rounded-2xl border"
            >
              <button
                type="button"
                onClick={() => toggle(semester.period)}
                aria-expanded={isOpen}
                className="hover:bg-accent/50 flex w-full items-center gap-3 p-4 text-left transition-colors"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-foreground flex items-center gap-2 font-semibold">
                    {semester.period}
                    <span className="bg-accent text-muted-foreground rounded-full px-2 py-0.5 text-[10px] font-medium">
                      peso {semester.weight}
                    </span>
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {[
                      semester.approved > 0 &&
                        `${semester.approved} aprovada${semester.approved > 1 ? 's' : ''}`,
                      semester.failed > 0 &&
                        `${semester.failed} reprovada${semester.failed > 1 ? 's' : ''}`,
                      semester.locked > 0 &&
                        `${semester.locked} trancada${semester.locked > 1 ? 's' : ''}`,
                      semester.excluded > 0 &&
                        `${semester.excluded} fora do IRA`,
                      semester.inProgress > 0 &&
                        `${semester.inProgress} em andamento`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end">
                  <span className="text-muted-foreground text-[10px] tracking-wider uppercase">
                    Média
                  </span>
                  <span className="font-clash text-foreground text-xl font-semibold tabular-nums">
                    {formatGrade(semester.mean)}
                  </span>
                </div>
                <CaretDownIcon
                  className={cn(
                    'text-muted-foreground size-4 shrink-0 transition-transform',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.25 }}
                  >
                    <ul className="border-border/60 flex flex-col border-t px-2 py-2">
                      {semester.components.map((component, i) => (
                        <ComponentRow
                          key={`${component.code}-${i}`}
                          component={component}
                        />
                      ))}
                    </ul>
                    {semester.cumulativeIra !== null && (
                      <p className="text-muted-foreground border-border/60 border-t px-4 py-2.5 text-xs">
                        IRA acumulado ao fim do semestre:{' '}
                        <span className="text-foreground font-semibold tabular-nums">
                          {formatIra(semester.cumulativeIra)}
                        </span>
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}

function ComponentRow({ component }: { component: AcademicComponent }) {
  const grade = iraGrade(component)
  const isOut =
    component.treatment.startsWith('excluded') ||
    component.treatment === 'in-progress'
  const isFail = /REPROVAD/i.test(component.status)
  const note = TREATMENT_LABEL[component.treatment]

  return (
    <li className="flex items-center gap-3 rounded-xl px-2 py-2">
      <span
        aria-hidden
        className={cn(
          'size-2 shrink-0 rounded-full',
          isOut
            ? 'bg-muted-foreground/30'
            : component.treatment === 'locked'
              ? 'bg-floy-amber'
              : isFail
                ? 'bg-destructive'
                : 'bg-floy-green',
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            'text-foreground truncate text-sm',
            isOut && 'text-muted-foreground',
          )}
        >
          {capitalizeWords(component.name)}
        </span>
        <span className="text-muted-foreground truncate text-[11px]">
          {component.code} · {component.workload} h
          {note ? ` · ${note}` : isFail ? ' · Reprovado' : ''}
        </span>
      </div>
      <span
        className={cn(
          'text-foreground shrink-0 text-sm font-semibold tabular-nums',
          isOut && 'text-muted-foreground font-normal',
        )}
      >
        {component.treatment === 'locked'
          ? 'T'
          : formatGrade(grade ?? component.grade)}
      </span>
    </li>
  )
}
