'use client'

import {
  ArrowsClockwiseIcon,
  TrashIcon,
  UploadSimpleIcon,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'

import { AppSearchBar, NavMenu } from '@/components/app-search-bar'
import { DestructiveDialog } from '@/components/dialogs/destructive-dialog'
import { Floy, FloyCard, FloyCardAction } from '@/components/floy'
import { Logo } from '@/components/logo'
import { ModeToggle } from '@/components/theme-toggle'
import { useAcademicRecord } from '@/hooks/use-academic-record'
import { buildInsights } from '@/lib/academic-record/insights'

import { CalculationStage } from './components/calculation-stage'
import { FloyInsights } from './components/floy-insights'
import { GradeDistribution } from './components/grade-distribution'
import { IraEvolutionChart } from './components/ira-evolution-chart'
import { IraHero } from './components/ira-hero'
import { IraSimulator } from './components/ira-simulator'
import { KpiTiles } from './components/kpi-tiles'
import {
  filterSemesters,
  SemesterTimeline,
} from './components/semester-timeline'
import { UploadPanel } from './components/upload-panel'
import { isGraduated } from '@/lib/academic-record/calculate-ira'

function formatIssuedAt(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export default function IraPage() {
  const {
    stored,
    breakdown,
    isLoaded,
    phase,
    upload,
    confirmOlder,
    finishCalculation,
    dismiss,
    remove,
  } = useAcademicRecord()
  const [query, setQuery] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const record = stored?.record ?? null
  const insights = useMemo(
    () => (record && breakdown ? buildInsights(record, breakdown) : []),
    [record, breakdown],
  )
  const resultCount = breakdown
    ? filterSemesters(breakdown.semesters, query).reduce(
        (sum, s) => sum + s.components.length,
        0,
      )
    : undefined

  const isReading = phase.kind === 'reading'
  const hasDashboard = Boolean(record && breakdown)

  return (
    <div className="flex min-h-dvh w-full justify-center px-3 pt-4 pb-32 sm:px-6 sm:pt-6">
      <div className="flex w-full max-w-6xl flex-col gap-6">
        <header className="flex h-16 w-full shrink-0 items-center justify-between gap-2">
          <Link href="/" aria-label="Retornar para o início">
            <Logo className="h-10 sm:h-12" isResponsive />
          </Link>

          <div className="flex items-center gap-2">
            {hasDashboard && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void upload(file)
                    event.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isReading}
                  title="Enviar um histórico mais recente"
                  className="group bg-accent/60 hover:bg-accent border-border/80 text-foreground flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-xs backdrop-blur-md transition-all active:scale-95 disabled:opacity-50 sm:text-sm"
                >
                  {isReading ? (
                    <ArrowsClockwiseIcon className="size-4 animate-spin" />
                  ) : (
                    <UploadSimpleIcon className="size-4 transition-transform group-hover:-translate-y-0.5" />
                  )}
                  <span className="hidden sm:inline">
                    {isReading ? 'Lendo...' : 'Atualizar histórico'}
                  </span>
                </button>
                <DestructiveDialog
                  title="Apagar seu histórico?"
                  description="As disciplinas, notas e o IRA salvos neste navegador serão apagados. Você pode enviar o PDF de novo quando quiser."
                  confirmButtonText="Apagar"
                  onConfirm={() => void remove()}
                >
                  <button
                    type="button"
                    aria-label="Apagar histórico salvo"
                    title="Apagar histórico salvo"
                    className="bg-accent/60 hover:bg-accent border-border/80 text-muted-foreground hover:text-destructive flex size-9 items-center justify-center rounded-full border shadow-xs transition-all active:scale-95"
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </DestructiveDialog>
              </>
            )}
            <ModeToggle />
          </div>
        </header>

        {/* Avisos sobre o envio feito a partir do painel. */}
        <AnimatePresence>
          {hasDashboard && phase.kind === 'error' && (
            <FloyCard
              key="error"
              state="ops"
              title={phase.error.title}
              floySize={72}
              actions={
                <FloyCardAction variant="secondary" onClick={dismiss}>
                  Entendi
                </FloyCardAction>
              }
            >
              {phase.error.message}
            </FloyCard>
          )}
          {phase.kind === 'older' && (
            <FloyCard
              key="older"
              state="ouvindo"
              title="Esse histórico é mais antigo"
              floySize={72}
              actions={
                <>
                  <FloyCardAction onClick={dismiss}>
                    Manter o atual
                  </FloyCardAction>
                  <FloyCardAction
                    variant="secondary"
                    onClick={() => void confirmOlder()}
                  >
                    Usar mesmo assim
                  </FloyCardAction>
                </>
              }
            >
              Ele foi emitido em {formatIssuedAt(phase.record.issuedAt)}, antes
              do que já está salvo
              {record ? ` (${formatIssuedAt(record.issuedAt)})` : ''}.
            </FloyCard>
          )}
        </AnimatePresence>

        {!isLoaded ? (
          <div className="flex flex-1 items-center justify-center py-24">
            <Floy state="pensando" size={88} decorative blurBackdrop={false} />
          </div>
        ) : record && breakdown ? (
          <motion.main
            key={record.issuedAt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col gap-4"
          >
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <IraHero record={record} breakdown={breakdown} />
              <FloyInsights insights={insights} />
            </div>

            <KpiTiles record={record} breakdown={breakdown} />

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <IraEvolutionChart
                breakdown={breakdown}
                note={
                  isGraduated(record)
                    ? 'Conta feita com as disciplinas que o histórico de formado lista: só aprovações e aproveitamentos.'
                    : undefined
                }
              />
              <GradeDistribution record={record} />
            </div>

            <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
              <div className="lg:order-2">
                <SemesterTimeline breakdown={breakdown} query={query} />
              </div>
              <div className="flex flex-col gap-4 lg:order-1">
                {!isGraduated(record) && <IraSimulator breakdown={breakdown} />}
                <HowItWorks />
              </div>
            </div>

            <p className="text-muted-foreground pt-2 text-center text-xs">
              Histórico emitido em {formatIssuedAt(record.issuedAt)} · salvo só
              neste navegador
            </p>
          </motion.main>
        ) : (
          <UploadPanel
            onFile={(file) => void upload(file)}
            isReading={isReading}
            error={phase.kind === 'error' ? phase.error : null}
          />
        )}
      </div>

      <AnimatePresence>
        {phase.kind === 'calculating' && (
          <CalculationStage
            key={phase.record.issuedAt}
            record={phase.record}
            onDone={finishCalculation}
          />
        )}
      </AnimatePresence>

      {hasDashboard && (
        <>
          <div className="fixed bottom-8 left-0 z-50 flex w-full justify-center px-4">
            <AppSearchBar
              placeholder="Buscar disciplina no histórico"
              value={query}
              onChange={setQuery}
              onClear={() => setQuery('')}
              currentNavId="ira"
              resultCount={query ? resultCount : undefined}
            />
          </div>
          <div className="to-background pointer-events-none fixed bottom-0 z-49 h-12 w-full bg-linear-to-b from-transparent" />
        </>
      )}
      {isLoaded && !hasDashboard && (
        // Sem histórico ainda não há o que buscar: fica só a navegação.
        <div className="fixed bottom-8 left-4 z-50 sm:left-8">
          <NavMenu currentNavId="ira" />
        </div>
      )}
    </div>
  )
}

function HowItWorks() {
  return (
    <section className="bg-card/40 border-border/60 flex flex-col gap-2 rounded-3xl border p-4 text-sm sm:p-5">
      <h2 className="text-foreground text-base font-semibold">
        Como a UFC calcula
      </h2>
      <p className="bg-background/70 border-border/70 rounded-xl border px-3 py-2 text-center font-mono text-[11px] leading-relaxed text-balance">
        IRA = (1 − 0,5·T/C) × Σ(P·C·N) / Σ(P·C)
      </p>
      <ul className="text-muted-foreground flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed">
        <li>
          <b className="text-foreground">N</b> é a nota e{' '}
          <b className="text-foreground">C</b> a carga horária de cada
          disciplina; reprovação por falta vale 0.
        </li>
        <li>
          <b className="text-foreground">P</b> é o semestre em que você cursou,
          até no máximo 6.
        </li>
        <li>
          <b className="text-foreground">T</b> são as horas trancadas, sobre o
          total cursado ou trancado.
        </li>
        <li>Aproveitamentos e atividades não entram.</li>
      </ul>
      <a
        href="https://prograd.ufc.br/pt/perguntas-frequentes/ira/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-foreground text-xs font-medium underline underline-offset-4"
      >
        Regras na PROGRAD
      </a>
    </section>
  )
}
