import { cn } from '@/lib/utils'
import type { ComponentProps, ReactNode } from 'react'
import type { AgendaCategory, AgendaDay, AgendaEvent } from '../lib/agenda'

export const CATEGORY_META: Record<
  AgendaCategory,
  { label: string; dot: string }
> = {
  graduacao: { label: 'Graduação', dot: 'bg-slate-400' },
  pos: { label: 'Pós-graduação', dot: 'bg-purple-500' },
  ead: { label: 'EAD', dot: 'bg-emerald-500' },
}

type AgendaDateProps = {
  dayLabel: string
  weekdayLabel: string
  isRange?: boolean
  isToday?: boolean
  isPast?: boolean
  isImportant?: boolean
  /** Texto para leitores de tela, como "terça, 5 de janeiro". */
  srLabel?: string
}

/**
 * Coluna da data ("Agenda Date" no Figma). Tem largura fixa e nunca quebra
 * linha: períodos como 15–17 usam um tamanho menor e números tabulares.
 */
export function AgendaDate({
  dayLabel,
  weekdayLabel,
  isRange = false,
  isToday = false,
  isPast = false,
  isImportant = false,
  srLabel,
}: AgendaDateProps) {
  return (
    <div
      className="flex w-15 shrink-0 flex-col items-center gap-0.5 md:w-18"
      aria-hidden={srLabel ? true : undefined}
    >
      {isToday ? (
        <span className="flex size-9 items-center justify-center rounded-full bg-cyan-700 font-clash text-lg font-semibold text-white tabular-nums">
          {dayLabel}
        </span>
      ) : (
        <span
          className={cn(
            'font-clash leading-7 font-semibold whitespace-nowrap tabular-nums',
            isRange ? 'text-base' : 'text-[22px]',
            isPast
              ? 'text-slate-500 dark:text-slate-400'
              : isImportant
                ? 'text-orange-700 dark:text-orange-400'
                : 'text-foreground',
          )}
        >
          {dayLabel}
        </span>
      )}
      <span
        className={cn(
          'text-xs whitespace-nowrap',
          isToday
            ? 'font-semibold text-cyan-700 dark:text-cyan-400'
            : 'text-slate-500 dark:text-slate-400',
        )}
      >
        {isToday ? 'hoje' : weekdayLabel}
      </span>
    </div>
  )
}

type AgendaEventItemProps = {
  event: AgendaEvent
  isPast?: boolean
  spanDays?: number | null
}

/** Um evento da linha ("Agenda Event" no Figma). */
export function AgendaEventItem({
  event,
  isPast = false,
  spanDays,
}: AgendaEventItemProps) {
  const span = spanDays ? `${spanDays} dias` : null
  const isPg = event.category === 'pos'
  const isEad = event.category === 'ead'

  let meta: string | null = null
  let dot = 'bg-slate-400'
  if (event.isImportant) {
    meta = span ? `Importante · ${span}` : 'Importante'
    dot = 'bg-orange-500'
  } else if (isPg || isEad) {
    meta = span
      ? `${CATEGORY_META[event.category].label} · ${span}`
      : CATEGORY_META[event.category].label
    dot = CATEGORY_META[event.category].dot
  } else if (span) {
    meta = span
  }

  return (
    <div>
      <p
        className={cn(
          'text-sm leading-5',
          isPast
            ? 'text-slate-500 dark:text-slate-400'
            : 'text-slate-800 dark:text-slate-200',
        )}
      >
        {event.title}
      </p>
      {meta && (
        <p
          className={cn(
            'mt-1 flex items-center gap-1.5 text-xs',
            isPast
              ? 'text-slate-500 dark:text-slate-400'
              : event.isImportant
                ? 'font-semibold text-orange-700 dark:text-orange-400'
                : 'text-slate-600 dark:text-slate-300',
          )}
        >
          <span
            aria-hidden
            className={cn('size-1.5 shrink-0 rounded-full', dot)}
          />
          {meta}
        </p>
      )}
    </div>
  )
}

type AgendaRowProps = ComponentProps<'li'> & {
  date: ReactNode
}

/** Moldura de uma linha da agenda: data à esquerda, conteúdo à direita. */
export function AgendaRow({
  date,
  children,
  className,
  ...props
}: AgendaRowProps) {
  return (
    <li
      {...props}
      className={cn(
        'relative flex scroll-mt-16 gap-3 border-t border-border py-3',
        className,
      )}
    >
      {date}
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-1">
        {children}
      </div>
    </li>
  )
}

type AgendaDayRowProps = Omit<ComponentProps<'li'>, 'children'> & {
  day: AgendaDay
  srDate: string
}

/** Uma linha completa da agenda ("Agenda Day Row" no Figma). */
export function AgendaDayRow({ day, srDate, ...props }: AgendaDayRowProps) {
  return (
    <AgendaRow
      {...props}
      id={`agenda-${day.key}`}
      date={
        <AgendaDate
          dayLabel={day.dayLabel}
          weekdayLabel={day.weekdayLabel}
          isRange={day.isRange}
          isToday={day.isToday}
          isPast={day.isPast}
          isImportant={day.isImportant}
          srLabel={srDate}
        />
      }
    >
      <span className="sr-only">{srDate}</span>
      {day.events.map((event) => (
        <AgendaEventItem
          key={event.id}
          event={event}
          isPast={day.isPast}
          spanDays={day.spanDays}
        />
      ))}
    </AgendaRow>
  )
}
