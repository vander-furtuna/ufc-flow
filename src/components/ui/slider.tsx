'use client'

// Slider inspirado no Material 3 Expressive: trilho grosso partido em dois,
// com uma folga de cada lado de uma alça fina em barra vertical. A alça
// afina ao ser arrastada, um balão mostra o valor e um ponto marca o fim do
// trilho. Funciona com mouse, toque e teclado (padrão WAI-ARIA de slider).

import type { Icon } from '@phosphor-icons/react'
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

import { cn } from '@/lib/utils'

/** Medidas (px) dos tamanhos do M3 Expressive. */
const SIZES = {
  xs: { track: 16, handle: 44, outer: 8, icon: 0 },
  s: { track: 24, handle: 44, outer: 8, icon: 0 },
  m: { track: 40, handle: 52, outer: 12, icon: 20 },
  l: { track: 56, handle: 68, outer: 16, icon: 24 },
} as const

const HANDLE_WIDTH = 4
const HANDLE_PRESSED_WIDTH = 2
/** Folga entre a alça e cada metade do trilho. */
const GAP = 6
const INNER_RADIUS = 2
const STOP_SIZE = 4
/** Acima disso os pontos de cada passo poluem o trilho. */
const MAX_STOPS = 24

const SPRING = { type: 'spring', stiffness: 520, damping: 38 } as const

export type SliderSize = keyof typeof SIZES

export type SliderProps = {
  value: number
  onValueChange: (value: number) => void
  /** Chamado ao soltar a alça ou a cada tecla: bom para salvar. */
  onValueCommit?: (value: number) => void
  min?: number
  max?: number
  step?: number
  size?: SliderSize
  /** Texto do balão e do `aria-valuetext`. */
  formatValue?: (value: number) => string
  /** Mostra um ponto em cada passo (slider discreto). */
  showStops?: boolean
  /** Mostra o balão com o valor enquanto arrasta. Padrão: sim. */
  showValueIndicator?: boolean
  /** Ícone dentro do trilho (tamanhos m e l). */
  icon?: Icon
  disabled?: boolean
  'aria-label'?: string
  'aria-labelledby'?: string
  className?: string
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function decimalsOf(step: number) {
  const text = String(step)
  return text.includes('.') ? text.split('.')[1].length : 0
}

export function Slider({
  value,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  size = 's',
  formatValue = (v) => String(v),
  showStops = false,
  showValueIndicator = true,
  icon: InsetIcon,
  disabled = false,
  className,
  ...aria
}: SliderProps) {
  const reduceMotion = useReducedMotion() ?? false
  const dims = SIZES[size]
  const indicatorId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<HTMLDivElement>(null)
  const isDraggingRef = useRef(false)

  const [isDragging, setIsDragging] = useState(false)
  const [isKeyboardFocus, setIsKeyboardFocus] = useState(false)
  const [width, setWidth] = useState(0)

  const range = max - min || 1
  const toRatio = (v: number) => clamp((v - min) / range, 0, 1)
  const snap = (raw: number) => {
    const snapped = Math.round((raw - min) / step) * step + min
    return Number(clamp(snapped, min, max).toFixed(decimalsOf(step)))
  }

  const progress = useMotionValue(toRatio(value))

  // Valor mudou de fora (ou por teclado): a alça desliza até lá.
  useEffect(() => {
    if (isDraggingRef.current) return
    const target = clamp((value - min) / (max - min || 1), 0, 1)
    if (reduceMotion) {
      progress.set(target)
      return
    }
    const controls = animate(progress, target, SPRING)
    return () => controls.stop()
  }, [value, min, max, progress, reduceMotion])

  useEffect(() => {
    const element = rootRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const half = HANDLE_WIDTH / 2 + GAP
  const activeWidth = useTransform(
    progress,
    (p) =>
      `max(0px, calc(${p} * (100% - ${HANDLE_WIDTH}px) + ${HANDLE_WIDTH / 2 - half}px))`,
  )
  const inactiveLeft = useTransform(
    progress,
    (p) =>
      `calc(${p} * (100% - ${HANDLE_WIDTH}px) + ${HANDLE_WIDTH / 2 + half}px)`,
  )
  // A alça anda só no espaço útil: nas pontas ela encosta na borda sem passar.
  const handleLeft = useTransform(
    progress,
    (p) => `calc(${p} * (100% - ${HANDLE_WIDTH}px))`,
  )

  const valueFromPointer = (clientX: number) => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return value
    return snap(min + ((clientX - rect.left) / rect.width) * range)
  }

  const change = (next: number) => {
    if (next !== value) onValueChange(next)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    handleRef.current?.focus({ preventScroll: true })
    setIsKeyboardFocus(false)
    isDraggingRef.current = true
    setIsDragging(true)

    // Toque no trilho: a alça pula até o dedo com mola, depois segue direto.
    const next = valueFromPointer(event.clientX)
    if (reduceMotion) progress.set(toRatio(next))
    else animate(progress, toRatio(next), SPRING)
    change(next)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return
    const next = valueFromPointer(event.clientX)
    progress.stop()
    progress.set(toRatio(next))
    change(next)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    setIsDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    onValueCommit?.(valueFromPointer(event.clientX))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const big = Math.max(step, snap(min + range / 10) - min)
    const moves: Record<string, number> = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowLeft: value - step,
      ArrowDown: value - step,
      PageUp: value + big,
      PageDown: value - big,
      Home: min,
      End: max,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    setIsKeyboardFocus(true)
    const next = snap(moves[event.key])
    change(next)
    onValueCommit?.(next)
  }

  const stopCount = Math.round(range / step)
  const stops =
    showStops && stopCount > 0 && stopCount <= MAX_STOPS
      ? Array.from({ length: stopCount + 1 }, (_, i) => i / stopCount)
      : []
  const ratio = toRatio(value)
  const showIndicator =
    showValueIndicator && !disabled && (isDragging || isKeyboardFocus)

  // O ícone fica no trilho ativo quando cabe; senão passa para o inativo.
  const iconSpace = dims.icon + dims.outer * 2
  const iconInActive = width * ratio - half >= iconSpace
  const iconInInactive =
    !iconInActive && width * (1 - ratio) - half >= iconSpace + dims.outer

  return (
    <div
      ref={rootRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      data-disabled={disabled || undefined}
      data-dragging={isDragging || undefined}
      className={cn(
        'group/slider relative w-full touch-none select-none',
        disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
        className,
      )}
      // Cores: sobrescreva com [--slider-active:...], [--slider-inactive:...],
      // [--slider-on-active:...] e [--slider-on-inactive:...] no className.
      style={{ height: dims.handle }}
    >
      {/* Trilho ativo: cantos externos arredondados, internos quase retos. */}
      <motion.div
        aria-hidden
        className="absolute top-1/2 left-0 -translate-y-1/2 overflow-hidden bg-[var(--slider-active,var(--primary))]"
        style={{
          width: activeWidth,
          height: dims.track,
          borderRadius: `${dims.outer}px ${INNER_RADIUS}px ${INNER_RADIUS}px ${dims.outer}px`,
        }}
      >
        <AnimatePresence initial={false}>
          {InsetIcon && dims.icon > 0 && iconInActive && (
            <motion.span
              key="icon-active"
              className="absolute top-1/2 flex -translate-y-1/2 text-[var(--slider-on-active,var(--primary-foreground))]"
              style={{ left: dims.outer }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
            >
              <InsetIcon weight="bold" size={dims.icon} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Trilho inativo, com o ponto de parada no fim. */}
      <motion.div
        aria-hidden
        className="absolute top-1/2 right-0 -translate-y-1/2 overflow-hidden bg-[var(--slider-inactive,var(--secondary))]"
        style={{
          left: inactiveLeft,
          height: dims.track,
          borderRadius: `${INNER_RADIUS}px ${dims.outer}px ${dims.outer}px ${INNER_RADIUS}px`,
        }}
      >
        <AnimatePresence initial={false}>
          {InsetIcon && dims.icon > 0 && iconInInactive && (
            <motion.span
              key="icon-inactive"
              className="absolute top-1/2 flex -translate-y-1/2 text-[var(--slider-on-inactive,var(--secondary-foreground))]"
              style={{ left: dims.outer }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
            >
              <InsetIcon weight="bold" size={dims.icon} />
            </motion.span>
          )}
        </AnimatePresence>
        {stops.length === 0 && (
          <span
            className="absolute top-1/2 -translate-y-1/2 rounded-full bg-[var(--slider-active,var(--primary))]"
            style={{
              width: STOP_SIZE,
              height: STOP_SIZE,
              right: (dims.track - STOP_SIZE) / 2,
            }}
          />
        )}
      </motion.div>

      {/* Pontos de cada passo: claros sobre o ativo, escuros sobre o inativo. */}
      {stops.map((stop) => {
        // Escondidos perto da alça, onde a folga corta o trilho.
        const distance = Math.abs(stop - ratio) * width
        if (distance < half + STOP_SIZE) return null
        const inset = (dims.track - STOP_SIZE) / 2
        return (
          <span
            key={stop}
            aria-hidden
            className={cn(
              'pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full',
              stop <= ratio
                ? 'bg-[var(--slider-on-active,var(--primary-foreground))]'
                : 'bg-[var(--slider-active,var(--primary))]',
            )}
            style={{
              width: STOP_SIZE,
              height: STOP_SIZE,
              left: `clamp(${inset + STOP_SIZE / 2}px, ${stop * 100}%, calc(100% - ${inset + STOP_SIZE / 2}px))`,
            }}
          />
        )
      })}

      {/* Alça: barra vertical que afina quando pressionada. */}
      <motion.div
        ref={handleRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatValue(value)}
        aria-disabled={disabled || undefined}
        aria-describedby={showIndicator ? indicatorId : undefined}
        {...aria}
        onKeyDown={handleKeyDown}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) {
            setIsKeyboardFocus(true)
          }
        }}
        onBlur={() => setIsKeyboardFocus(false)}
        className="absolute top-0 flex h-full items-center justify-center outline-none"
        style={{ left: handleLeft, width: HANDLE_WIDTH }}
      >
        <motion.span
          className={cn(
            'h-full shrink-0 rounded-full bg-[var(--slider-active,var(--primary))]',
            isKeyboardFocus &&
              'ring-ring ring-offset-background ring-2 ring-offset-2',
          )}
          animate={{
            width: isDragging ? HANDLE_PRESSED_WIDTH : HANDLE_WIDTH,
          }}
          transition={reduceMotion ? { duration: 0 } : SPRING}
        />

        <ValueIndicator
          id={indicatorId}
          show={showIndicator}
          text={formatValue(value)}
          ratio={ratio}
          reduceMotion={reduceMotion}
        />
      </motion.div>
    </div>
  )
}

function ValueIndicator({
  id,
  show,
  text,
  ratio,
  reduceMotion,
}: {
  id: string
  show: boolean
  text: string
  /** Posição 0–1: nas pontas o balão se alinha à borda em vez de vazar. */
  ratio: number
  reduceMotion: boolean
}) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          id={id}
          role="tooltip"
          className="bg-foreground text-background pointer-events-none absolute bottom-full left-1/2 mb-1.5 rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap tabular-nums shadow-lg"
          style={{ x: `-${ratio * 100}%`, originX: ratio, originY: 1 }}
          initial={
            reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 6 }
          }
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={
            reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 6 }
          }
          transition={{ type: 'spring', stiffness: 600, damping: 32 }}
        >
          {text}
        </motion.span>
      )}
    </AnimatePresence>
  )
}
