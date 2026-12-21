'use client'

import { FloyCardAction, FloyMini } from '@/components/floy'
import { NoResultCard } from '@/components/no-result-card'
import { cn } from '@/lib/utils'
import { useEffect, useRef, type ReactNode } from 'react'
import {
  daysUntil,
  relativeLabel,
  srDateLabel,
  todayUtcMs,
  todayWeekdayLabel,
  upcomingDays,
  dayStartMs,
  dayEndMs,
  type AgendaDay,
  type AgendaMonth,
} from '../lib/agenda'
import { AgendaDate, AgendaDayRow, AgendaRow } from './agenda-day-row'

/**
 * Rola só a lista (e não a página inteira, como faria o scrollIntoView) até
 * o elemento, deixando espaço para o título do mês que fica preso no topo.
 */
function scrollListTo(target: Element | null, behavior: ScrollBehavior) {
  const container = document.querySelector('[data-agenda-scroll]')
  if (!target || !container) return
  const offset =
    target.getBoundingClientRect().top -
    container.getBoundingClientRect().top +
    container.scrollTop
  // A seção do mês começa no título; a linha precisa de espaço para ele
  const stickyGap = target.tagName === 'SECTION' ? 0 : 64
  container.scrollTo({ top: Math.max(0, offset - stickyGap), behavior })
}

/**
 * Rola a lista até hoje. Começa no título do mês atual, para os dias que
 * acabaram de passar continuarem à vista, mas sem deixar hoje fora da tela.
 */
export function scrollToToday(behavior: ScrollBehavior = 'smooth') {
  const container = document.querySelector('[data-agenda-scroll]')
  const today =
    document.querySelector('[data-agenda-today]') ??
    document.querySelector('[data-agenda-upcoming]')
  const month = document.querySelector('[data-agenda-current-month]')
  if (!container || (!today && !month)) return

  const top = (element: Element) =>
    element.getBoundingClientRect().top -
    container.getBoundingClientRect().top +
    container.scrollTop

  if (!today) return scrollListTo(month, behavior)

  // Se hoje já aparece com o mês desde o título, começa no título
  if (month && top(today) - top(month) < container.clientHeight * 0.6) {
    return container.scrollTo({ top: top(month), behavior })
  }

  // Senão, deixa hoje a um terço da tela, começando numa linha inteira logo
  // abaixo do título do mês preso no topo
  const sticky = month?.querySelector('[data-agenda-month-title]')
  const stickyHeight = sticky?.getBoundingClientRect().height ?? 0
  const wanted = top(today) - container.clientHeight * 0.35
  const rows = [...(month ?? container).querySelectorAll('li')]
  const row = rows.find((item) => top(item) - stickyHeight >= wanted) ?? today
  container.scrollTo({ top: Math.max(0, top(row) - stickyHeight), behavior })
}

export function scrollToDay(day: AgendaDay) {
  scrollListTo(document.getElementById(`agenda-${day.key}`), 'smooth')
}

type TodayMarkerProps = {
  next: AgendaDay | null
}

/** Linha de hoje quando o dia não tem evento: o Floy diz o que vem depois. */
function TodayMarker({ next }: TodayMarkerProps) {
  const now = new Date()
  let message = 'Nada no calendário hoje.'
  if (next) {
    const inDays = daysUntil(next)
    const title = next.events[0].title
    message += ` O próximo vem ${relativeLabel(inDays).toLowerCase()}: ${title}.`
  }

  return (
    <AgendaRow
      data-agenda-today
      className="items-center"
      date={
        <AgendaDate
          dayLabel={String(now.getDate()).padStart(2, '0')}
          weekdayLabel={todayWeekdayLabel(now)}
          isToday
        />
      }
    >
      <div className="flex items-center gap-2.5">
        <FloyMini state="ocioso" size={32} />
        <p className="text-sm text-slate-700 dark:text-slate-300">{message}</p>
      </div>
    </AgendaRow>
  )
}

/** Onde entra a linha de hoje num mês sem evento no dia, ou -1. */
function todayMarkerIndex(month: AgendaMonth): number {
  if (!month.isCurrent) return -1
  const today = todayUtcMs()
  const covered = month.days.some(
    (day) => dayStartMs(day) <= today && dayEndMs(day) >= today,
  )
  if (covered) return -1
  const index = month.days.findIndex((day) => dayStartMs(day) > today)
  return index === -1 ? month.days.length : index
}

function ListSkeleton() {
  return (
    <div className="w-full" aria-hidden>
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="bg-muted my-4 h-6 w-40 rounded-md" />
          {Array.from({ length: 4 }).map((_, j) => (
            <div key={j} className="border-border flex gap-3 border-t py-3">
              <div className="flex w-15 flex-col items-center gap-1.5 md:w-18">
                <div className="bg-muted h-6 w-8 rounded" />
                <div className="bg-muted/70 h-3 w-6 rounded" />
              </div>
              <div className="flex-1 space-y-2 pt-1">
                <div className="bg-muted/70 h-4 w-4/5 rounded" />
                <div className="bg-muted/50 h-3 w-1/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

type ListViewProps = {
  /** Agenda já filtrada pela busca e pelos chips. */
  months: AgendaMonth[]
  /** Agenda inteira do ano, para achar o próximo evento. */
  allMonths: AgendaMonth[]
  isLoading: boolean
  isError: boolean
  isFetching: boolean
  year: number
  /** Há busca ou filtro ligado: a linha de hoje sai da lista. */
  isFiltered: boolean
  /** Mensagem do Floy quando a busca ou o filtro não acham nada. */
  emptyTitle: string
  onClearFilters: () => void
  /** Busca o calendário de novo quando o ano não carregou. */
  onRetry: () => void
  /** Aviso do Floy no topo da lista (no celular). */
  notice?: ReactNode
}

/** Agenda em lista ("Agenda Day Row" e "Agenda Month Title" no Figma). */
export function ListView({
  months,
  allMonths,
  isLoading,
  isError,
  isFetching,
  year,
  isFiltered,
  emptyTitle,
  onClearFilters,
  onRetry,
  notice,
}: ListViewProps) {
  const hasScrolledRef = useRef(false)
  const hasData = allMonths.length > 0
  const isEmpty = !(isLoading && !hasData) && months.length === 0

  // Ao abrir (ou trocar de ano), começa em hoje
  useEffect(() => {
    if (hasScrolledRef.current || !hasData || isFiltered) return
    const timer = setTimeout(() => {
      scrollToToday('auto')
      hasScrolledRef.current = true
    }, 50)
    return () => clearTimeout(timer)
  }, [hasData, isFiltered])

  const nextDay = upcomingDays(allMonths, 1).find(
    (day) => dayStartMs(day) > todayUtcMs(),
  )
  const firstUpcomingKey = months
    .flatMap((month) => month.days)
    .find((day) => !day.isPast)?.key

  return (
    <div className="flex h-full min-h-0 flex-col">
      {notice}
      {isFetching && hasData && (
        <p
          role="status"
          className="flex shrink-0 items-center gap-2.5 py-2 text-sm text-slate-700 dark:text-slate-300"
        >
          <FloyMini state="pensando" size={32} />
          Buscando o calendário no site da UFC…
        </p>
      )}
      <div
        data-agenda-scroll
        className={cn(
          'md:calendar-scrollbar relative min-h-0 w-full flex-1 overflow-y-auto md:pr-2',
          isEmpty ? 'flex items-center justify-center pb-24' : 'pb-32',
        )}
      >
        {isLoading && !hasData ? (
          <ListSkeleton />
        ) : months.length > 0 ? (
          months.map((month) => {
            const markerAt = isFiltered ? -1 : todayMarkerIndex(month)
            return (
              <section
                key={month.key}
                aria-labelledby={`month-${month.key}`}
                data-agenda-current-month={month.isCurrent || undefined}
                className="scroll-mt-2"
              >
                <div
                  data-agenda-month-title
                  className="bg-background/90 sticky top-0 z-10 flex items-baseline justify-between pt-3.5 pb-2.5 backdrop-blur"
                >
                  <h2
                    id={`month-${month.key}`}
                    className="font-clash text-foreground text-xl font-semibold capitalize md:text-2xl"
                  >
                    {month.monthName}{' '}
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      {month.year}
                    </span>
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {month.eventCount === 1
                      ? '1 evento'
                      : `${month.eventCount} eventos`}
                  </span>
                </div>
                <ol>
                  {month.days.map((day, index) => (
                    <DayWithMarker
                      key={day.key}
                      day={day}
                      marker={
                        index === markerAt ? (
                          <TodayMarker next={nextDay ?? null} />
                        ) : null
                      }
                      isFirstUpcoming={day.key === firstUpcomingKey}
                    />
                  ))}
                  {markerAt === month.days.length && (
                    <TodayMarker next={nextDay ?? null} />
                  )}
                </ol>
              </section>
            )
          })
        ) : hasData ? (
          <NoResultCard
            title={emptyTitle}
            description={`Procurei em ${year} inteiro. Tente outra palavra ou tire o filtro.`}
            action={
              <FloyCardAction onClick={onClearFilters}>
                Limpar filtros
              </FloyCardAction>
            }
          />
        ) : (
          <NoResultCard
            state="dormindo"
            title={
              isError
                ? `O calendário de ${year} ainda não está disponível`
                : 'Nenhum evento encontrado'
            }
            description={
              isError
                ? 'A UFC ainda não publicou este ano no site, ou o site está fora do ar.'
                : undefined
            }
            action={
              isError && (
                <FloyCardAction onClick={onRetry}>
                  Tentar de novo
                </FloyCardAction>
              )
            }
          />
        )}
      </div>
    </div>
  )
}

function DayWithMarker({
  day,
  marker,
  isFirstUpcoming,
}: {
  day: AgendaDay
  marker: ReactNode
  isFirstUpcoming: boolean
}) {
  return (
    <>
      {marker}
      <AgendaDayRow
        day={day}
        srDate={srDateLabel(day)}
        data-agenda-today={day.isToday || undefined}
        data-agenda-upcoming={isFirstUpcoming || undefined}
      />
    </>
  )
}
