'use client'

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type TargetAndTransition,
  type Transition,
} from 'motion/react'
import { useEffect, useId, useMemo } from 'react'

import { cn } from '@/lib/utils'

import {
  buildBodyPath,
  FLOY_BODIES,
  FLOY_COLORS,
  FLOY_EYE_SHINE,
  FLOY_EYES,
  FLOY_ICON_MAX_SIZE,
  FLOY_REFLEX,
  FLOY_STATE_LABELS,
  FLOY_VIEWBOX,
  type FloyBody,
  type FloyEyes,
  type FloyPill,
  type FloyState,
} from './floy-geometry'
import { FloyIcon } from './floy-icon'

export type FloyProps = {
  state?: FloyState
  /** Tamanho em px. Abaixo de 64 px entra o ícone, sem vidro nem desfoque. */
  size?: number
  /** Use quando um texto ao lado já diz o que está acontecendo. */
  decorative?: boolean
  /** Rótulo para leitores de tela. Padrão: "Floy, <estado>". */
  label?: string
  className?: string
}

export function Floy({
  state = 'ocioso',
  size = 96,
  decorative = false,
  label,
  className,
}: FloyProps) {
  const a11y = decorative
    ? ({ 'aria-hidden': true } as const)
    : ({
        role: 'img',
        'aria-label':
          label ?? `Floy, ${FLOY_STATE_LABELS[state].toLowerCase()}`,
      } as const)

  if (size < FLOY_ICON_MAX_SIZE) {
    return <FloyIcon size={size} className={className} {...a11y} />
  }

  return (
    <div
      className={cn('relative shrink-0', className)}
      style={{ width: size, height: size }}
      data-floy-state={state}
      {...a11y}
    >
      <FloyGlassBody state={state} size={size} />
    </div>
  )
}

const MORPH: Transition = {
  type: 'spring',
  stiffness: 220,
  damping: 20,
  mass: 0.9,
}
const INSTANT: Transition = { duration: 0 }
const FADE: Transition = { duration: 0.18, ease: 'easeOut' }

/** Gestos do corpo inteiro: entram uma vez (oi, ops, pronto) ou ficam em laço. */
const GESTURES: Record<FloyState, TargetAndTransition> = {
  oi: {
    rotate: [0, -7, 5, -3, 0],
    transition: { duration: 0.9, ease: 'easeInOut' },
  },
  ocioso: {
    y: [0, -3, 0],
    transition: { duration: 3.2, ease: 'easeInOut', repeat: Infinity },
  },
  ouvindo: {
    scale: [1, 1.03, 1],
    transition: { duration: 1.4, ease: 'easeInOut', repeat: Infinity },
  },
  pensando: {},
  falando: {},
  pronto: {
    scale: [1, 1.08, 0.98, 1],
    transition: { duration: 0.55, ease: 'easeOut' },
  },
  ops: {
    x: [0, -5, 5, -4, 4, 0],
    transition: { duration: 0.45, ease: 'easeInOut' },
  },
  dormindo: {
    scale: [1, 1.025, 1],
    transition: { duration: 3.6, ease: 'easeInOut', repeat: Infinity },
  },
}

const REST: TargetAndTransition = { x: 0, y: 0, rotate: 0, scale: 1 }

/** Estados em que os olhos piscam de vez em quando. */
const BLINKS: ReadonlySet<FloyState> = new Set(['ocioso', 'ouvindo', 'falando'])

function useBodyValues(initial: FloyBody) {
  const cx = useMotionValue(initial.cx)
  const cy = useMotionValue(initial.cy)
  const sx = useMotionValue(initial.sx)
  const sy = useMotionValue(initial.sy)
  const rot = useMotionValue(initial.rot)
  const kTop = useMotionValue(initial.k[0])
  const kRight = useMotionValue(initial.k[1])
  const kBottom = useMotionValue(initial.k[2])
  const kLeft = useMotionValue(initial.k[3])
  // Motion values são estáveis; o objeto que os agrupa também precisa ser,
  // senão o efeito de animação reiniciaria a cada render.
  return useMemo(
    () => ({ cx, cy, sx, sy, rot, k: [kTop, kRight, kBottom, kLeft] as const }),
    [cx, cy, sx, sy, rot, kTop, kRight, kBottom, kLeft],
  )
}

type BodyValues = ReturnType<typeof useBodyValues>

function readBody(body: BodyValues): FloyBody {
  return {
    cx: body.cx.get(),
    cy: body.cy.get(),
    sx: body.sx.get(),
    sy: body.sy.get(),
    rot: body.rot.get(),
    k: [body.k[0].get(), body.k[1].get(), body.k[2].get(), body.k[3].get()],
  }
}

/** Posição de uma mancha de cor girada em torno do centro do corpo. */
function useSpunPoint(
  x: MotionValue<number>,
  y: MotionValue<number>,
  angle: MotionValue<number>,
  body: BodyValues,
) {
  const spunX = useTransform(() => {
    const radians = (angle.get() * Math.PI) / 180
    const dx = x.get() - body.cx.get()
    const dy = y.get() - body.cy.get()
    return body.cx.get() + dx * Math.cos(radians) - dy * Math.sin(radians)
  })
  const spunY = useTransform(() => {
    const radians = (angle.get() * Math.PI) / 180
    const dx = x.get() - body.cx.get()
    const dy = y.get() - body.cy.get()
    return body.cy.get() + dx * Math.sin(radians) + dy * Math.cos(radians)
  })
  return { x: spunX, y: spunY }
}

function useBlob(initial: { cx: number; cy: number; r: number }) {
  const x = useMotionValue(initial.cx)
  const y = useMotionValue(initial.cy)
  const r = useMotionValue(initial.r)
  return useMemo(() => ({ x, y, r }), [x, y, r])
}

function FloyGlassBody({ state, size }: { state: FloyState; size: number }) {
  const reduceMotion = useReducedMotion() ?? false
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ids = {
    inside: `floy-inside-${uid}`,
    outside: `floy-outside-${uid}`,
    glow: `floy-glow-${uid}`,
    blob: `floy-blob-${uid}`,
    reflex: `floy-reflex-${uid}`,
  }

  const body = useBodyValues(FLOY_BODIES[state])
  const colors = FLOY_COLORS[state]
  const cyan = useBlob(colors.cyan)
  const green = useBlob(colors.green)
  const amber = useBlob(colors.amber)
  const reflexY = useMotionValue(colors.reflexY)
  const angle = useMotionValue(0)

  const cyanAt = useSpunPoint(cyan.x, cyan.y, angle, body)
  const greenAt = useSpunPoint(green.x, green.y, angle, body)
  const amberAt = useSpunPoint(amber.x, amber.y, angle, body)

  const d = useTransform(() => buildBodyPath(readBody(body)))
  const glassClip = useTransform(
    () => `path("${buildBodyPath(readBody(body))}")`,
  )

  useEffect(() => {
    const morph = reduceMotion ? INSTANT : MORPH
    const target = FLOY_BODIES[state]
    const palette = FLOY_COLORS[state]
    const running: AnimationPlaybackControls[] = []
    let cancelled = false

    const to = (value: MotionValue<number>, next: number) => {
      const controls = animate(value, next, morph)
      running.push(controls)
      return controls
    }

    const bodyMorphs = [
      to(body.cx, target.cx),
      to(body.cy, target.cy),
      to(body.sx, target.sx),
      to(body.sy, target.sy),
      to(body.rot, target.rot),
      ...target.k.map((value, index) => to(body.k[index], value)),
    ]

    for (const [blob, goal] of [
      [cyan, palette.cyan],
      [green, palette.green],
      [amber, palette.amber],
    ] as const) {
      to(blob.x, goal.cx)
      to(blob.y, goal.cy)
      to(blob.r, goal.r)
    }
    to(reflexY, palette.reflexY)

    if (palette.spin && !reduceMotion) {
      const from = angle.get()
      running.push(
        animate(angle, [from, from + 360], {
          duration: 14,
          ease: 'linear',
          repeat: Infinity,
        }),
      )
    } else {
      to(angle, Math.round(angle.get() / 360) * 360)
    }

    // Laços que dependem do corpo já assentado no novo estado.
    if (!reduceMotion && (state === 'pensando' || state === 'falando')) {
      void Promise.all(bodyMorphs.map((controls) => controls.finished)).then(
        () => {
          if (cancelled) return

          if (state === 'pensando') {
            // Um raio que corre pelos cantos: cada canto assume o valor do anterior.
            target.k.forEach((_, index) => {
              const sequence = [0, 1, 2, 3, 0].map(
                (step) => target.k[(index - step + 4) % 4],
              )
              running.push(
                animate(body.k[index], sequence, {
                  duration: 2.4,
                  ease: 'easeInOut',
                  repeat: Infinity,
                }),
              )
            })
          }

          if (state === 'falando') {
            // A base pulsa, como quem fala.
            const loop = {
              duration: 0.5,
              ease: 'easeInOut',
              repeat: Infinity,
            } as const
            running.push(
              animate(body.k[2], [target.k[2], 0.55, target.k[2]], loop),
              animate(body.sy, [target.sy, target.sy - 2.5, target.sy], loop),
            )
          }
        },
      )
    }

    return () => {
      cancelled = true
      for (const controls of running) controls.stop()
    }
  }, [state, reduceMotion, body, cyan, green, amber, reflexY, angle])

  const gesture = reduceMotion ? REST : { ...REST, ...GESTURES[state] }
  const scale = size / FLOY_VIEWBOX

  return (
    <motion.div className="absolute inset-0" initial={false} animate={gesture}>
      {/* Vidro: desfoca o que está atrás, recortado no formato do corpo. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
        style={{
          width: FLOY_VIEWBOX,
          height: FLOY_VIEWBOX,
          transform: `scale(${scale})`,
        }}
      >
        <motion.div
          className="size-full backdrop-blur-[8px]"
          style={{ clipPath: glassClip }}
        />
      </div>

      <svg
        aria-hidden
        viewBox={`0 0 ${FLOY_VIEWBOX} ${FLOY_VIEWBOX}`}
        width={size}
        height={size}
        overflow="visible"
        fill="none"
        className="absolute inset-0"
      >
        <defs>
          <mask id={ids.inside} maskUnits="userSpaceOnUse">
            <motion.path d={d} fill="white" />
          </mask>
          <mask
            id={ids.outside}
            maskUnits="userSpaceOnUse"
            x={-20}
            y={-20}
            width={FLOY_VIEWBOX + 40}
            height={FLOY_VIEWBOX + 40}
          >
            <rect
              x={-20}
              y={-20}
              width={FLOY_VIEWBOX + 40}
              height={FLOY_VIEWBOX + 40}
              fill="white"
            />
            <motion.path d={d} fill="black" />
          </mask>
          <filter id={ids.glow} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={12} />
          </filter>
          <filter id={ids.blob} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation={17} />
          </filter>
          <filter
            id={ids.reflex}
            x="-100%"
            y="-100%"
            width="300%"
            height="300%"
          >
            <feGaussianBlur stdDeviation={15} />
          </filter>
        </defs>

        {/* Brilho: o corpo deslocado 8 px para baixo, em ciano desfocado. */}
        <g
          filter={`url(#${ids.glow})`}
          style={{ opacity: 'var(--floy-glow-opacity)' }}
        >
          <motion.path
            d={d}
            transform="translate(0 8)"
            style={{ fill: 'var(--floy-cyan)' }}
          />
        </g>

        <motion.path
          d={d}
          style={{ fill: '#ffffff', fillOpacity: 'var(--floy-glass-opacity)' }}
        />

        <g mask={`url(#${ids.inside})`}>
          {(
            [
              [cyanAt, cyan.r, 'var(--floy-cyan)'],
              [greenAt, green.r, 'var(--floy-green)'],
              [amberAt, amber.r, 'var(--floy-amber)'],
            ] as const
          ).map(([point, radius, fill]) => (
            <motion.circle
              key={fill}
              cx={point.x}
              cy={point.y}
              r={radius}
              filter={`url(#${ids.blob})`}
              style={{ fill, opacity: 'var(--floy-color-opacity)' }}
            />
          ))}
          <motion.ellipse
            cx={FLOY_REFLEX.cx}
            cy={reflexY}
            rx={FLOY_REFLEX.rx}
            ry={FLOY_REFLEX.ry}
            filter={`url(#${ids.reflex})`}
            style={{ fill: '#ffffff', opacity: 'var(--floy-reflex-opacity)' }}
          />
        </g>

        {/* Contorno de 1 px por fora e borda de 2 px por dentro, como no Figma. */}
        <motion.path
          d={d}
          strokeWidth={2}
          mask={`url(#${ids.outside})`}
          style={{
            stroke: 'var(--floy-outline)',
            strokeOpacity: 'var(--floy-outline-opacity)',
          }}
        />
        <motion.path
          d={d}
          strokeWidth={4}
          mask={`url(#${ids.inside})`}
          style={{
            stroke: '#ffffff',
            strokeOpacity: 'var(--floy-border-opacity)',
          }}
        />

        <FloyEyesLayer
          eyes={FLOY_EYES[state]}
          blink={BLINKS.has(state) && !reduceMotion}
          transition={reduceMotion ? INSTANT : MORPH}
        />
      </svg>
    </motion.div>
  )
}

function arcPoints(d: string) {
  const [x0, y0, , c1y, , c2y, x1, y1] = (d.match(/-?\d*\.?\d+/g) ?? []).map(
    Number,
  )
  return { x: (x0 + x1) / 2, y: (y0 + y1 + c1y + c2y) / 4 }
}

/** Para onde as cápsulas vão (fechadas) quando o estado usa traços. */
function pillsFor(eyes: FloyEyes): { left: FloyPill; right: FloyPill } {
  if (eyes.kind === 'pill') return eyes
  const closed = (d: string): FloyPill => ({
    ...arcPoints(d),
    w: 12,
    h: 4,
    rot: 0,
  })
  return { left: closed(eyes.left), right: closed(eyes.right) }
}

/** Para onde os traços vão (retos) quando o estado usa cápsulas. */
function arcsFor(eyes: FloyEyes): {
  left: string
  right: string
  strokeWidth: number
} {
  if (eyes.kind === 'arc') return eyes
  const flat = ({ x, y }: FloyPill) =>
    `M${x - 7} ${y}C${x - 2.33} ${y} ${x + 2.33} ${y} ${x + 7} ${y}`
  return { left: flat(eyes.left), right: flat(eyes.right), strokeWidth: 5 }
}

function FloyEyesLayer({
  eyes,
  blink,
  transition,
}: {
  eyes: FloyEyes
  blink: boolean
  transition: Transition
}) {
  const pills = pillsFor(eyes)
  const arcs = arcsFor(eyes)
  const showPills = eyes.kind === 'pill'
  const shine = eyes.kind === 'pill' && eyes.shine === true

  return (
    <motion.g
      initial={false}
      animate={blink ? { scaleY: [1, 1, 0.1, 1] } : { scaleY: 1 }}
      transition={
        blink
          ? { duration: 4.2, times: [0, 0.93, 0.965, 1], repeat: Infinity }
          : FADE
      }
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    >
      <motion.g
        initial={false}
        animate={{ opacity: showPills ? 1 : 0 }}
        transition={FADE}
      >
        {[pills.left, pills.right].map((pill, index) => (
          <motion.rect
            key={index}
            initial={false}
            animate={{
              attrX: pill.x - pill.w / 2,
              attrY: pill.y - pill.h / 2,
              width: pill.w,
              height: pill.h,
              rx: pill.w / 2,
              rotate: pill.rot,
            }}
            transition={transition}
            style={{
              fill: 'var(--floy-eye)',
              transformBox: 'fill-box',
              transformOrigin: 'center',
            }}
          />
        ))}
        {[pills.left, pills.right].map((pill, index) => (
          <motion.circle
            key={`shine-${index}`}
            initial={false}
            r={FLOY_EYE_SHINE.r}
            animate={{
              cx: pill.x + FLOY_EYE_SHINE.dx,
              cy: pill.y + FLOY_EYE_SHINE.dy,
              opacity: shine ? 1 : 0,
            }}
            transition={transition}
            style={{ fill: '#ffffff' }}
          />
        ))}
      </motion.g>

      <motion.g
        initial={false}
        animate={{ opacity: showPills ? 0 : 1 }}
        transition={FADE}
      >
        {[arcs.left, arcs.right].map((path, index) => (
          <motion.path
            key={index}
            initial={false}
            animate={{ d: path, strokeWidth: arcs.strokeWidth }}
            transition={transition}
            strokeLinecap="round"
            style={{ stroke: 'var(--floy-eye)' }}
          />
        ))}
      </motion.g>
    </motion.g>
  )
}
