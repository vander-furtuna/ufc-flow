'use client'

import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

import { Floy, type FloyState } from '@/components/floy'
import type { Insight, InsightTone } from '@/lib/ira/insights'
import { cn } from '@/lib/utils'

const TONE_STATE: Record<InsightTone, FloyState> = {
  good: 'pronto',
  neutral: 'falando',
  attention: 'pensando',
}

const AUTO_ADVANCE_MS = 7000

/** O Floy comenta o desempenho, uma observação por vez. */
export function FloyInsights({ insights }: { insights: Insight[] }) {
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [isPaused, setIsPaused] = useState(false)
  const insight = insights[index % Math.max(insights.length, 1)]

  const go = (step: number) => {
    setDirection(step)
    setIndex((i) => (i + step + insights.length) % insights.length)
  }

  useEffect(() => {
    if (isPaused || reduceMotion || insights.length < 2) return
    const timeout = setTimeout(() => {
      setDirection(1)
      setIndex((i) => (i + 1) % insights.length)
    }, AUTO_ADVANCE_MS)
    return () => clearTimeout(timeout)
  }, [index, isPaused, reduceMotion, insights.length])

  if (!insight) return null

  return (
    // Pausa a troca automática enquanto o aluno lê ou navega pelo cartão.
    <div
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="h-full"
    >
      <section
        aria-label="Observações do Floy"
        className="relative flex h-full min-h-44 flex-col gap-3 overflow-hidden rounded-3xl border border-border/80 bg-background/70 p-4 shadow-lg backdrop-blur-[6px] sm:p-5"
      >
        <div className="flex items-center gap-3">
          <Floy
            state={TONE_STATE[insight.tone]}
            size={72}
            blurBackdrop={false}
            decorative
          />
          <div className="flex flex-col">
            <p className="text-sm font-semibold text-foreground">Floy</p>
            <p className="text-xs text-muted-foreground">
              olhou seu histórico e notou
            </p>
          </div>
        </div>

        <div className="relative flex-1" aria-live="polite">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={insight.id}
              custom={direction}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: 24 * direction }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -24 * direction }
              }
              transition={{ duration: 0.22 }}
              className="flex flex-col gap-1"
            >
              <p className="text-base font-semibold text-foreground">
                {insight.title}
              </p>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {insight.body}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {insights.length > 1 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {insights.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Observação ${i + 1}: ${item.title}`}
                  aria-current={i === index}
                  onClick={() => {
                    setDirection(i > index ? 1 : -1)
                    setIndex(i)
                  }}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    i === index
                      ? 'w-5 bg-foreground'
                      : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60',
                  )}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Observação anterior"
                className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <CaretLeftIcon className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Próxima observação"
                className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <CaretRightIcon className="size-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
