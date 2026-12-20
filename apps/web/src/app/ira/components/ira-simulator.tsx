'use client'

import { TargetIcon, TrendUpIcon } from '@phosphor-icons/react'
import { useState } from 'react'

import { FloyMini, type FloyState } from '@/components/floy'
import { Slider } from '@/components/ui/slider'
import {
  MAX_PERIOD_WEIGHT,
  periodWeight,
  projectIra,
  requiredMean,
} from '@ufc-flow/academic-core'
import { formatGrade, formatIra } from '@/lib/ira/insights'
import type { IraBreakdown } from '@ufc-flow/academic-core'

import { CountUp } from './count-up'

const WORKLOAD_MIN = 192
const WORKLOAD_MAX = 512
const WORKLOAD_STEP = 64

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
    <section className="flex flex-col gap-4 rounded-3xl border border-border/60 bg-card/40 p-4 sm:p-5">
      <header className="flex flex-col gap-0.5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <TargetIcon className="size-5" />
          Simular uma meta
        </h2>
        <p className="text-xs text-muted-foreground">
          Próximo semestre entra com peso {nextWeight}
          {nextWeight === MAX_PERIOD_WEIGHT && ' (o máximo)'}.
        </p>
      </header>

      <div className="flex flex-col gap-1">
        <span className="flex items-center justify-between text-sm">
          <span id="ira-target-label" className="text-muted-foreground">
            IRA que eu quero
          </span>
          <span className="font-semibold text-foreground tabular-nums">
            {formatIra(target, 2)}
          </span>
        </span>
        <Slider
          aria-labelledby="ira-target-label"
          size="m"
          icon={TrendUpIcon}
          min={Math.max(0, Math.floor(current) - 1)}
          max={10}
          step={0.05}
          value={target}
          onValueChange={setTarget}
          formatValue={(v) => formatIra(v, 2)}
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="flex items-center justify-between text-sm">
          <span id="ira-workload-label" className="text-muted-foreground">
            Carga horária do semestre
          </span>
          <span className="font-semibold text-foreground tabular-nums">
            {workload} h
          </span>
        </span>
        <Slider
          aria-labelledby="ira-workload-label"
          min={WORKLOAD_MIN}
          max={WORKLOAD_MAX}
          step={WORKLOAD_STEP}
          showStops
          value={workload}
          onValueChange={setWorkload}
          formatValue={(v) => `${v} h`}
        />
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/70 p-3">
        <FloyMini state={floyState} size={40} />
        <div className="flex min-w-0 flex-col">
          {isImpossible ? (
            <>
              <p className="text-sm font-semibold text-foreground">
                Não dá em um semestre só
              </p>
              <p className="text-xs text-muted-foreground">
                Mesmo com 10 em tudo, o IRA chegaria a {formatIra(best, 2)}.
                Tente uma meta menor ou mais horas.
              </p>
            </>
          ) : isTrivial ? (
            <>
              <p className="text-sm font-semibold text-foreground">
                Meta garantida
              </p>
              <p className="text-xs text-muted-foreground">
                Seu IRA já está acima disso, desde que não haja trancamentos.
              </p>
            </>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                Você precisa de média
              </p>
              <p className="font-clash text-2xl font-semibold text-foreground tabular-nums">
                <CountUp
                  value={needed}
                  format={(v) => formatGrade(Math.round(v * 100) / 100)}
                  duration={0.5}
                />
              </p>
              <p className="text-xs text-muted-foreground">
                em {workload} h, sem trancar nada.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
