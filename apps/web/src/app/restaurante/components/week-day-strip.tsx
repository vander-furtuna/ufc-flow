'use client'

import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const WEEKDAYS_LONG = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
]
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

function parseDate(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 12, 0, 0)
}

/** "19 a 23 de outubro" ou "29 de setembro a 3 de outubro". */
export function formatWeekRange(first: string, last: string): string {
  const a = parseDate(first)
  const b = parseDate(last)
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()} a ${b.getDate()} de ${MONTHS[b.getMonth()]}`
  }
  return `${a.getDate()} de ${MONTHS[a.getMonth()]} a ${b.getDate()} de ${MONTHS[b.getMonth()]}`
}

export interface WeekDayInfo {
  /** `false` quando o RU não publicou cardápio para o dia. */
  hasMenu: boolean
  /** Prato principal do almoço, mostrado no desktop. */
  preview?: string
}

interface WeekDayStripProps {
  days: string[] // YYYY-MM-DD, segunda a sexta
  selectedDate: string
  today: string
  dayInfo?: Record<string, WeekDayInfo>
  onSelectDay: (date: string) => void
  onPrevWeek: () => void
  onNextWeek: () => void
  onResetToday?: () => void
  disabled?: boolean
}

/**
 * Faixa com os 5 dias úteis da semana. Um toque leva a qualquer dia; as setas
 * trocam a semana. Hoje leva um ponto ciano e dias sem cardápio ficam em cinza.
 * No desktop cada dia mostra o prato principal do almoço.
 */
export function WeekDayStrip({
  days,
  selectedDate,
  today,
  dayInfo,
  onSelectDay,
  onPrevWeek,
  onNextWeek,
  onResetToday,
  disabled = false,
}: WeekDayStripProps) {
  const showTodayButton = Boolean(onResetToday) && !days.includes(today)

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {formatWeekRange(days[0], days[days.length - 1])}
        </p>

        <div className="-mr-2 flex items-center">
          {showTodayButton && (
            <button
              type="button"
              onClick={onResetToday}
              disabled={disabled}
              className="mr-1 h-9 rounded-full border border-border px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-50"
            >
              Hoje
            </button>
          )}
          <button
            type="button"
            onClick={onPrevWeek}
            disabled={disabled}
            aria-label="Semana anterior"
            className="flex size-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent disabled:opacity-50"
          >
            <CaretLeftIcon weight="bold" className="size-5" />
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            disabled={disabled}
            aria-label="Próxima semana"
            className="flex size-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent disabled:opacity-50"
          >
            <CaretRightIcon weight="bold" className="size-5" />
          </button>
        </div>
      </div>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">Dias da semana</legend>
        <div className="grid grid-cols-5 gap-1.5 lg:gap-3">
          {days.map((date) => {
            const d = parseDate(date)
            const isSelected = date === selectedDate
            const isToday = date === today
            const info = dayInfo?.[date]
            const noMenu = info?.hasMenu === false

            const ariaLabel = [
              `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`,
              isToday && 'hoje',
              noMenu && 'sem cardápio publicado',
            ]
              .filter(Boolean)
              .join(', ')

            return (
              <button
                key={date}
                type="button"
                onClick={() => onSelectDay(date)}
                disabled={disabled}
                aria-pressed={isSelected}
                aria-label={ariaLabel}
                className={cn(
                  'flex h-15 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors select-none disabled:cursor-not-allowed lg:h-auto lg:items-stretch lg:gap-1 lg:border lg:px-3.5 lg:py-3 lg:text-left',
                  isSelected
                    ? 'bg-primary text-primary-foreground lg:border-primary'
                    : 'text-foreground hover:bg-accent lg:border-border',
                  !isSelected && isToday && 'text-cyan-700 dark:text-cyan-400',
                  !isSelected && !isToday && noMenu && 'text-muted-foreground',
                )}
              >
                <span className="flex flex-col items-center lg:flex-row lg:items-baseline lg:gap-2">
                  <span
                    className={cn(
                      'text-xs font-medium lg:text-[13px]',
                      isSelected
                        ? 'text-primary-foreground/80'
                        : 'text-muted-foreground',
                    )}
                  >
                    {WEEKDAYS_SHORT[d.getDay()]}
                  </span>
                  <span className="font-clash text-xl leading-6 font-semibold lg:text-[22px]">
                    {d.getDate()}
                  </span>
                  {isToday && (
                    <span
                      className={cn(
                        'ml-auto hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold lg:inline-flex',
                        isSelected
                          ? 'bg-cyan-400/20 text-primary-foreground'
                          : 'bg-cyan-500/10 text-cyan-800 dark:text-cyan-200',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'size-1.5 rounded-full',
                          isSelected
                            ? 'bg-cyan-400 dark:bg-cyan-700'
                            : 'bg-cyan-700 dark:bg-cyan-400',
                        )}
                      />
                      hoje
                    </span>
                  )}
                </span>

                {/* Ponto de "hoje" no celular */}
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 rounded-full lg:hidden',
                    !isToday && 'bg-transparent',
                    isToday &&
                      (isSelected
                        ? 'bg-cyan-400 dark:bg-cyan-700'
                        : 'bg-cyan-700 dark:bg-cyan-400'),
                  )}
                />

                {/* Prato principal do dia no desktop */}
                <span
                  className={cn(
                    'hidden truncate text-[13px] leading-[18px] lg:block',
                    isSelected
                      ? 'text-primary-foreground/80'
                      : 'text-muted-foreground',
                  )}
                >
                  {noMenu
                    ? 'Sem cardápio publicado'
                    : (info?.preview ?? '\u00a0')}
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>
    </div>
  )
}
