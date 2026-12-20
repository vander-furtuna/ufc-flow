'use client'

import {
  FilePdfIcon,
  LockKeyIcon,
  SpinnerIcon,
  UploadSimpleIcon,
} from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useRef, useState, type DragEvent } from 'react'

import { Floy, type FloyState } from '@/components/floy'
import { Glow } from '@/components/glow'
import { cn } from '@/lib/utils'

import type { UploadError } from '@/hooks/use-academic-record'

const STEPS = [
  'Entre no SIGAA e abra o Portal do Discente.',
  'No menu Ensino, escolha "Emitir Histórico".',
  'Salve o PDF e solte ele aqui.',
]

type UploadPanelProps = {
  onFile: (file: File) => void
  isReading: boolean
  error: UploadError | null
}

export function UploadPanel({ onFile, isReading, error }: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const reduceMotion = useReducedMotion()

  const floyState: FloyState = isReading
    ? 'pensando'
    : error
      ? 'ops'
      : isDragging
        ? 'ouvindo'
        : 'oi'

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  return (
    <section className="flex w-full flex-col items-center gap-8 pt-2 sm:pt-6">
      <div className="flex max-w-xl flex-col items-center gap-3 text-center">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        >
          <Floy state={floyState} size={112} blurBackdrop={false} />
        </motion.div>
        <h1 className="font-clash text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Descubra seu próximo IRA
        </h1>
        <p className="text-sm text-balance text-muted-foreground sm:text-base">
          Envie o histórico escolar do SIGAA e eu calculo o seu IRA Individual
          pelas regras da UFC, semestre por semestre.
        </p>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className="flex w-full max-w-xl"
      >
        <label
          data-dragging={isDragging}
          data-error={Boolean(error)}
          className={cn(
            'group relative flex w-full cursor-pointer flex-col items-center gap-3 overflow-hidden rounded-3xl border-2 border-dashed border-border bg-card/40 px-6 py-10 text-center shadow-xs backdrop-blur-sm transition-all',
            'focus-within:ring-2 focus-within:ring-ring hover:border-foreground/30 hover:bg-card/70',
            'data-[dragging=true]:scale-[1.01] data-[dragging=true]:border-floy-cyan data-[dragging=true]:bg-floy-cyan/5',
            'data-[error=true]:border-destructive/50',
            isReading && 'pointer-events-none',
          )}
        >
          <Glow
            colors={['#22d3ee', '#4ade80', '#fbbf24']}
            className="pointer-events-none absolute -bottom-24 left-1/2 size-56 -translate-x-1/2 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-40 group-data-[dragging=true]:opacity-60"
          />

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            disabled={isReading}
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onFile(file)
              event.target.value = ''
            }}
          />

          <div className="relative flex size-14 items-center justify-center rounded-2xl border border-border bg-background shadow-sm">
            {isReading ? (
              <SpinnerIcon className="size-6 animate-spin" />
            ) : isDragging ? (
              <FilePdfIcon className="size-7 text-floy-cyan" />
            ) : (
              <UploadSimpleIcon className="size-6 transition-transform group-hover:-translate-y-0.5" />
            )}
          </div>

          <div className="relative flex flex-col gap-1">
            <p className="text-base font-semibold text-foreground">
              {isReading
                ? 'Lendo seu histórico...'
                : isDragging
                  ? 'Pode soltar!'
                  : 'Arraste o PDF do histórico ou clique para escolher'}
            </p>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Histórico Escolar do SIGAA, em PDF
            </p>
          </div>

          <AnimatePresence>
            {error && !isReading && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="relative w-full rounded-xl bg-destructive/10 px-4 py-3 text-left text-sm text-foreground"
              >
                <p className="font-semibold">{error.title}</p>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {error.message}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </label>
      </div>

      <div className="grid w-full max-w-xl gap-3 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <motion.div
            key={step}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + index * 0.08 }}
            className="flex items-start gap-3 rounded-2xl border border-border/60 bg-card/40 p-3 text-sm sm:flex-col sm:gap-2"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background">
              {index + 1}
            </span>
            <span className="text-xs leading-relaxed text-muted-foreground">
              {step}
            </span>
          </motion.div>
        ))}
      </div>

      <p className="flex max-w-xl items-start gap-2 text-xs text-muted-foreground">
        <LockKeyIcon className="mt-0.5 size-4 shrink-0" />
        <span>
          O PDF é lido aqui mesmo, no seu aparelho, e nunca é enviado para
          nenhum servidor. Só o seu nome, curso, disciplinas e notas ficam
          salvos neste navegador; endereço e documentos são descartados.
        </span>
      </p>
    </section>
  )
}
