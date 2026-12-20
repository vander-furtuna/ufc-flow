'use client'

import { TargetIcon } from '@phosphor-icons/react'
import { useState } from 'react'

import { FloyMini, type FloyState } from '@/components/floy'
import {
  MAX_PERIOD_WEIGHT,
  periodWeight,
  projectIra,
  requiredMean,
} from '@/lib/academic-record/calculate-ira'
import { formatGrade, formatIra } from '@/lib/academic-record/insights'
import type { IraBreakdown } from '@/types/academic-record'

import { CountUp } from './count-up'

const WORKLOAD_STEPS = [192, 256, 320, 384, 448, 512]

/** Quanto preciso tirar no próximo semestre para chegar ao IRA que eu quero? */
export function IraSimulator({ breakdown }: { breakdown: IraBreakdown }) {
  const current = breakdown.ira ?? 0
  const [target, setTarget] = useState(() =>
    Math.min(10, Math.ceil((current + 0.15) * 10) / 10),
  )
  const [workload, setWorkload] = useState(384)

  const needed = requiredMean(breakdown, workload, target)
  const nextWeight = periodWeight(
    breakdown.semesters.filter((s) => s.cumulativeIra !== null).length + 1,
  )
  const best = projectIra(breakdown, { workload, mean: 10 }) ?? current
  const isImpossible = needed > 10.0001
  const isTrivial = needed <= 0

  const floyState: FloyState = isImpossible
    ? 'ops'
    : needed >= 9
      ? 'pensando'
      : 'pronto'

  return (
    <section className="bg-card/40 border-border/60 flex flex-col gap-4 rounded-3xl border p-4 sm:p-5">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
          <TargetIcon className="size-5" />
          Simular uma meta
        </h2>
        <p className="text-muted-foreground text-xs">
          Próximo semestre entra com peso {nextWeight}
          {nextWeight === MAX_PERIOD_WEIGHT && ' (o máximo)'}.
        </p>
      </header>

      <label className="flex flex-col gap-2">
        <span className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">IRA que eu quero</span>
          <span className="text-foreground font-semibold tabular-nums">
            {formatIra(target, 2)}
          </span>
        </span>
        <input
          type="range"
          min={Math.max(0, Math.floor(current) - 1)}
          max={10}
          step={0.05}
          value={target}
          onChange={(event) => setTarget(Number(event.target.value))}
          className="accent-foreground w-full"
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-muted-foreground text-sm">
          Carga horária do semestre
        </span>
        <div className="flex flex-wrap gap-1.5">
          {WORKLOAD_STEPS.map((hours) => (
            <button
              key={hours}
              type="button"
              aria-pressed={workload === hours}
              onClick={() => setWorkload(hours)}
              className="border-border text-muted-foreground hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors"
            >
              {hours} h
            </button>
          ))}
        </div>
      </div>

      <div className="bg-background/70 border-border/70 flex items-center gap-3 rounded-2xl border p-3">
        <FloyMini state={floyState} size={40} />
        <div className="flex min-w-0 flex-col">
          {isImpossible ? (
            <>
              <p className="text-foreground text-sm font-semibold">
                Não dá em um semestre só
              </p>
              <p className="text-muted-foreground text-xs">
                Mesmo com 10 em tudo, o IRA chegaria a {formatIra(best, 2)}.
                Tente uma meta menor ou mais horas.
              </p>
            </>
          ) : isTrivial ? (
            <>
              <p className="text-foreground text-sm font-semibold">
                Meta garantida
              </p>
              <p className="text-muted-foreground text-xs">
                Seu IRA já está acima disso, desde que não haja trancamentos.
              </p>
            </>
          ) : (
            <>
              <p className="text-muted-foreground text-xs">
                Você precisa de média
              </p>
              <p className="font-clash text-foreground text-2xl font-semibold tabular-nums">
                <CountUp
                  value={needed}
                  format={(v) => formatGrade(Math.round(v * 100) / 100)}
                  duration={0.5}
                />
              </p>
              <p className="text-muted-foreground text-xs">
                em {workload} h, sem trancar nada.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
