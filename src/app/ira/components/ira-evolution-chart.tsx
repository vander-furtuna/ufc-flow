'use client'

import { ChartLineIcon } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { formatGrade, formatIra } from '@/lib/academic-record/insights'
import type { IraBreakdown } from '@/types/academic-record'

// Paleta validada (dataviz: contraste, CVD e faixa de luminosidade) nos temas
// claro e escuro.
export const SERIES = {
  ira: '#0891b2',
  mean: '#d97706',
} as const

const MIN_HEIGHT = 248
const MARGIN = { top: 18, right: 48, bottom: 30, left: 30 }
const Y_TICKS = [0, 2, 4, 6, 8, 10]

export function IraEvolutionChart({
  breakdown,
  note,
}: {
  breakdown: IraBreakdown
  /** Substitui a explicação abaixo do título. */
  note?: string
}) {
  const reduceMotion = useReducedMotion() ?? false
  const containerRef = useRef<HTMLDivElement>(null)
  const [{ width, height: HEIGHT }, setSize] = useState({
    width: 0,
    height: MIN_HEIGHT,
  })
  const [hovered, setHovered] = useState<number | null>(null)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: Math.max(MIN_HEIGHT, entry.contentRect.height),
      }),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const semesters = breakdown.semesters
  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right)
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const band = semesters.length > 0 ? innerWidth / semesters.length : 0
  const barWidth = Math.min(26, band * 0.42)
  const x = (index: number) => MARGIN.left + band * index + band / 2
  const y = (value: number) => MARGIN.top + innerHeight * (1 - value / 10)
  const baseline = y(0)

  const points = semesters
    .map((s, index) => ({ index, value: s.cumulativeIra }))
    .filter((p): p is { index: number; value: number } => p.value !== null)
  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.index)} ${y(p.value)}`)
    .join(' ')
  const lastPoint = points.at(-1)
  const hoveredSemester = hovered !== null ? semesters[hovered] : null
  // Rótulos do eixo x: em telas estreitas, só alguns.
  const labelEvery = band < 44 ? Math.ceil(44 / Math.max(band, 1)) : 1

  return (
    <section className="bg-card/40 border-border/60 flex flex-col gap-4 rounded-3xl border p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-foreground flex items-center gap-2 text-base font-semibold">
            <ChartLineIcon className="size-5" />
            Evolução semestre a semestre
          </h2>
          <p className="text-muted-foreground text-xs">
            {note ??
              'O IRA acumula todos os semestres; a média mostra só aquele período.'}
          </p>
        </div>
        <ul className="text-muted-foreground flex items-center gap-4 text-xs">
          <li className="flex items-center gap-1.5">
            <span
              className="h-0.5 w-4 rounded-full"
              style={{ background: SERIES.ira }}
            />
            IRA acumulado
          </li>
          <li className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-[3px]"
              style={{ background: SERIES.mean }}
            />
            Média do semestre
          </li>
        </ul>
      </header>

      <div
        ref={containerRef}
        // Cresce até a altura do card vizinho; o SVG fica por cima, fora do fluxo.
        className="relative w-full flex-1"
        style={{ minHeight: MIN_HEIGHT }}
      >
        {width > 0 && (
          <svg
            className="absolute inset-0 overflow-visible"
            width={width}
            height={HEIGHT}
            role="img"
            aria-label="Gráfico do IRA acumulado e da média de cada semestre"
          >
            {Y_TICKS.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  className="stroke-border"
                  strokeDasharray={tick === 0 ? undefined : '2 4'}
                  strokeWidth={1}
                />
                <text
                  x={MARGIN.left - 8}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px] tabular-nums"
                >
                  {tick}
                </text>
              </g>
            ))}

            {/* Faixa do semestre em foco. */}
            {hovered !== null && (
              <rect
                x={MARGIN.left + band * hovered}
                y={MARGIN.top}
                width={band}
                height={innerHeight}
                className="fill-foreground/5"
                rx={8}
              />
            )}

            {semesters.map((s, index) =>
              s.mean === null ? null : (
                <motion.path
                  key={s.period}
                  // Barra com cantos de 4 px só em cima, presa à linha de base.
                  d={barPath(
                    x(index) - barWidth / 2,
                    y(s.mean),
                    barWidth,
                    baseline,
                  )}
                  fill={SERIES.mean}
                  fillOpacity={
                    hovered === null || hovered === index ? 0.85 : 0.35
                  }
                  style={{ originY: `${baseline}px`, transformBox: 'view-box' }}
                  initial={reduceMotion ? false : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{
                    duration: 0.7,
                    delay: 0.1 + index * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              ),
            )}

            {points.length > 1 && (
              <motion.path
                d={linePath}
                fill="none"
                stroke={SERIES.ira}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.2, delay: 0.3, ease: 'easeInOut' }}
              />
            )}

            {points.map((p, i) => (
              <motion.circle
                key={p.index}
                cx={x(p.index)}
                cy={y(p.value)}
                r={hovered === p.index ? 6 : 4}
                fill={SERIES.ira}
                className="stroke-background"
                strokeWidth={2}
                initial={reduceMotion ? false : { opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.35 + i * 0.12 }}
              />
            ))}

            {lastPoint && (
              <motion.text
                x={x(lastPoint.index) + 10}
                y={y(lastPoint.value)}
                dy="0.32em"
                className="fill-foreground text-[11px] font-semibold tabular-nums"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.4 }}
              >
                {formatIra(lastPoint.value, 2)}
              </motion.text>
            )}

            {semesters.map((s, index) =>
              index % labelEvery === 0 || index === semesters.length - 1 ? (
                <text
                  key={s.period}
                  x={x(index)}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[10px] tabular-nums"
                >
                  {s.period}
                </text>
              ) : null,
            )}

            {/* Alvos de toque maiores que as marcas: a coluna inteira. */}
            {semesters.map((s, index) => (
              <rect
                key={`hit-${s.period}`}
                x={MARGIN.left + band * index}
                y={MARGIN.top}
                width={band}
                height={innerHeight + MARGIN.bottom}
                fill="transparent"
                onPointerEnter={() => setHovered(index)}
                onPointerLeave={() => setHovered(null)}
                onClick={() => setHovered(index)}
              />
            ))}
          </svg>
        )}

        <AnimatePresence>
          {hoveredSemester && hovered !== null && (
            <motion.div
              key="tooltip"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="bg-popover/95 border-border pointer-events-none absolute top-0 z-10 flex w-48 flex-col gap-1.5 rounded-xl border p-3 text-xs shadow-lg backdrop-blur-md"
              style={{
                left: Math.min(
                  Math.max(0, x(hovered) - 96),
                  Math.max(0, width - 192),
                ),
              }}
            >
              <p className="text-foreground font-semibold">
                {hoveredSemester.period}{' '}
                <span className="text-muted-foreground font-normal">
                  · peso {hoveredSemester.weight}
                </span>
              </p>
              <TooltipRow
                color={SERIES.ira}
                label="IRA acumulado"
                value={formatIra(hoveredSemester.cumulativeIra)}
              />
              <TooltipRow
                color={SERIES.mean}
                label="Média"
                value={formatGrade(hoveredSemester.mean)}
              />
              <p className="text-muted-foreground">
                {hoveredSemester.countedWorkload} h no IRA
                {hoveredSemester.lockedWorkload > 0 &&
                  ` · ${hoveredSemester.lockedWorkload} h trancadas`}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* sr-only no wrapper: uma <table> ignora a largura de 1 px e vaza. */}
      <div className="sr-only">
        <table>
          <caption>IRA acumulado e média por semestre</caption>
          <thead>
            <tr>
              <th>Semestre</th>
              <th>Peso</th>
              <th>Média do semestre</th>
              <th>IRA acumulado</th>
            </tr>
          </thead>
          <tbody>
            {semesters.map((s) => (
              <tr key={s.period}>
                <td>{s.period}</td>
                <td>{s.weight}</td>
                <td>{formatGrade(s.mean)}</td>
                <td>{formatIra(s.cumulativeIra)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function TooltipRow({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value: string
}) {
  return (
    <p className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground flex items-center gap-1.5">
        <span className="size-2 rounded-full" style={{ background: color }} />
        {label}
      </span>
      <span className="text-foreground font-semibold tabular-nums">
        {value}
      </span>
    </p>
  )
}

function barPath(left: number, top: number, width: number, bottom: number) {
  const r = Math.min(4, width / 2, Math.max(0, bottom - top))
  return [
    `M${left} ${bottom}`,
    `V${top + r}`,
    `Q${left} ${top} ${left + r} ${top}`,
    `H${left + width - r}`,
    `Q${left + width} ${top} ${left + width} ${top + r}`,
    `V${bottom}`,
    'Z',
  ].join(' ')
}
