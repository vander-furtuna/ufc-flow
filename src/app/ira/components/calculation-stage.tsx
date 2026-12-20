'use client'

import { FastForwardIcon } from '@phosphor-icons/react'
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { useEffect, useMemo, useState } from 'react'

import { Floy } from '@/components/floy'
import { Glow } from '@/components/glow'
import {
  calculateIra,
  comparePeriods,
  iraFromTotals,
  iraGrade,
  periodWeight,
} from '@/lib/academic-record/calculate-ira'
import { formatGrade, formatIra } from '@/lib/academic-record/insights'
import { cn } from '@/lib/utils'
import { capitalizeWords } from '@/utils/capitalize-words'
import type { AcademicComponent, AcademicRecord } from '@/types/academic-record'
import { headlineIra } from '@/lib/academic-record/calculate-ira'

/** Duração total da passagem dos cards, qualquer que seja o tamanho do histórico. */
const TOTAL_MS = 6200
const MIN_STEP_MS = 120
const MAX_STEP_MS = 520
/** Quantos cards ficam visíveis ao mesmo tempo. */
const VISIBLE = 3

type Step = {
  component: AcademicComponent
  weight: number
  /** IRA acumulado depois deste card (`null` enquanto não há nota). */
  partialIra: number | null
}

function buildSteps(record: AcademicRecord): Step[] {
  const periods = [...new Set(record.components.map((c) => c.period))].sort(
    comparePeriods,
  )
  const totals = { weightedSum: 0, weightSum: 0, locked: 0, attempted: 0 }
  const steps: Step[] = []

  periods.forEach((period, index) => {
    const weight = periodWeight(index + 1)
    for (const component of record.components) {
      if (component.period !== period) continue
      if (component.treatment === 'locked') {
        totals.locked += component.workload
        totals.attempted += component.workload
      } else {
        const grade = iraGrade(component)
        if (grade !== null) {
          totals.weightedSum += weight * component.workload * grade
          totals.weightSum += weight * component.workload
          totals.attempted += component.workload
        }
      }
      steps.push({ component, weight, partialIra: iraFromTotals(totals) })
    }
  })
  return steps
}

const TREATMENT_BADGE: Record<
  AcademicComponent['treatment'],
  { label: string; className: string }
> = {
  counted: {
    label: 'entra no IRA',
    className: 'bg-floy-green/15 text-foreground',
  },
  'failed-attendance': {
    label: 'falta: nota 0',
    className: 'bg-destructive/15 text-foreground',
  },
  locked: { label: 'trancado', className: 'bg-floy-amber/20 text-foreground' },
  'excluded-transfer': {
    label: 'aproveitamento',
    className: 'bg-muted text-muted-foreground',
  },
  'excluded-activity': {
    label: 'atividade',
    className: 'bg-muted text-muted-foreground',
  },
  'excluded-other': {
    label: 'fora do IRA',
    className: 'bg-muted text-muted-foreground',
  },
  'in-progress': {
    label: 'em andamento',
    className: 'bg-floy-cyan/15 text-foreground',
  },
}

type CalculationStageProps = {
  record: AcademicRecord
  onDone: () => void
}

export function CalculationStage({ record, onDone }: CalculationStageProps) {
  const reduceMotion = useReducedMotion() ?? false
  const steps = useMemo(() => buildSteps(record), [record])
  // Para formados, o resultado é o IRA final do SIGAA (veja isGraduated).
  const finalIra = useMemo(
    () => headlineIra(record, calculateIra(record)),
    [record],
  )
  const stepMs = Math.min(
    MAX_STEP_MS,
    Math.max(MIN_STEP_MS, TOTAL_MS / Math.max(steps.length, 1)),
  )

  const [cursor, setCursor] = useState(0)
  const isFinished = cursor >= steps.length

  // Avança um card por vez; no fim, segura o resultado um instante.
  useEffect(() => {
    if (reduceMotion) {
      const timeout = setTimeout(onDone, 600)
      return () => clearTimeout(timeout)
    }
    if (isFinished) {
      const timeout = setTimeout(onDone, 1500)
      return () => clearTimeout(timeout)
    }
    const timeout = setTimeout(() => setCursor((c) => c + 1), stepMs)
    return () => clearTimeout(timeout)
  }, [cursor, isFinished, onDone, reduceMotion, stepMs])

  const current = steps[Math.min(cursor, steps.length - 1)]
  const visible = steps.slice(Math.max(0, cursor - VISIBLE + 1), cursor + 1)
  const shownIra = isFinished ? finalIra : (current?.partialIra ?? null)

  // Número do IRA parcial correndo até o valor do card da vez.
  const iraValue = useMotionValue(0)
  const iraText = useTransform(iraValue, (v) => formatIra(v, 4))
  useEffect(() => {
    if (shownIra === null) return
    const controls = animate(iraValue, shownIra, {
      duration: isFinished ? 0.9 : Math.max(0.12, stepMs / 1000),
      ease: 'easeOut',
    })
    return () => controls.stop()
  }, [shownIra, iraValue, isFinished, stepMs])

  const progress = steps.length === 0 ? 1 : Math.min(1, cursor / steps.length)

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={
        isFinished
          ? `Cálculo pronto. IRA: ${formatIra(finalIra)}`
          : 'Calculando seu IRA'
      }
      className="bg-background/85 fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden px-4 backdrop-blur-xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
    >
      <Glow
        colors={['#22d3ee', '#4ade80', '#fbbf24']}
        className="animate-slow-spin pointer-events-none absolute top-1/2 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 opacity-15 blur-3xl [animation-duration:18s]"
      />

      <div className="relative flex w-full max-w-md flex-col items-center gap-5">
        {/* Trilho do Floy: ele flutua de um lado para o outro enquanto pensa. */}
        <div className="relative h-28 w-full">
          <motion.div
            className="absolute top-0 -translate-x-1/2"
            initial={{ left: '50%' }}
            animate={
              isFinished || reduceMotion
                ? { left: '50%', y: 0, rotate: 0 }
                : {
                    left: ['50%', '86%', '14%', '50%'],
                    y: [0, -10, 4, -8, 0],
                    rotate: [0, 8, -8, 0],
                  }
            }
            transition={
              isFinished || reduceMotion
                ? { type: 'spring', stiffness: 160, damping: 16 }
                : { duration: 3.6, ease: 'easeInOut', repeat: Infinity }
            }
          >
            <Floy
              state={isFinished ? 'pronto' : 'pensando'}
              size={104}
              blurBackdrop={false}
              decorative
            />
          </motion.div>
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            {isFinished
              ? 'Seu próximo IRA'
              : current
                ? `Semestre ${current.component.period} · peso ${current.weight}`
                : 'Lendo disciplinas'}
          </p>
          <motion.p
            className="font-clash text-foreground text-5xl font-semibold tabular-nums sm:text-6xl"
            animate={isFinished ? { scale: [1, 1.12, 1] } : { scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            {shownIra === null ? '—' : <motion.span>{iraText}</motion.span>}
          </motion.p>
        </div>

        {/* Pilha de cards: entra embaixo, sobe e se dissolve no número. */}
        <div className="relative flex h-60 w-full flex-col items-center justify-end gap-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {!isFinished &&
              visible.map((step, index) => {
                const depth = visible.length - 1 - index
                return (
                  <SubjectCard
                    key={`${step.component.period}-${step.component.code}-${steps.indexOf(step)}`}
                    step={step}
                    depth={depth}
                  />
                )
              })}
          </AnimatePresence>

          <AnimatePresence>
            {isFinished && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute inset-x-0 top-6 flex flex-col items-center gap-2 text-center"
              >
                <p className="text-foreground text-lg font-semibold">
                  Pronto! Calculei {steps.length} componentes.
                </p>
                <p className="text-muted-foreground max-w-xs text-sm">
                  Montando seu painel de desempenho...
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex w-full flex-col gap-2">
          <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
            <motion.div
              className="h-full rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, var(--floy-cyan), var(--floy-green), var(--floy-amber))',
              }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ ease: 'easeOut', duration: 0.3 }}
            />
          </div>
          <div className="text-muted-foreground flex items-center justify-between text-xs tabular-nums">
            <span>
              {Math.min(cursor, steps.length)} de {steps.length} componentes
            </span>
            {!isFinished && (
              <button
                type="button"
                onClick={() => setCursor(steps.length)}
                className="hover:text-foreground flex items-center gap-1 transition-colors"
              >
                <FastForwardIcon className="size-3.5" />
                Pular
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function SubjectCard({ step, depth }: { step: Step; depth: number }) {
  const { component } = step
  const badge = TREATMENT_BADGE[component.treatment]
  const grade = iraGrade(component)
  const isOut =
    component.treatment.startsWith('excluded') ||
    component.treatment === 'in-progress'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 48, scale: 0.92, filter: 'blur(6px)' }}
      animate={{
        opacity: depth === 0 ? 1 : depth === 1 ? 0.6 : 0.3,
        y: 0,
        scale: 1 - depth * 0.05,
        filter: 'blur(0px)',
      }}
      exit={{
        opacity: 0,
        y: -36,
        scale: 0.8,
        filter: 'blur(8px)',
        transition: { duration: 0.3 },
      }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className={cn(
        'bg-background/80 border-border flex w-full items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md',
        isOut && 'border-dashed',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground font-mono text-[11px]">
            {component.code}
          </span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[10px] font-medium',
              badge.className,
            )}
          >
            {badge.label}
          </span>
        </div>
        <p
          className={cn(
            'text-foreground truncate text-sm font-medium',
            isOut && 'text-muted-foreground line-through decoration-1',
          )}
        >
          {capitalizeWords(component.name)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className="font-clash text-foreground text-xl font-semibold tabular-nums">
          {component.treatment === 'locked'
            ? 'T'
            : formatGrade(grade ?? component.grade)}
        </span>
        <span className="text-muted-foreground text-[10px] tabular-nums">
          {component.workload} h × peso {step.weight}
        </span>
      </div>
    </motion.div>
  )
}
