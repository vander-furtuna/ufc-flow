'use client'

import { cn } from '@/lib/utils'
import {
  daysUntil,
  endDateLabel,
  relativeLabel,
  upcomingDays,
  type AgendaDay,
  type AgendaMonth,
} from '../lib/agenda'

const UPCOMING_LIMIT = 4

function whenLabel(day: AgendaDay) {
  const inDays = daysUntil(day)
  if (inDays < 0) return `Agora · até ${endDateLabel(day)}`
  const label = relativeLabel(inDays)
  return day.isRange ? `${label} · até ${endDateLabel(day)}` : label
}

type UpcomingEventsProps = {
  months: AgendaMonth[]
  isLoading: boolean
  onShowDay: (day: AgendaDay) => void
}

/** "Próximos" do painel lateral no desktop. */
export function UpcomingEvents({
  months,
  isLoading,
  onShowDay,
}: UpcomingEventsProps) {
  const days = upcomingDays(months, UPCOMING_LIMIT)

  return (
    <section aria-labelledby="upcoming-title" className="flex flex-col gap-1">
      <h2
        id="upcoming-title"
        className="px-2 font-clash text-lg font-semibold text-foreground"
      >
        Próximos
      </h2>

      {isLoading && days.length === 0 ? (
        <ul className="grid gap-1" aria-hidden>
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="animate-pulse space-y-2 px-2 py-2.5">
              <div className="h-3 w-16 rounded bg-muted" />
              <div className="h-4 w-full rounded bg-muted/70" />
            </li>
          ))}
        </ul>
      ) : days.length > 0 ? (
        <ol className="grid grid-cols-1">
          {days.map((day) => {
            const inDays = daysUntil(day)
            const event = day.events.find((e) => e.isImportant) ?? day.events[0]
            return (
              <li key={day.key}>
                <button
                  type="button"
                  onClick={() => onShowDay(day)}
                  title={event.title}
                  className="flex w-full flex-col gap-0.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                >
                  <span
                    className={cn(
                      'text-xs font-medium',
                      day.isImportant
                        ? 'text-orange-700 dark:text-orange-400'
                        : inDays === 0 && !day.isRange
                          ? 'font-semibold text-cyan-700 dark:text-cyan-400'
                          : 'text-slate-600 dark:text-slate-300',
                    )}
                  >
                    {whenLabel(day)}
                  </span>
                  <span className="truncate text-sm text-foreground">
                    {event.title}
                    {day.events.length > 1 &&
                      ` e mais ${day.events.length - 1}`}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="px-2 py-2 text-sm text-muted-foreground">
          Nenhum evento futuro neste calendário.
        </p>
      )}
    </section>
  )
}

const LEGEND = [
  {
    label: 'Hoje',
    mark: <span className="size-5 rounded-full bg-cyan-700" />,
  },
  {
    label: 'Importante: matrícula e IRA',
    mark: <span className="size-2 rounded-full bg-orange-500" />,
  },
  {
    label: 'Pós-graduação',
    mark: <span className="size-2 rounded-full bg-purple-500" />,
  },
  {
    label: 'Ensino a distância',
    mark: <span className="size-2 rounded-full bg-emerald-500" />,
  },
  {
    label: 'Cinza: já passou',
    mark: (
      <span className="w-6 text-center font-clash text-sm font-semibold text-slate-500 dark:text-slate-400">
        01
      </span>
    ),
  },
]

/** Legenda das marcas da lista, no painel lateral. */
export function AgendaLegend({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="legend-title"
      className={cn('flex flex-col gap-2 px-2', className)}
    >
      <h2
        id="legend-title"
        className="text-xs font-semibold tracking-wider text-slate-600 uppercase dark:text-slate-300"
      >
        Legenda
      </h2>
      <ul className="grid gap-2">
        {LEGEND.map((item) => (
          <li
            key={item.label}
            className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300"
          >
            <span aria-hidden className="flex w-6 justify-center">
              {item.mark}
            </span>
            {item.label}
          </li>
        ))}
      </ul>
    </section>
  )
}
