'use client'

import { AnimatePresence } from 'motion/react'
import { useSyncExternalStore } from 'react'
import { FloyCard, FloyCardAction } from '@/components/floy'
import {
  daysUntil,
  longDateLabel,
  type AgendaDay,
  type AgendaMonth,
} from '../lib/agenda'

/** Até quantos dias antes de um evento importante o Floy avisa. */
const NOTICE_WINDOW_DAYS = 15
const STORAGE_KEY = 'ufc_flow_calendar_floy_dismissed'

const listeners = new Set<() => void>()
const subscribe = (callback: () => void) => {
  listeners.add(callback)
  window.addEventListener('storage', callback)
  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', callback)
  }
}
const getDismissed = () => {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}
const dismiss = (key: string) => {
  try {
    localStorage.setItem(STORAGE_KEY, key)
  } catch {
    // Sem localStorage, o aviso só some até recarregar
  }
  listeners.forEach((listener) => listener())
}

/** O próximo evento importante dentro da janela, se houver. */
export function findDeadline(
  months: AgendaMonth[],
): { day: AgendaDay; inDays: number } | null {
  for (const month of months) {
    for (const day of month.days) {
      if (!day.isImportant) continue
      const inDays = daysUntil(day)
      if (inDays >= 1 && inDays <= NOTICE_WINDOW_DAYS) return { day, inDays }
    }
  }
  return null
}

type FloyDeadlineNoticeProps = {
  months: AgendaMonth[]
  onShowDay: (day: AgendaDay) => void
  className?: string
}

/**
 * O Floy avisa quando um evento importante está a até 15 dias. Um por vez;
 * dispensar esconde até o próximo evento importante.
 */
export function FloyDeadlineNotice({
  months,
  onShowDay,
  className,
}: FloyDeadlineNoticeProps) {
  const dismissed = useSyncExternalStore(subscribe, getDismissed, () => null)
  const deadline = findDeadline(months)
  const isVisible = deadline !== null && dismissed !== deadline.day.key

  let message = ''
  if (deadline) {
    const event =
      deadline.day.events.find((e) => e.isImportant) ?? deadline.day.events[0]
    const when = deadline.inDays === 1 ? 'Amanhã' : `Em ${deadline.inDays} dias`
    const verb = deadline.day.isRange ? 'começa' : 'é'
    message = `${event.title}: ${verb} ${when.toLowerCase()}, ${longDateLabel(deadline.day)}.`
  }

  return (
    <AnimatePresence>
      {isVisible && deadline && (
        <FloyCard
          key={deadline.day.key}
          state="falando"
          floySize={48}
          className={className}
          actions={
            <>
              <FloyCardAction onClick={() => onShowDay(deadline.day)}>
                Ver na lista
              </FloyCardAction>
              <FloyCardAction
                variant="secondary"
                onClick={() => dismiss(deadline.day.key)}
              >
                Dispensar
              </FloyCardAction>
            </>
          }
        >
          {message}
        </FloyCard>
      )}
    </AnimatePresence>
  )
}
