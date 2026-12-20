'use client'

import { motion, type Transition } from 'motion/react'

import { FLOY_EYE_SHINE, type FloyEyes, type FloyPill } from './floy-geometry'

const FADE: Transition = { duration: 0.18, ease: 'easeOut' }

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

/**
 * Olhos do Floy: cápsulas e traços sobrepostos, com troca suave entre eles.
 * `strokeScale` engrossa os traços (o FloyMini precisa disso para continuar
 * legível com 20 px).
 */
export function FloyEyesLayer({
  eyes,
  blink,
  transition,
  strokeScale = 1,
}: {
  eyes: FloyEyes
  blink: boolean
  transition: Transition
  strokeScale?: number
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
            animate={{ d: path, strokeWidth: arcs.strokeWidth * strokeScale }}
            transition={transition}
            strokeLinecap="round"
            style={{ stroke: 'var(--floy-eye)' }}
          />
        ))}
      </motion.g>
    </motion.g>
  )
}
