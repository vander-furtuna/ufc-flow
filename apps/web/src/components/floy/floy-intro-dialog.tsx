'use client'

import { ArrowRightIcon, XIcon } from '@phosphor-icons/react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { usePathname } from 'next/navigation'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from 'react'

import { Logo } from '@/components/logo'
import { cn } from '@/lib/utils'
import {
  hasSeenFloyIntro,
  markFloyIntroSeen,
} from '@/storage/local-storage/floy'

import { Floy } from './floy'
import type { FloyState } from './floy-geometry'

type Glow = 'amber' | 'cyan' | 'green'

type IntroStep = {
  state: FloyState
  glow: Glow
  eyebrow: string
  title: string
  text: string
}

// Cada passo usa um estado do Floy e o brilho da cor que domina nele no vidro.
const STEPS: IntroStep[] = [
  {
    state: 'oi',
    glow: 'amber',
    eyebrow: 'Novidade no UFC Flow',
    title: 'Conheça o Floy',
    text: 'O mascote do UFC Flow. Ele aparece pelo app para dar uma mão enquanto você planeja o curso.',
  },
  {
    state: 'ouvindo',
    glow: 'cyan',
    eyebrow: 'Na barra de pesquisa',
    title: 'Ele presta atenção',
    text: 'O Floy acompanha o que você digita, os filtros que aplica e até a rolagem da tela.',
  },
  {
    state: 'pronto',
    glow: 'green',
    eyebrow: 'Pelo caminho',
    title: 'E dá umas dicas',
    text: 'Mostra até onde uma disciplina leva, guia o tour da agenda e sugere a turma que cabe no seu horário.',
  },
]

const GLOWS: Record<Glow, string> = {
  amber: 'var(--floy-amber)',
  cyan: 'var(--floy-cyan)',
  green: 'var(--floy-green)',
}

/** Tamanho do Floy grande; só a parte de cima aparece, saindo da base. */
const FLOY_SIZE = 560
/** Fração da caixa do Floy abaixo da base: deixa o corpo até os olhos à mostra. */
const FLOY_SUNK = 0.3
/** Quanto o Floy fica afundado enquanto dorme, antes de acordar. */
const ASLEEP_DROP = 70
const WAKE_UP_MS = 1100

const noopSubscribe = () => () => {}

/** Telas que a apresentação não cobre (o aceite dos termos vem antes de tudo). */
const HIDDEN_ON_PATHS = ['/aceitar-termos']

export function FloyIntroDialog() {
  // Lido direto do localStorage; no servidor conta como visto, para não piscar.
  const hasSeen = useSyncExternalStore(
    noopSubscribe,
    hasSeenFloyIntro,
    () => true,
  )
  const [isClosed, setIsClosed] = useState(false)
  const pathname = usePathname()
  const isHiddenHere = HIDDEN_ON_PATHS.some((path) => pathname.startsWith(path))
  const isOpen = !hasSeen && !isClosed && !isHiddenHere

  const handleOpenChange = (open: boolean) => {
    if (open) return
    markFloyIntroSeen()
    setIsClosed(true)
  }

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[890] bg-black/70 backdrop-blur-sm duration-500 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby="floy-intro-text"
          className={cn(
            // Sempre escura, como a arte de apresentação.
            // `overflow-clip` e não `hidden`: o brilho e o Floy passam da borda, e um
            // contêiner `hidden` ainda rola sozinho quando um botão recebe foco.
            'dark fixed inset-0 z-[900] overflow-clip bg-[#020618] text-foreground outline-none',
            'duration-500 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(760px,92dvh)] sm:w-[420px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[32px] sm:border sm:border-white/10 sm:shadow-2xl',
          )}
        >
          <FloyIntro onDone={() => handleOpenChange(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function FloyIntro({ onDone }: { onDone: () => void }) {
  const reduceMotion = useReducedMotion()
  const [stepIndex, setStepIndex] = useState(0)
  const [isAwake, setIsAwake] = useState(false)
  const step = STEPS[stepIndex]
  const isLast = stepIndex === STEPS.length - 1

  // O Floy chega dormindo e acorda logo depois, já dando oi.
  useEffect(() => {
    const timer = window.setTimeout(
      () => setIsAwake(true),
      reduceMotion ? 0 : WAKE_UP_MS,
    )
    return () => window.clearTimeout(timer)
  }, [reduceMotion])

  // Inclina o Floy na direção do ponteiro (ou do dedo).
  const lean = useMotionValue(0)
  const leanSpring = useSpring(lean, { stiffness: 120, damping: 16 })
  const leanRotate = useTransform(leanSpring, (value) => value / 7)

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion) return
    const rect = event.currentTarget.getBoundingClientRect()
    const relative = (event.clientX - rect.left) / rect.width - 0.5
    lean.set(relative * 36)
  }

  const goNext = () => {
    if (isLast) onDone()
    else setStepIndex((index) => index + 1)
  }

  return (
    <div
      className="relative flex h-full w-full flex-col items-center"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => lean.set(0)}
    >
      {/* Brilho que sobe da base, na cor do passo, respirando devagar. */}
      {(Object.keys(GLOWS) as Glow[]).map((glow) => (
        <motion.div
          key={glow}
          aria-hidden
          className="pointer-events-none absolute inset-x-[-25%] bottom-0 h-full origin-bottom"
          style={{
            background: `radial-gradient(ellipse 60% 62% at 50% 100%, color-mix(in srgb, ${GLOWS[glow]} 95%, transparent) 0%, color-mix(in srgb, ${GLOWS[glow]} 60%, transparent) 30%, color-mix(in srgb, ${GLOWS[glow]} 22%, transparent) 60%, transparent 85%)`,
          }}
          initial={{ opacity: 0 }}
          animate={{
            opacity: isAwake && step.glow === glow ? 1 : 0,
            scale: reduceMotion ? 1 : [1, 1.06, 1],
          }}
          transition={{
            opacity: { duration: 0.9, ease: 'easeOut' },
            scale: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
          }}
        />
      ))}

      {/* Grade de pontos, mais visível perto do Floy, deslizando devagar. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgb(255 255 255 / 0.16) 1px, transparent 1.4px)',
          backgroundSize: '22px 22px',
          maskImage:
            'linear-gradient(to top, black 0%, black 30%, transparent 80%)',
        }}
        animate={
          reduceMotion
            ? undefined
            : { backgroundPosition: ['0px 0px', '0px -22px'] }
        }
        transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
      />

      <DialogPrimitive.Close
        className="absolute top-4 right-4 z-20 flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        aria-label="Pular apresentação"
      >
        Pular
        <XIcon weight="bold" className="size-3.5" />
      </DialogPrimitive.Close>

      <motion.div
        className="relative z-10 mt-14"
        initial={reduceMotion ? false : { opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.15 }}
      >
        <Logo className="h-14 w-auto text-white" />
      </motion.div>

      {/* Texto do passo, logo acima do Floy, como se ele estivesse falando. */}
      <div className="relative z-10 mt-auto mb-[300px] flex w-full flex-col items-center gap-5 px-8 text-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stepIndex}
            className="flex flex-col items-center gap-2"
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 14, filter: 'blur(6px)' }
            }
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -10, filter: 'blur(6px)' }
            }
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
              {step.eyebrow}
            </span>
            <DialogPrimitive.Title className="font-clash text-[32px] leading-tight font-semibold text-white">
              {step.title}
            </DialogPrimitive.Title>
            <p
              id="floy-intro-text"
              className="max-w-[300px] text-[15px] leading-relaxed text-white/75"
            >
              {step.text}
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="flex w-full items-center justify-between gap-4">
          <div className="flex gap-1.5" aria-hidden>
            {STEPS.map((item, index) => (
              <motion.span
                key={item.title}
                className="h-1.5 rounded-full bg-white"
                initial={false}
                animate={{
                  width: index === stepIndex ? 22 : 6,
                  opacity: index === stepIndex ? 1 : 0.3,
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={goNext}
            className="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#020618] shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
          >
            {isLast ? 'Vamos lá' : 'Próximo'}
            <ArrowRightIcon weight="bold" className="size-4" />
          </button>
        </div>
      </div>

      {/* O Floy sai da base: dorme afundado, acorda subindo e segue o ponteiro. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 z-0"
        style={{
          width: FLOY_SIZE,
          height: FLOY_SIZE,
          bottom: -FLOY_SIZE * FLOY_SUNK,
          marginLeft: -FLOY_SIZE / 2,
          x: leanSpring,
          rotate: leanRotate,
        }}
        initial={reduceMotion ? false : { y: ASLEEP_DROP + 120, opacity: 0 }}
        animate={{ y: isAwake ? 0 : ASLEEP_DROP, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 90, damping: 14, mass: 1.1 }}
      >
        <Floy
          state={isAwake ? step.state : 'dormindo'}
          size={FLOY_SIZE}
          decorative
          // Fundo liso atrás: o desfoque não muda nada e, neste tamanho, vira
          // um quadrado borrado em algumas GPUs.
          blurBackdrop={false}
        />
      </motion.div>
    </div>
  )
}
