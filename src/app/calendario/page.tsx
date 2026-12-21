'use client'

import { Logo } from '@/components/logo'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { CalendarBlankIcon, ListIcon } from '@phosphor-icons/react'
import { AppSearchBar } from '@/components/app-search-bar'
import { useCalendar } from '@/contexts/calendar'
import { useDebounce } from '@/hooks/use-debounce'
import { useMediaQuery } from '@/hooks/use-media-query'
import { normalizeWords } from '@/utils/normalize-words'
import {
  ViewSwitcher,
  type ViewSwitcherOption,
} from '@/components/view-switcher'
import { CalendarView } from './components/calendar-view'
import { ListView, scrollToDay, scrollToToday } from './components/list-view'
import { AgendaLegend, UpcomingEvents } from './components/upcoming-events'
import {
  CalendarOptionsMenu,
  formatLastUpdated,
} from './components/calendar-options-menu'
import { CalendarYearSelect } from './components/calendar-year-select'
import {
  CalendarFilterChips,
  FILTER_OPTIONS,
} from './components/calendar-filter-chips'
import { FloyDeadlineNotice } from './components/floy-deadline-notice'
import {
  buildAgenda,
  countByFilter,
  filterAgenda,
  type AgendaDay,
  type AgendaFilter,
} from './lib/agenda'

type CalendarViewMode = 'list' | 'calendar'

const VIEW_OPTIONS: ViewSwitcherOption<CalendarViewMode>[] = [
  {
    value: 'list',
    label: 'Lista',
    icon: ListIcon,
    title: 'Visualizar eventos em lista',
  },
  {
    value: 'calendar',
    label: 'Mês',
    icon: CalendarBlankIcon,
    title: 'Visualizar eventos no calendário mensal',
  },
]

export default function AcademicCalendarPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<AgendaFilter>('todos')
  const [view, setView] = useState<CalendarViewMode>('list')
  // Muda a cada toque em "Hoje" para o mês voltar ao mês atual
  const [todayTick, setTodayTick] = useState(0)
  const isDesktop = useMediaQuery('(min-width: 768px)')
  const {
    monthGroups,
    isLoading,
    isFetching,
    isError,
    lastUpdatedAt,
    refetchCalendar,
    calendarYear,
    calendarYears,
    changeCalendarYear,
  } = useCalendar()

  const debouncedSearch = useDebounce(searchQuery, 300)
  const normalizedSearch = normalizeWords(debouncedSearch ?? '').trim()

  const agenda = useMemo(() => buildAgenda(monthGroups), [monthGroups])
  const counts = useMemo(() => countByFilter(agenda), [agenda])
  const visibleMonths = useMemo(
    () => filterAgenda(agenda, filter, normalizedSearch, normalizeWords),
    [agenda, filter, normalizedSearch],
  )
  const visibleCount = visibleMonths.reduce(
    (sum, month) => sum + month.eventCount,
    0,
  )
  const isFiltered = filter !== 'todos' || normalizedSearch.length > 0

  const filterLabel = FILTER_OPTIONS.find((o) => o.value === filter)?.label
  const emptyTitle = normalizedSearch
    ? filter === 'todos'
      ? `Nada com “${debouncedSearch}”`
      : `Nada com “${debouncedSearch}” em ${filterLabel}`
    : `Nenhum evento em ${filterLabel}`

  const clearFilters = () => {
    setFilter('todos')
    setSearchQuery('')
  }

  const showDay = (day: AgendaDay) => {
    if (isFiltered) clearFilters()
    // Espera a lista sem filtro aparecer antes de rolar
    setTimeout(() => scrollToDay(day), isFiltered ? 350 : 0)
  }

  const goToToday = () => {
    const thisYear = new Date().getFullYear()
    if (calendarYear !== thisYear && calendarYears.includes(thisYear)) {
      // A lista nova já abre em hoje
      changeCalendarYear(thisYear)
      return
    }
    if (view === 'calendar') {
      setTodayTick((tick) => tick + 1)
      return
    }
    if (isFiltered) {
      clearFilters()
      setTimeout(() => scrollToToday(), 350)
    } else {
      scrollToToday()
    }
  }

  const updated = formatLastUpdated(lastUpdatedAt)
  const notice = (
    <FloyDeadlineNotice
      months={agenda}
      onShowDay={showDay}
      className="rounded-2xl py-3 pr-4 pl-3 shadow-none"
    />
  )

  return (
    <div className="flex h-dvh w-full max-w-7xl flex-col overflow-hidden">
      <div className="flex h-full min-h-0 w-full flex-col px-4 pt-1 md:px-6 md:pt-4">
        {/* Cabeçalho: o que se usa sempre fica à mostra; o resto vai para o ⋯ */}
        <header className="flex h-14 w-full shrink-0 items-center gap-1.5 sm:h-16 sm:gap-2">
          <Link href="/" aria-label="Retornar para o início">
            <Logo className="h-9 sm:h-12" id="tour-return" isResponsive />
          </Link>
          <div className="hidden min-w-0 items-baseline gap-1 md:flex">
            <span aria-hidden className="bg-border mx-3 h-6 w-px self-center" />
            <h1 className="font-clash text-foreground truncate text-2xl font-semibold">
              Calendário universitário
            </h1>
            <CalendarYearSelect
              year={calendarYear}
              years={calendarYears}
              onYearChange={changeCalendarYear}
              disabled={isFetching}
              className="text-2xl"
            />
          </div>

          <div className="flex-1" />

          <button
            type="button"
            onClick={goToToday}
            className="border-border bg-background text-foreground hover:bg-accent focus-visible:ring-ring h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-hidden"
          >
            Hoje
          </button>
          <ViewSwitcher
            options={VIEW_OPTIONS}
            value={view}
            onValueChange={setView}
            ariaLabel="Modo de visualização do calendário"
            iconOnlyOnMobile
          />
          <CalendarOptionsMenu
            year={calendarYear}
            isFetching={isFetching}
            lastUpdatedAt={lastUpdatedAt}
            onRefresh={refetchCalendar}
          />
        </header>

        {/* Título no celular, com o ano ao lado */}
        <div className="flex items-baseline gap-1 md:hidden">
          <h1 className="font-clash text-foreground text-[30px] leading-[38px] font-semibold">
            Calendário
          </h1>
          <CalendarYearSelect
            year={calendarYear}
            years={calendarYears}
            onYearChange={changeCalendarYear}
            disabled={isFetching}
            className="text-[30px] leading-[38px]"
          />
        </div>

        {view === 'list' ? (
          <>
            {/* Sem calendário carregado, não há o que filtrar */}
            <div
              className={cn(
                'flex shrink-0 items-center gap-4 py-3',
                !isLoading && agenda.length === 0 && 'hidden',
              )}
            >
              <CalendarFilterChips
                value={filter}
                onValueChange={setFilter}
                counts={counts}
                className="min-w-0 flex-1"
              />
              {updated && (
                <p className="hidden shrink-0 text-xs text-slate-500 lg:block dark:text-slate-400">
                  {updated}
                </p>
              )}
            </div>

            <div className="flex min-h-0 flex-1 justify-between gap-8">
              <div className="min-h-0 w-full max-w-3xl flex-1">
                <ListView
                  key={calendarYear}
                  months={visibleMonths}
                  allMonths={agenda}
                  isLoading={isLoading}
                  isError={isError}
                  isFetching={isFetching}
                  year={calendarYear}
                  isFiltered={isFiltered}
                  emptyTitle={emptyTitle}
                  onClearFilters={clearFilters}
                  onRetry={refetchCalendar}
                  notice={
                    isDesktop ? null : (
                      <div className="shrink-0 pb-2">{notice}</div>
                    )
                  }
                />
              </div>

              {isDesktop && (
                <aside className="hidden w-80 shrink-0 flex-col gap-5 overflow-hidden pt-1 md:flex">
                  {notice}
                  <UpcomingEvents
                    months={agenda}
                    isLoading={isLoading}
                    onShowDay={showDay}
                  />
                  <AgendaLegend className="hidden [@media(min-height:760px)]:flex" />
                </aside>
              )}
            </div>
          </>
        ) : (
          <div className="min-h-0 flex-1 pt-3">
            <CalendarView
              key={`${calendarYear}-${todayTick}`}
              year={calendarYear}
            />
          </div>
        )}

        {view === 'list' && (
          <div className="fixed bottom-8 left-0 z-50 flex w-full justify-center px-4">
            <AppSearchBar
              placeholder="Pesquisar evento"
              value={searchQuery}
              onChange={setSearchQuery}
              onClear={() => setSearchQuery('')}
              currentNavId="calendario"
              resultCount={normalizedSearch ? visibleCount : undefined}
            />
          </div>
        )}
        <div className="to-background pointer-events-none fixed bottom-0 left-0 z-49 h-12 w-full bg-linear-to-b from-transparent" />
      </div>
    </div>
  )
}
