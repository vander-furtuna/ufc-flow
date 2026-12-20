'use client'

import {
  GraduationCapIcon,
  SealCheckIcon,
  TrendDownIcon,
  TrendUpIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

import { Floy, type FloyState } from '@/components/floy'
import { Glow } from '@/components/glow'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { firstName, formatIra } from '@/lib/academic-record/insights'
import { cn } from '@/lib/utils'
import { capitalizeWords } from '@/utils/capitalize-words'
import type { AcademicRecord, IraBreakdown } from '@/types/academic-record'

import { CountUp } from './count-up'
import { headlineIra, isGraduated } from '@/lib/academic-record/calculate-ira'

const close = (a: number | null, b: number | null) =>
  a !== null && b !== null && Math.abs(Number(a.toFixed(4)) - b) < 0.00006

export function IraHero({
  record,
  breakdown,
}: {
  record: AcademicRecord
  breakdown: IraBreakdown
}) {
  const reduceMotion = useReducedMotion()
  const official = record.officialIra
  const graduated = isGraduated(record)
  const headline = headlineIra(record, breakdown)
  // O SIGAA ainda não somou o último semestre: o nosso número é o próximo IRA.
  const isAhead =
    !graduated &&
    close(breakdown.previousIra, official) &&
    !close(breakdown.ira, official)
  const delta =
    official !== null && breakdown.ira !== null ? breakdown.ira - official : 0
  const isUp = delta > 0

  const [floyState, setFloyState] = useState<FloyState>('pronto')
  useEffect(() => {
    const timeout = setTimeout(
      () =>
        setFloyState(
          graduated ? 'pronto' : isAhead && !isUp ? 'ouvindo' : 'ocioso',
        ),
      2200,
    )
    return () => clearTimeout(timeout)
  }, [graduated, isAhead, isUp])

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className="bg-card/50 border-border/70 relative flex flex-col gap-5 overflow-hidden rounded-3xl border p-5 shadow-xs backdrop-blur-sm sm:flex-row sm:items-center sm:p-7"
    >
      <Glow
        colors={['#22d3ee', '#4ade80', '#fbbf24']}
        className="pointer-events-none absolute -top-28 -right-24 size-72 opacity-25 blur-3xl"
      />

      <div className="relative flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-col gap-0.5 pr-20 sm:pr-0">
          <p className="text-foreground text-base font-semibold">
            Olá, {firstName(record.studentName) || 'estudante'}!
          </p>
          <p className="text-muted-foreground truncate text-xs sm:text-sm">
            {capitalizeWords(record.course)}
            {record.campus && ` · ${capitalizeWords(record.campus)}`}
            {record.entryPeriod && ` · desde ${record.entryPeriod}`}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            {graduated
              ? 'Seu IRA final'
              : isAhead
                ? 'Seu próximo IRA'
                : 'Seu IRA Individual'}
          </p>
          <p className="font-clash text-foreground text-6xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl">
            {headline === null ? (
              '—'
            ) : (
              <CountUp value={headline} format={(v) => formatIra(v)} />
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isAhead && official !== null && (
            <span
              className={cn(
                'text-foreground flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium',
                isUp ? 'bg-floy-green/20' : 'bg-floy-amber/25',
              )}
            >
              {isUp ? (
                <TrendUpIcon className="size-3.5" />
              ) : (
                <TrendDownIcon className="size-3.5" />
              )}
              {isUp ? '+' : '−'}
              {formatIra(Math.abs(delta))} sobre o SIGAA ({formatIra(official)})
            </span>
          )}

          {graduated && official !== null ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="bg-floy-green/20 text-foreground flex cursor-help items-center gap-1.5 rounded-full px-2.5 py-1 font-medium">
                  <GraduationCapIcon className="size-3.5" />
                  Curso concluído · valor do SIGAA
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                Depois da colação de grau, o histórico só lista aprovações e
                aproveitamentos: as reprovações somem do PDF, mas continuam no
                IRA. Por isso o Flow mostra o IRA impresso. Só com as
                disciplinas listadas, a conta daria {formatIra(breakdown.ira)}.
              </TooltipContent>
            </Tooltip>
          ) : breakdown.matchesOfficial ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="bg-accent text-foreground flex cursor-help items-center gap-1.5 rounded-full px-2.5 py-1 font-medium">
                  <SealCheckIcon className="size-3.5" />
                  Conferido com o SIGAA
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                {isAhead
                  ? `Sem as notas de ${breakdown.lastGradedPeriod}, o cálculo dá exatamente o IRA impresso no histórico. O SIGAA soma o semestre quando ele é consolidado.`
                  : 'O cálculo dá exatamente o IRA impresso no seu histórico.'}
              </TooltipContent>
            </Tooltip>
          ) : official !== null ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="bg-floy-amber/25 text-foreground flex cursor-help items-center gap-1.5 rounded-full px-2.5 py-1 font-medium">
                  <WarningIcon className="size-3.5" />
                  Não bateu com o SIGAA ({formatIra(official)})
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                Com as disciplinas do PDF, a conta dá outro valor. Pode haver
                componente com regra especial (como disciplina anual) ou nota
                alterada depois da emissão. Na dúvida, vale o IRA do SIGAA.
              </TooltipContent>
            </Tooltip>
          ) : null}

          {record.officialIraGeral !== null && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="bg-accent text-muted-foreground flex cursor-help items-center gap-1.5 rounded-full px-2.5 py-1 font-medium">
                  IRA Geral {formatIra(record.officialIraGeral, 3)}
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                O IRA Geral compara seu IRA com o dos alunos ativos do curso (6
                + 2 × desvios da média). Ele depende da turma toda, então só o
                SIGAA consegue calcular.
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      <motion.div
        className="relative hidden shrink-0 sm:block"
        animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Floy state={floyState} size={140} blurBackdrop={false} />
      </motion.div>
      <div className="absolute top-4 right-4 sm:hidden">
        <Floy state={floyState} size={72} blurBackdrop={false} />
      </div>
    </motion.section>
  )
}
