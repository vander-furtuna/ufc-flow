'use client'

import { AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { FloyCard, FloyCardAction } from '@/components/floy'
import { useCourse } from '@/contexts/course'
import { useFilter } from '@/contexts/filter'
import { cn } from '@/lib/utils'
import { useMediaQuery } from '@/hooks/use-media-query'
import {
  dismissFloyTip,
  hasSeenFloyIntro,
  isFloyTipDismissed,
} from '@/storage/local-storage/floy'

const TIP_ID = 'novidade:mapa'
/** Espera a tela assentar antes de o Floy aparecer. */
const APPEAR_DELAY_MS = 700
/** Quanto tempo ele acena antes de ficar à disposição. */
const GREETING_MS = 2400

type Phase = 'hidden' | 'greeting' | 'waiting' | 'closed'

type MapFloyTipProps = {
  isMapOpen: boolean
  onShowMap: () => void
}

/**
 * O Floy apresenta a visão Mapa na grade. Aparece uma vez por navegador, e não
 * aparece para quem já usa o Mapa.
 */
export function MapFloyTip({ isMapOpen, onShowMap }: MapFloyTipProps) {
  const { selectedSubject } = useCourse()
  const { filterCount } = useFilter()
  const isWide = useMediaQuery('(min-width: 640px)')
  const [phase, setPhase] = useState<Phase>(() =>
    // A apresentação do Floy vem antes: o Mapa fica para a próxima visita
    isMapOpen || isFloyTipDismissed(TIP_ID) || !hasSeenFloyIntro()
      ? 'closed'
      : 'hidden',
  )

  useEffect(() => {
    if (phase === 'hidden') {
      const timer = window.setTimeout(() => {
        dismissFloyTip(TIP_ID)
        setPhase('greeting')
      }, APPEAR_DELAY_MS)
      return () => window.clearTimeout(timer)
    }
    if (phase === 'greeting') {
      const timer = window.setTimeout(() => setPhase('waiting'), GREETING_MS)
      return () => window.clearTimeout(timer)
    }
  }, [phase])

  // Quem já abriu o Mapa não precisa mais descobrir a novidade
  useEffect(() => {
    if (isMapOpen) dismissFloyTip(TIP_ID)
  }, [isMapOpen])

  const isVisible =
    (phase === 'greeting' || phase === 'waiting') && !selectedSubject
  const close = () => setPhase('closed')

  // Fora da seção: ela é um `@container`, que em alguns navegadores prende os
  // elementos fixos
  return createPortal(
    <div
      className={cn(
        'pointer-events-none fixed right-4 bottom-26 left-4 z-50 flex justify-end sm:right-10 sm:left-auto',
        // Acima dos filtros marcados
        filterCount > 0 && 'bottom-39',
      )}
    >
      <AnimatePresence>
        {isVisible && (
          <FloyCard
            key="map-floy-tip"
            state={
              isMapOpen ? 'pronto' : phase === 'greeting' ? 'oi' : 'ocioso'
            }
            title={isMapOpen ? 'Este é o Mapa' : 'Novidade: visão Mapa'}
            floySize={isWide ? 96 : 72}
            className="pointer-events-auto w-full sm:w-[410px]"
            actions={
              isMapOpen ? (
                <FloyCardAction onClick={close}>Entendi</FloyCardAction>
              ) : (
                <>
                  <FloyCardAction onClick={onShowMap}>
                    Ver o Mapa
                  </FloyCardAction>
                  <FloyCardAction variant="secondary" onClick={close}>
                    Agora não
                  </FloyCardAction>
                </>
              )
            }
          >
            {isMapOpen ? (
              <>
                Toque em uma disciplina para ver o que ela exige e o que ela
                libera. Para trocar de visão, use <b>Visualização</b>, na
                engrenagem.
              </>
            ) : (
              <>
                Veja o curso inteiro por semestre e vertente, e descubra como
                uma disciplina leva a outra. Fica em <b>Visualização</b>, na
                engrenagem.
              </>
            )}
          </FloyCard>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
