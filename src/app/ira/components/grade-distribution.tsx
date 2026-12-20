'use client'

import { ChartBarHorizontalIcon } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'

import { iraGrade } from '@/lib/academic-record/calculate-ira'
import {
  countedComponents,
  formatGrade,
  gradeDistribution,
} from '@/lib/academic-record/insights'
import { capitalizeWords } from '@/utils/capitalize-words'
import type { AcademicRecord } from '@/types/academic-record'

import { SERIES } from './ira-evolution-chart'

export function GradeDistribution({ record }: { record: AcademicRecord }) {
  const reduceMotion = useReducedMotion()
  const counted = countedComponents(record)
  const bands = gradeDistribution(counted)
  const max = Math.max(1, ...bands.map((b) => b.count))

  const sorted = [...counted].sort(
    (a, b) =>
      (iraGrade(b) ?? 0) - (iraGrade(a) ?? 0) || b.workload - a.workload,
  )
  const top = sorted.slice(0, 3)
  const bottom = sorted.length > 5 ? sorted.slice(-2).reverse() : []

  return (
    <section className="bg-card/40 border-border/60 flex min-w-0 flex-col gap-4 rounded-3xl border p-4 sm:p-5">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
          <ChartBarHorizontalIcon className="size-5" />
          Distribuição das notas
        </h2>
        <p className="text-muted-foreground text-xs">
          {counted.length} disciplinas que entram no IRA
        </p>
      </header>

      <ul className="flex flex-col gap-2.5">
        {bands.map((band, index) => (
          <li key={band.id} className="flex items-center gap-3 text-xs">
            <span className="text-muted-foreground w-20 shrink-0 whitespace-nowrap tabular-nums">
              {band.label}
            </span>
            <div className="relative h-5 min-w-0 flex-1">
              <motion.div
                className="absolute inset-y-0 left-0 rounded-r-[4px]"
                style={{ background: SERIES.ira }}
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${(band.count / max) * 100}%` }}
                transition={{
                  duration: 0.8,
                  delay: 0.15 + index * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </div>
            <span className="text-foreground w-6 shrink-0 text-right font-semibold tabular-nums">
              {band.count}
            </span>
          </li>
        ))}
      </ul>

      <div className="border-border/60 flex flex-col gap-2 border-t pt-3">
        <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          Destaques
        </p>
        <ul className="flex flex-col gap-1.5">
          {top.map((c) => (
            <SubjectLine
              key={`${c.period}-${c.code}`}
              name={c.name}
              period={c.period}
              grade={iraGrade(c)}
            />
          ))}
        </ul>
        {bottom.length > 0 && (
          <>
            <p className="text-muted-foreground pt-1 text-xs font-medium tracking-wider uppercase">
              Onde dá para crescer
            </p>
            <ul className="flex flex-col gap-1.5">
              {bottom.map((c) => (
                <SubjectLine
                  key={`${c.period}-${c.code}`}
                  name={c.name}
                  period={c.period}
                  grade={iraGrade(c)}
                />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}

function SubjectLine({
  name,
  period,
  grade,
}: {
  name: string
  period: string
  grade: number | null
}) {
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span className="text-foreground min-w-0 truncate">
        {capitalizeWords(name)}
        <span className="text-muted-foreground ml-1.5 text-xs">{period}</span>
      </span>
      <span className="text-foreground font-semibold tabular-nums">
        {formatGrade(grade)}
      </span>
    </li>
  )
}
