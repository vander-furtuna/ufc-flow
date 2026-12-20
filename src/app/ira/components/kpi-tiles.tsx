'use client'

import {
  CheckCircleIcon,
  FlagCheckeredIcon,
  PauseCircleIcon,
  XCircleIcon,
  type Icon,
} from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'

import { countedComponents } from '@/lib/academic-record/insights'
import type { AcademicRecord, IraBreakdown } from '@/types/academic-record'

import { CountUp } from './count-up'
import { isGraduated } from '@/lib/academic-record/calculate-ira'

type Tile = {
  id: string
  icon: Icon
  label: string
  value: number
  format: (v: number) => string
  hint: string
  progress?: number
}

export function KpiTiles({
  record,
  breakdown,
}: {
  record: AcademicRecord
  breakdown: IraBreakdown
}) {
  const reduceMotion = useReducedMotion()
  const counted = countedComponents(record)
  const approved = counted.filter((c) => /APROVAD/i.test(c.status)).length
  const failed = counted.filter((c) => /REPROVAD/i.test(c.status))
  const byAttendance = failed.filter(
    (c) => c.treatment === 'failed-attendance',
  ).length
  const locked = record.components.filter((c) => c.treatment === 'locked')
  // O histórico de quem colou grau não mostra reprovações nem trancamentos.
  const graduated = isGraduated(record)

  const total = record.totalWorkload
  // Quem cursou mais que o exigido (optativas a mais) fica em 100%.
  const done = total
    ? Math.min(1, total.completed / Math.max(total.required, 1))
    : null

  const tiles: Tile[] = [
    ...(total && done !== null
      ? [
          {
            id: 'progress',
            icon: FlagCheckeredIcon,
            label: 'Curso concluído',
            value: done * 100,
            format: (v: number) => `${Math.round(v)}%`,
            hint: `${total.completed} de ${total.required} h`,
            progress: done,
          },
        ]
      : []),
    {
      id: 'approved',
      icon: CheckCircleIcon,
      label: 'Aprovações',
      value: approved,
      format: (v) => String(Math.round(v)),
      hint: `de ${counted.length} que contam no IRA`,
    },
    {
      id: 'failed',
      icon: XCircleIcon,
      label: 'Reprovações',
      value: failed.length,
      format: (v) => (graduated ? '—' : String(Math.round(v))),
      hint: graduated
        ? 'não aparecem no histórico de formado'
        : failed.length === 0
          ? 'nenhuma até aqui'
          : byAttendance > 0
            ? `${byAttendance} por falta`
            : 'todas por nota',
    },
    {
      id: 'locked',
      icon: PauseCircleIcon,
      label: 'Trancamentos',
      value: locked.length,
      format: (v) => String(Math.round(v)),
      hint:
        locked.length === 0
          ? 'sem penalidade'
          : `${breakdown.lockedWorkload} h · fator ${breakdown.lockPenaltyFactor.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}`,
    },
  ]

  return (
    <section
      aria-label="Resumo do desempenho"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {tiles.map((tile, index) => (
        <motion.div
          key={tile.id}
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 + index * 0.06 }}
          className="bg-card/40 border-border/60 flex flex-col gap-2 rounded-2xl border p-4"
        >
          <div className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
            <tile.icon className="size-4" />
            {tile.label}
          </div>
          <CountUp
            value={tile.value}
            format={tile.format}
            delay={0.2 + index * 0.06}
            className="font-clash text-foreground text-3xl font-semibold tabular-nums"
          />
          {tile.progress !== undefined && (
            <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
              <motion.div
                className="h-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, var(--floy-cyan), var(--floy-green))',
                }}
                initial={{
                  width: reduceMotion ? `${tile.progress * 100}%` : 0,
                }}
                animate={{ width: `${tile.progress * 100}%` }}
                transition={{ duration: 1.2, delay: 0.3, ease: 'easeOut' }}
              />
            </div>
          )}
          <p className="text-muted-foreground text-xs">{tile.hint}</p>
        </motion.div>
      ))}
    </section>
  )
}
