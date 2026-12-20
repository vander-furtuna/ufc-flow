'use client'

import { AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'

import { FloyCard, FloyCardAction, type FloyState } from '@/components/floy'
import { useMediaQuery } from '@/hooks/use-media-query'
import {
  dismissFloyTip,
  isFloyTipDismissed,
} from '@/storage/local-storage/floy'
import { capitalizeWords } from '@/utils/capitalize-words'
import {
  MAX_COUNTED_PATHS,
  type SubjectPathSuggestion,
} from '@/utils/find-subject-path'

/** Espera a tela assentar antes de o Floy aparecer. */
const APPEAR_DELAY_MS = 700
/** Quanto tempo o Floy "pensa" antes de dar a dica. */
const THINKING_MS = 1200
/** Quanto tempo ele "fala" antes de ficar à disposição. */
const SPEAKING_MS = 2000

type Phase = 'hidden' | 'thinking' | 'speaking' | 'waiting' | 'shown' | 'closed'

const FLOY_STATE_BY_PHASE: Record<Phase, FloyState> = {
  hidden: 'ocioso',
  thinking: 'pensando',
  speaking: 'falando',
  waiting: 'ocioso',
  shown: 'pronto',
  closed: 'ocioso',
}

type SubjectFloyTipProps = {
  /** Id estável da dica, para lembrar do "Agora não". */
  tipId: string
  subjectCode: string
  targetName: string
  suggestion: SubjectPathSuggestion
  onShowPath: () => void
  onClose: () => void
}

function pathMessage(
  { pathCount, steps }: SubjectPathSuggestion,
  target: string,
) {
  if (pathCount > 1) {
    const count =
      pathCount > MAX_COUNTED_PATHS ? `mais de ${MAX_COUNTED_PATHS}` : pathCount
    return `Achei ${count} caminhos até ${target}. Quer ver o mais curto?`
  }
  const distance =
    steps === 1 ? 'logo depois desta' : `${steps} disciplinas à frente`
  return `${target} fica ${distance}. Quer ver o caminho?`
}

/**
 * Dica do Floy na tela da disciplina: mostra o caminho mais curto até a
 * disciplina mais distante que esta ajuda a liberar.
 */
export function SubjectFloyTip({
  tipId,
  subjectCode,
  targetName,
  suggestion,
  onShowPath,
  onClose,
}: SubjectFloyTipProps) {
  const [phase, setPhase] = useState<Phase>(() =>
    isFloyTipDismissed(tipId) ? 'closed' : 'hidden',
  )
  const isWide = useMediaQuery('(min-width: 640px)')

  useEffect(() => {
    const next: Partial<Record<Phase, [Phase, number]>> = {
      hidden: ['thinking', APPEAR_DELAY_MS],
      thinking: ['speaking', THINKING_MS],
      speaking: ['waiting', SPEAKING_MS],
    }
    const step = next[phase]
    if (!step) return
    const timer = window.setTimeout(() => setPhase(step[0]), step[1])
    return () => window.clearTimeout(timer)
  }, [phase])

  const target = capitalizeWords(targetName)

  const close = () => {
    dismissFloyTip(tipId)
    setPhase('closed')
    onClose()
  }

  const isVisible = phase !== 'hidden' && phase !== 'closed'

  return (
    <div className="pointer-events-none absolute right-4 bottom-32 left-4 z-40 flex justify-end sm:right-10 sm:bottom-30 sm:left-auto">
      <AnimatePresence>
        {isVisible && (
          <FloyCard
            key="subject-floy-tip"
            state={FLOY_STATE_BY_PHASE[phase]}
            floySize={isWide ? 96 : 72}
            className="pointer-events-auto w-full sm:w-[410px]"
            actions={
              phase === 'thinking' ? null : phase === 'shown' ? (
                <FloyCardAction variant="secondary" onClick={close}>
                  Fechar
                </FloyCardAction>
              ) : (
                <>
                  <FloyCardAction
                    onClick={() => {
                      setPhase('shown')
                      onShowPath()
                    }}
                  >
                    Ver caminho
                  </FloyCardAction>
                  <FloyCardAction variant="secondary" onClick={close}>
                    Agora não
                  </FloyCardAction>
                </>
              )
            }
          >
            {phase === 'thinking'
              ? `Procurando caminhos a partir de ${subjectCode}…`
              : phase === 'shown'
                ? `Pronto! Destaquei o caminho até ${target}.`
                : pathMessage(suggestion, target)}
          </FloyCard>
        )}
      </AnimatePresence>
    </div>
  )
}
