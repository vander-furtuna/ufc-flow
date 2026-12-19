'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import type { FloyState } from '@/components/floy'

/** Sem nenhuma interação por esse tempo (e com a busca sem foco), o Floy dorme. */
const SLEEP_AFTER_MS = 45_000
/** Pausa na digitação que conta como "terminou de digitar". */
const TYPING_SETTLE_MS = 600
/** Depois que a rolagem para, os olhos voltam ao centro. */
const LOOK_RESET_MS = 450

type Flash = { state: FloyState; ms: number; id: number }

export type UseSearchFloyOptions = {
  value: string
  isFocused: boolean
  /** A barra de filtros está aberta. */
  isFiltering: boolean
  isFilterActive: boolean
  /** Quantos resultados a busca achou, quando a tela sabe dizer. */
  resultCount?: number
}

/**
 * Floy no lugar da lupa: ouve enquanto a pessoa digita, comemora quando ela
 * termina (ou faz "ops" sem resultado), pensa com os filtros abertos, segue a
 * rolagem com os olhos e cochila quando ninguém mexe na tela.
 */
export function useSearchFloy({
  value,
  isFocused,
  isFiltering,
  isFilterActive,
  resultCount,
}: UseSearchFloyOptions) {
  const [flash, setFlash] = useState<Flash | null>(null)
  const [isAsleep, setIsAsleep] = useState(false)
  const [look, setLook] = useState({ x: 0, y: 0 })
  const [pulse, setPulse] = useState(0)
  const [activity, setActivity] = useState(0)

  const isAsleepRef = useRef(false)
  const lastActivityRef = useRef(0)
  const settleTimerRef = useRef<number | undefined>(undefined)

  const flashFor = useCallback((state: FloyState, ms: number) => {
    setFlash((previous) => ({ state, ms, id: (previous?.id ?? 0) + 1 }))
  }, [])

  const markActive = useCallback(() => {
    if (isAsleepRef.current) {
      isAsleepRef.current = false
      setIsAsleep(false)
      flashFor('oi', 1200)
    }
    const now = Date.now()
    if (now - lastActivityRef.current > 1000) {
      lastActivityRef.current = now
      setActivity((count) => count + 1)
    }
  }, [flashFor])

  // Um filtro aplicado é uma pequena vitória (estado anterior guardado no render,
  // como a documentação do React recomenda para reagir a mudança de prop).
  const [wasFilterActive, setWasFilterActive] = useState(isFilterActive)
  if (wasFilterActive !== isFilterActive) {
    setWasFilterActive(isFilterActive)
    if (isFilterActive) {
      setFlash((previous) => ({
        state: 'pronto',
        ms: 1400,
        id: (previous?.id ?? 0) + 1,
      }))
    }
  }

  // Cada "momento" dura um pouco e volta ao estado de base.
  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), flash.ms)
    return () => window.clearTimeout(timer)
  }, [flash])

  // Cochilo: o relógio recomeça a cada interação; com a busca em foco, não dorme.
  useEffect(() => {
    if (isFocused) return
    const timer = window.setTimeout(() => {
      isAsleepRef.current = true
      setIsAsleep(true)
    }, SLEEP_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [activity, isFocused])

  // Rolagem de qualquer lista da página (captura) e qualquer toque ou tecla.
  useEffect(() => {
    const lastScroll = new WeakMap<EventTarget, { top: number; left: number }>()
    let resetTimer: number | undefined

    const handleScroll = (event: Event) => {
      markActive()
      const target = event.target
      const element =
        target instanceof Document
          ? target.scrollingElement
          : target instanceof Element
            ? target
            : null
      if (!element || !target) return

      const previous = lastScroll.get(target)
      const current = { top: element.scrollTop, left: element.scrollLeft }
      lastScroll.set(target, current)
      if (!previous) return

      const y = Math.sign(current.top - previous.top)
      const x = Math.sign(current.left - previous.left)
      setLook((old) => (old.x === x && old.y === y ? old : { x, y }))

      window.clearTimeout(resetTimer)
      resetTimer = window.setTimeout(
        () => setLook({ x: 0, y: 0 }),
        LOOK_RESET_MS,
      )
    }

    window.addEventListener('scroll', handleScroll, {
      capture: true,
      passive: true,
    })
    window.addEventListener('pointermove', markActive, { passive: true })
    window.addEventListener('pointerdown', markActive, { passive: true })
    window.addEventListener('keydown', markActive)
    return () => {
      window.removeEventListener('scroll', handleScroll, { capture: true })
      window.removeEventListener('pointermove', markActive)
      window.removeEventListener('pointerdown', markActive)
      window.removeEventListener('keydown', markActive)
      window.clearTimeout(resetTimer)
    }
  }, [markActive])

  useEffect(() => () => window.clearTimeout(settleTimerRef.current), [])

  const onType = useCallback(
    (nextValue: string) => {
      markActive()
      setPulse((count) => count + 1)
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = window.setTimeout(() => {
        if (nextValue.trim()) flashFor('pronto', 1400)
      }, TYPING_SETTLE_MS)
    },
    [flashFor, markActive],
  )

  const hasNoResults = value.trim() !== '' && resultCount === 0

  const state: FloyState = isAsleep
    ? 'dormindo'
    : hasNoResults
      ? 'ops'
      : flash
        ? flash.state
        : isFiltering
          ? 'pensando'
          : isFocused
            ? 'ouvindo'
            : 'ocioso'

  // `onType` deve ser chamado a cada tecla, com o novo texto.
  return { state, look, pulse, onType }
}
