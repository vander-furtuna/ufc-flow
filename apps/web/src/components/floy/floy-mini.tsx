'use client'

import {
  animate,
  motion,
  useReducedMotion,
  type Transition,
} from 'motion/react'
import { useEffect, useId, useRef } from 'react'

import { cn } from '@/lib/utils'

import { FloyEyesLayer } from './floy-eyes'
import {
  buildBodyPath,
  FLOY_BODIES,
  FLOY_COLORS,
  FLOY_EYES,
  type FloyBlob,
  type FloyState,
} from './floy-geometry'

const MORPH: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 20,
  mass: 0.8,
}
const INSTANT: Transition = { duration: 0 }
const BLINKS: ReadonlySet<FloyState> = new Set(['ocioso', 'ouvindo', 'falando'])

/** Recorte (nas unidades do Figma, caixa de 200) onde o corpo cabe em todos os estados. */
const VIEWBOX = '22 22 156 156'

/**
 * Em 20 a 24 px os olhos do desenho grande somem: aqui ficam maiores, como no
 * "Floy / Ícone", com os traços mais grossos.
 */
const EYE_SCALE = 1.35
const EYE_STROKE_SCALE = 1.6
const EYE_CENTER = { x: 100, y: 98 }

/**
 * As manchas de cor são as do vidro (`FLOY_COLORS`), mas em degradê radial no
 * lugar do desfoque. Vão bem além do raio do Figma (`BLOB_REACH`) e somem aos
 * poucos desde o centro, para as cores se misturarem em vez de formar zonas.
 */
const BLOB_REACH = 1.6
const BLOB_STOPS = [
  { offset: 0, opacity: 0.9 },
  { offset: 0.5, opacity: 0.55 },
  { offset: 1, opacity: 0 },
]
const BLOB_COLORS = [
  { key: 'cyan', color: 'var(--floy-cyan)' },
  { key: 'green', color: 'var(--floy-green)' },
  { key: 'amber', color: 'var(--floy-amber)' },
] as const
/** Volta completa das cores nos estados sem cor dominante, como no vidro. */
const SPIN_SECONDS = 14

/** Quanto os olhos andam (em unidades do desenho) quando o Floy olha para um lado. */
const LOOK_RANGE = { x: 7, y: 6 }

export type FloyMiniProps = {
  state: FloyState
  size?: number
  /** Para onde o Floy olha, de -1 a 1 em cada eixo (por exemplo, a direção da rolagem). */
  look?: { x: number; y: number }
  /** Muda a cada tecla digitada: o Floy dá um pulinho. */
  pulse?: number
  className?: string
}

/**
 * Floy para tamanhos pequenos (barras e botões, abaixo de 64 px): sem vidro nem
 * desfoque, como o `FloyIcon`, mas com o corpo e os olhos mudando por estado.
 * É sempre decorativo; o texto ao lado diz o que está acontecendo.
 */
export function FloyMini({
  state,
  size = 24,
  look = { x: 0, y: 0 },
  pulse = 0,
  className,
}: FloyMiniProps) {
  const reduceMotion = useReducedMotion()
  const gradientId = `floy-mini-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const transition = reduceMotion ? INSTANT : MORPH
  const bodyPath = buildBodyPath(FLOY_BODIES[state])
  const colors = FLOY_COLORS[state]

  useEffect(() => {
    if (pulse === 0 || reduceMotion || !wrapperRef.current) return
    const controls = animate(
      wrapperRef.current,
      { y: [0, -2.5, 0], scale: [1, 1.08, 1] },
      { duration: 0.24, ease: 'easeOut' },
    )
    return () => controls.stop()
  }, [pulse, reduceMotion])

  const eyeTransform = `translate(${EYE_CENTER.x} ${EYE_CENTER.y}) scale(${EYE_SCALE}) translate(${-EYE_CENTER.x} ${-EYE_CENTER.y})`

  return (
    <span
      ref={wrapperRef}
      aria-hidden
      data-floy-state={state}
      className={cn('inline-flex shrink-0', className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox={VIEWBOX} width={size} height={size} fill="none">
        <defs>
          <linearGradient
            id={gradientId}
            x1="30"
            y1="30"
            x2="170"
            y2="180"
            gradientUnits="userSpaceOnUse"
          >
            <stop style={{ stopColor: 'var(--floy-cyan)' }} />
            <stop offset="0.55" style={{ stopColor: 'var(--floy-green)' }} />
            <stop offset="1" style={{ stopColor: 'var(--floy-amber)' }} />
          </linearGradient>
          {BLOB_COLORS.map(({ key, color }) => (
            <radialGradient key={key} id={`${gradientId}-${key}`}>
              {BLOB_STOPS.map(({ offset, opacity }) => (
                <stop
                  key={offset}
                  offset={offset}
                  style={{ stopColor: color, stopOpacity: opacity }}
                />
              ))}
            </radialGradient>
          ))}
          <clipPath id={`${gradientId}-body`}>
            <motion.path
              initial={false}
              animate={{ d: bodyPath }}
              transition={transition}
            />
          </clipPath>
        </defs>

        <motion.path
          initial={false}
          animate={{ d: bodyPath }}
          transition={transition}
          fill={`url(#${gradientId})`}
        />

        {/* Manchas de cor do estado, recortadas pelo corpo. */}
        <g clipPath={`url(#${gradientId}-body)`}>
          <motion.g
            initial={false}
            animate={
              colors.spin && !reduceMotion ? { rotate: 360 } : { rotate: 0 }
            }
            transition={
              colors.spin && !reduceMotion
                ? { duration: SPIN_SECONDS, ease: 'linear', repeat: Infinity }
                : transition
            }
            style={{
              transformBox: 'view-box',
              transformOrigin: `${SPIN_CENTER.x}px ${SPIN_CENTER.y}px`,
            }}
          >
            {/* A cor dominante (a mancha maior) fica embaixo; as outras são toques. */}
            {[...BLOB_COLORS]
              .sort((a, b) => colors[b.key].r - colors[a.key].r)
              .map(({ key }) => (
                <BlobCircle
                  key={key}
                  blob={colors[key]}
                  fill={`url(#${gradientId}-${key})`}
                  transition={transition}
                />
              ))}
          </motion.g>

          {/* Película branca, como o preenchimento do vidro: tira a saturação. */}
          <rect
            x="0"
            y="0"
            width="200"
            height="200"
            style={{ fill: '#ffffff', fillOpacity: 'var(--floy-mini-wash)' }}
          />
        </g>

        <g transform={eyeTransform}>
          <motion.g
            initial={false}
            animate={{ x: look.x * LOOK_RANGE.x, y: look.y * LOOK_RANGE.y }}
            transition={reduceMotion ? INSTANT : { duration: 0.2 }}
          >
            <FloyEyesLayer
              eyes={FLOY_EYES[state]}
              blink={BLINKS.has(state) && !reduceMotion}
              transition={transition}
              strokeScale={EYE_STROKE_SCALE}
            />
          </motion.g>
        </g>
      </svg>
    </span>
  )
}

/** Centro do giro das cores (o centro do corpo em repouso). */
const SPIN_CENTER = { x: 100, y: 104 }

function BlobCircle({
  blob,
  fill,
  transition,
}: {
  blob: FloyBlob
  fill: string
  transition: Transition
}) {
  return (
    <motion.circle
      initial={false}
      animate={{ cx: blob.cx, cy: blob.cy, r: blob.r * BLOB_REACH }}
      transition={transition}
      fill={fill}
    />
  )
}
