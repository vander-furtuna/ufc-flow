'use client'

import { useState, useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { CampusSelector } from './components/campus-selector'
import { MealTabs } from './components/meal-tabs'
import { MealCard, countMealItems, filterMeal } from './components/meal-card'
import { RuEmptyState } from './components/ru-empty-state'
import { RuSkeleton } from './components/ru-skeleton'
import {
  ViewSwitcher,
  type ViewSwitcherOption,
} from '@/components/view-switcher'
import { WeekNavigator } from './components/week-navigator'
import { WeekMealTabs } from './components/week-meal-tabs'
import { WeekBoard, WeekSkeleton } from './components/week-board'
import { WeekDayStrip, type WeekDayInfo } from './components/week-day-strip'
import { RuOptionsMenu, RU_RECHARGE_URL } from './components/ru-options-menu'
import { ActiveFiltersBar } from './components/active-filters-bar'
import { FloyVegetarianHint } from './components/floy-vegetarian-hint'
import { useRuMenu } from '@/hooks/use-ru-menu'
import { useRuMenuWeek } from '@/hooks/use-ru-menu-week'
import {
  getFortalezaTodayDate,
  getMondayOfWeek,
  getWeekDaysRange,
} from '@/lib/ru-scraper'
import {
  DEFAULT_CAMPUS_ID,
  UFC_CAMPUSES,
  resolveCampusId,
  type CampusId,
  type MealType,
  type RUViewMode,
  type WeekMealFilter,
} from '@/types/ru'
import {
  ArrowSquareOutIcon,
  ArrowsClockwiseIcon,
  BroomIcon,
  CalendarBlankIcon,
  CoffeeIcon,
  ColumnsIcon,
  CreditCardIcon,
  ForkKnifeIcon,
  MoonIcon,
  WarningCircleIcon,
  type Icon,
} from '@phosphor-icons/react'
import { AppSearchBar } from '@/components/app-search-bar'
import { DietaryFilters } from './components/dietary-filters'
import type { DietaryType } from './components/dietary-badge'
import { cn } from '@/lib/utils'

const MEAL_COLUMNS: { type: MealType; label: string; icon: Icon }[] = [
  { type: 'desjejum', label: 'Desjejum', icon: CoffeeIcon },
  { type: 'almoco', label: 'Almoço', icon: ForkKnifeIcon },
  { type: 'jantar', label: 'Jantar', icon: MoonIcon },
]

/** "hoje às 10:42" ou "em 18/10 às 10:42", no fuso de Fortaleza. */
function formatUpdatedAt(updatedAt?: string): string | null {
  if (!updatedAt) return null
  const date = new Date(updatedAt)
  if (Number.isNaN(date.getTime())) return null

  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Fortaleza',
  }).format(date)
  const time = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Fortaleza',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)

  if (day === getFortalezaTodayDate()) return `hoje às ${time}`
  const [, mm, dd] = day.split('-')
  return `em ${dd}/${mm} às ${time}`
}

function getDefaultMealType(): MealType {
  const now = new Date()
  const hour = now.getHours()
  const minutes = now.getMinutes()
  const time = hour + minutes / 60

  if (time < 9.0) return 'desjejum'
  if (time <= 14.5) return 'almoco'
  return 'jantar'
}

// Mecanismo de subscrição reativa para localStorage com compatibilidade SSR pura
const storageListeners = new Set<() => void>()

function emitStorageChange() {
  for (const listener of storageListeners) {
    listener()
  }
}

function subscribeToStorage(callback: () => void) {
  storageListeners.add(callback)
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', callback)
  }
  return () => {
    storageListeners.delete(callback)
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', callback)
    }
  }
}

function getSavedCampus(): CampusId {
  if (typeof window === 'undefined') return DEFAULT_CAMPUS_ID
  try {
    return resolveCampusId(localStorage.getItem('ufc_flow_ru_campus'))
  } catch {
    // Ignora erro se localStorage inacessível
  }
  return DEFAULT_CAMPUS_ID
}

function getServerCampus(): CampusId {
  return DEFAULT_CAMPUS_ID
}

const VIEW_MODE_OPTIONS: ViewSwitcherOption<RUViewMode>[] = [
  {
    value: 'day',
    label: 'Dia',
    icon: CalendarBlankIcon,
    title: 'Visualizar cardápio do dia',
  },
  {
    value: 'week',
    label: 'Semana',
    icon: ColumnsIcon,
    title: 'Visualizar cardápio da semana em colunas',
  },
]

function getSavedViewMode(): RUViewMode {
  if (typeof window === 'undefined') return 'day'
  try {
    const saved = localStorage.getItem('ufc_flow_ru_view_mode')
    if (saved === 'day' || saved === 'week') {
      return saved
    }
  } catch {
    // Ignora erro
  }
  return 'day'
}

function getServerViewMode(): RUViewMode {
  return 'day'
}

export default function RestaurantePage() {
  // Sincronização segura de campus e modo de visualização com useSyncExternalStore
  // No SSR e na hidratação inicial, o React usa getServerSnapshot (valores determinísticos),
  // eliminando qualquer possibilidade de erro de hidratação.
  const selectedCampusId = useSyncExternalStore(
    subscribeToStorage,
    getSavedCampus,
    getServerCampus,
  )

  const viewMode = useSyncExternalStore(
    subscribeToStorage,
    getSavedViewMode,
    getServerViewMode,
  )

  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  // Estados da visão de Dia
  const [selectedDate, setSelectedDate] = useState<string | undefined>(
    undefined,
  )
  const [userSelectedMeal, setUserSelectedMeal] = useState<MealType | null>(
    null,
  )

  // Estados da visão de Semana
  const [selectedWeekDate, setSelectedWeekDate] = useState<string | undefined>(
    undefined,
  )
  const [weekMealFilter, setWeekMealFilter] = useState<WeekMealFilter>('almoco')

  // Filtros de busca e restrição alimentar compartilhados
  const [searchQuery, setSearchQuery] = useState('')
  const [onlyVegetarian, setOnlyVegetarian] = useState(false)
  const [glutenFree, setGlutenFree] = useState(false)
  const [lactoseFree, setLactoseFree] = useState(false)

  const isDietaryActive = (type: DietaryType) => {
    if (type === 'vegetarian') return onlyVegetarian
    if (type === 'gluten') return glutenFree
    if (type === 'lactose') return lactoseFree
    return false
  }

  const toggleDietaryFilter = (type: DietaryType) => {
    if (type === 'vegetarian') setOnlyVegetarian((v) => !v)
    else if (type === 'gluten') setGlutenFree((v) => !v)
    else if (type === 'lactose') setLactoseFree((v) => !v)
  }

  const clearDietaryFilters = () => {
    setOnlyVegetarian(false)
    setGlutenFree(false)
    setLactoseFree(false)
  }

  const isAnyDietaryActive = onlyVegetarian || glutenFree || lactoseFree

  // Persiste campus selecionado e emite atualização
  const handleSelectCampus = (id: CampusId) => {
    try {
      localStorage.setItem('ufc_flow_ru_campus', String(id))
      emitStorageChange()
    } catch {
      // Ignora erro
    }
  }

  // Persiste modo de visualização e emite atualização
  const handleSelectViewMode = (mode: RUViewMode) => {
    try {
      localStorage.setItem('ufc_flow_ru_view_mode', mode)
      emitStorageChange()
    } catch {
      // Ignora erro
    }
  }

  // Transição rápida de uma coluna da semana para o dia detalhado
  const handleSelectDayFromWeek = (date: string) => {
    setSelectedDate(date)
    handleSelectViewMode('day')
  }

  // Hook de busca do cardápio diário via TanStack Query e IndexedDB
  const {
    data: dayData,
    isLoading: isDayLoading,
    isError: isDayError,
    error: dayError,
    refetch: refetchDay,
    isFetching: isDayFetching,
  } = useRuMenu({
    campusId: selectedCampusId,
    date: selectedDate,
  })

  const today = getFortalezaTodayDate()
  const currentDate = dayData?.date || selectedDate || today

  // Dias úteis da semana do dia aberto, para a faixa de dias
  const dayWeek = useMemo(() => getWeekDaysRange(currentDate), [currentDate])

  // Hook de busca do cardápio semanal. Na visão de Dia ele alimenta a faixa
  // da semana (dias sem cardápio e, no desktop, o prato principal de cada dia).
  const {
    data: weekData,
    isLoading: isWeekLoading,
    isError: isWeekError,
    error: weekError,
    refetch: refetchWeek,
    isFetching: isWeekFetching,
  } = useRuMenuWeek({
    campusId: selectedCampusId,
    date:
      viewMode === 'week' ? selectedWeekDate || selectedDate : dayWeek.monday,
  })

  // Refeição ativa diária calculada de forma pura e reativa
  const activeMeal: MealType = useMemo(() => {
    if (userSelectedMeal) return userSelectedMeal

    if (dayData?.meals && !dayData.isClosedOrEmpty) {
      const defaultMeal = isClient ? getDefaultMealType() : 'almoco'
      const currentMealData = dayData.meals[defaultMeal]
      if (currentMealData && !currentMealData.isEmpty) return defaultMeal

      if (dayData.meals.almoco && !dayData.meals.almoco.isEmpty) return 'almoco'
      if (dayData.meals.jantar && !dayData.meals.jantar.isEmpty) return 'jantar'
      if (dayData.meals.desjejum && !dayData.meals.desjejum.isEmpty)
        return 'desjejum'

      return defaultMeal
    }

    return isClient ? getDefaultMealType() : 'almoco'
  }, [userSelectedMeal, dayData, isClient])

  const currentCampusInfo = useMemo(
    () =>
      UFC_CAMPUSES.find((c) => c.id === selectedCampusId) || UFC_CAMPUSES[0],
    [selectedCampusId],
  )

  const isToday = currentDate === today

  // Refeição do horário, destacada no desktop com o selo "agora"
  const mealNow: MealType | null =
    isClient && isToday ? getDefaultMealType() : null

  const currentMonday = useMemo(() => getMondayOfWeek(), [])
  const isCurrentWeek = useMemo(() => {
    if (!selectedWeekDate) return true
    return getMondayOfWeek(selectedWeekDate) === currentMonday
  }, [selectedWeekDate, currentMonday])

  const isFetching = viewMode === 'week' ? isWeekFetching : isDayFetching
  const isLoading = viewMode === 'week' ? isWeekLoading : isDayLoading

  // Informações de cada dia da faixa: se tem cardápio e o prato principal
  const dayInfo = useMemo(() => {
    if (!weekData || weekData.weekStartDate !== dayWeek.monday) return undefined
    const info: Record<string, WeekDayInfo> = {}
    for (const day of weekData.days) {
      const principal = day.meals.almoco?.categories.find((cat) =>
        cat.category.toLowerCase().includes('principal'),
      )
      info[day.date] = {
        hasMenu: !day.isClosedOrEmpty,
        preview: principal?.items[0]?.name,
      }
    }
    return info
  }, [weekData, dayWeek.monday])

  // Quantos itens do dia os filtros de dieta esconderam
  const hiddenByDietaryCount = useMemo(() => {
    if (!dayData?.meals || !isAnyDietaryActive) return 0
    return MEAL_COLUMNS.reduce((acc, { type }) => {
      const meal = dayData.meals[type]
      if (!meal || meal.isEmpty) return acc
      const visible = filterMeal({
        meal,
        onlyVegetarian,
        glutenFree,
        lactoseFree,
      }).totalItemsCount
      return acc + countMealItems(meal) - visible
    }, 0)
  }, [dayData, isAnyDietaryActive, onlyVegetarian, glutenFree, lactoseFree])

  const updatedLabel = formatUpdatedAt(
    viewMode === 'week' ? weekData?.updatedAt : dayData?.updatedAt,
  )

  // Verifica disponibilidade de refeições na semana para habilitar as abas
  const weekHasDesjejum = useMemo(() => {
    return Boolean(
      weekData?.days.some((d) => d.meals.desjejum && !d.meals.desjejum.isEmpty),
    )
  }, [weekData])

  const weekHasAlmoco = useMemo(() => {
    return Boolean(
      weekData?.days.some((d) => d.meals.almoco && !d.meals.almoco.isEmpty),
    )
  }, [weekData])

  const weekHasJantar = useMemo(() => {
    return Boolean(
      weekData?.days.some((d) => d.meals.jantar && !d.meals.jantar.isEmpty),
    )
  }, [weekData])

  const showDayMeals =
    viewMode === 'day' && !isDayLoading && !isDayError && dayData

  return (
    <div className="flex min-h-dvh w-full justify-center px-3 pt-2 pb-28 sm:px-6 sm:pt-6">
      <div
        className={cn(
          'flex w-full flex-col gap-4 transition-all duration-300 sm:gap-5',
          viewMode === 'week' ? 'max-w-7xl' : 'max-w-5xl',
        )}
      >
        {/* Header: o que se usa sempre fica à mostra; o resto vai para o ⋯ */}
        <header className="flex h-14 w-full shrink-0 items-center gap-1.5 sm:h-16 sm:gap-2">
          <Link href="/" aria-label="Retornar para o início">
            <Logo className="h-9 sm:h-12" isResponsive />
          </Link>

          <div className="flex-1" />

          <CampusSelector
            selectedCampusId={selectedCampusId}
            onSelectCampus={handleSelectCampus}
            disabled={isLoading || isFetching}
          />
          <ViewSwitcher
            options={VIEW_MODE_OPTIONS}
            value={viewMode}
            onValueChange={handleSelectViewMode}
            ariaLabel="Modo de visualização do cardápio"
            disabled={isLoading || isFetching}
            className="hidden sm:flex"
          />
          <RuOptionsMenu
            viewMode={viewMode}
            onSelectViewMode={handleSelectViewMode}
          />
        </header>

        {/* Título */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-clash text-[28px] leading-tight font-semibold tracking-tight text-foreground sm:text-4xl">
              Cardápio do RU
            </h1>
            <p className="mt-0.5 hidden text-sm text-muted-foreground sm:block">
              {currentCampusInfo.fullName}
              {currentCampusInfo.units &&
                ` · ${currentCampusInfo.units.join(', ')}`}
            </p>
          </div>

          {isFetching && !isLoading && (
            <div className="flex shrink-0 animate-pulse items-center gap-1.5 pb-1 text-xs text-muted-foreground">
              <ArrowsClockwiseIcon
                weight="bold"
                className="size-3.5 animate-spin"
              />
              <span className="hidden sm:inline">Atualizando cardápio...</span>
            </div>
          )}
        </div>

        {/* Navegação: faixa da semana (Dia) ou navegador de semanas (Semana) */}
        {viewMode === 'day' ? (
          <WeekDayStrip
            days={dayWeek.allDays}
            selectedDate={currentDate}
            today={today}
            dayInfo={dayInfo}
            onSelectDay={(date) => setSelectedDate(date)}
            onPrevWeek={() => setSelectedDate(dayWeek.prevWeek)}
            onNextWeek={() => setSelectedDate(dayWeek.nextWeek)}
            onResetToday={() => setSelectedDate(undefined)}
            disabled={isDayLoading}
          />
        ) : (
          <WeekNavigator
            label={weekData?.label}
            weekStartDate={
              weekData?.weekStartDate ||
              (selectedWeekDate
                ? getMondayOfWeek(selectedWeekDate)
                : currentMonday)
            }
            prevWeekDate={weekData?.prevWeekDate || null}
            nextWeekDate={weekData?.nextWeekDate || null}
            onNavigate={(newDate) => setSelectedWeekDate(newDate)}
            onResetCurrentWeek={() => setSelectedWeekDate(undefined)}
            isCurrentWeek={isCurrentWeek}
            isLoading={isWeekLoading}
          />
        )}

        {/* Abas de Refeições. No Dia elas ficam presas no topo ao rolar e
            somem no desktop, que mostra as 3 refeições lado a lado. */}
        {viewMode === 'day'
          ? showDayMeals &&
            !dayData.isClosedOrEmpty && (
              <div className="sticky top-0 z-30 -mx-3 bg-background/95 px-3 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
                <MealTabs
                  activeMeal={activeMeal}
                  onSelectMeal={(m) => setUserSelectedMeal(m)}
                  hasDesjejum={Boolean(
                    dayData.meals.desjejum && !dayData.meals.desjejum.isEmpty,
                  )}
                  hasAlmoco={Boolean(
                    dayData.meals.almoco && !dayData.meals.almoco.isEmpty,
                  )}
                  hasJantar={Boolean(
                    dayData.meals.jantar && !dayData.meals.jantar.isEmpty,
                  )}
                />
              </div>
            )
          : !isWeekLoading &&
            weekData && (
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <WeekMealTabs
                  activeMealFilter={weekMealFilter}
                  onSelectMealFilter={setWeekMealFilter}
                  hasDesjejum={weekHasDesjejum}
                  hasAlmoco={weekHasAlmoco}
                  hasJantar={weekHasJantar}
                />
              </div>
            )}

        {/* Filtros de dieta ligados, com quantos itens esconderam */}
        <ActiveFiltersBar
          isDietaryActive={isDietaryActive}
          onToggleFilter={toggleDietaryFilter}
          onClearAll={clearDietaryFilters}
          hiddenCount={viewMode === 'day' ? hiddenByDietaryCount : undefined}
        />

        {showDayMeals && !dayData.isClosedOrEmpty && (
          <FloyVegetarianHint
            meals={dayData.meals}
            activeMeal={activeMeal}
            glutenFree={glutenFree}
            lactoseFree={lactoseFree}
            onSelectMeal={(m) => setUserSelectedMeal(m)}
          />
        )}

        {/* Conteúdo Principal do Cardápio */}
        <main className="h-full w-full">
          {viewMode === 'day' ? (
            isDayLoading ? (
              <RuSkeleton />
            ) : isDayError ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 p-8 text-center">
                <WarningCircleIcon
                  weight="bold"
                  className="mb-2 size-8 text-destructive"
                />
                <h3 className="text-base font-semibold text-foreground">
                  Falha ao carregar o cardápio do dia
                </h3>
                <p className="mt-1 max-w-md text-xs text-muted-foreground">
                  {dayError?.message ||
                    'O servidor da UFC pode estar temporariamente indisponível.'}
                </p>
                <button
                  type="button"
                  onClick={() => refetchDay()}
                  className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-all hover:bg-primary/90"
                >
                  Tentar novamente
                </button>
              </div>
            ) : dayData?.isClosedOrEmpty ? (
              <RuEmptyState
                message={dayData.emptyMessage}
                nextDate={dayData.nextDate}
                nextLabel={dayData.nextLabel}
                onNavigateNext={() =>
                  dayData.nextDate && setSelectedDate(dayData.nextDate)
                }
                onResetToday={() => setSelectedDate(undefined)}
                isToday={isToday}
              />
            ) : dayData ? (
              <div className="grid items-start gap-6 lg:grid-cols-3 lg:gap-4">
                {MEAL_COLUMNS.map(({ type, label, icon: MealIcon }) => {
                  const isNow = mealNow === type

                  return (
                    <section
                      key={type}
                      aria-label={label}
                      className={cn(
                        'flex-col gap-4 lg:flex lg:rounded-3xl lg:p-5',
                        type === activeMeal ? 'flex' : 'hidden',
                        isNow
                          ? 'lg:border-2 lg:border-primary'
                          : 'lg:border lg:border-border',
                      )}
                    >
                      <header className="hidden items-center gap-2.5 lg:flex">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-foreground/90">
                          <MealIcon weight="bold" className="size-4.5" />
                        </span>
                        <h2 className="flex-1 font-clash text-xl font-semibold text-foreground">
                          {label}
                        </h2>
                        {isNow && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-800 dark:text-cyan-200">
                            <span
                              aria-hidden
                              className="size-1.5 rounded-full bg-cyan-700 dark:bg-cyan-400"
                            />
                            agora
                          </span>
                        )}
                      </header>

                      <MealCard
                        meal={dayData.meals[type]}
                        searchQuery={searchQuery}
                        onlyVegetarian={onlyVegetarian}
                        glutenFree={glutenFree}
                        lactoseFree={lactoseFree}
                      />
                    </section>
                  )
                })}
              </div>
            ) : null
          ) : isWeekLoading ? (
            <WeekSkeleton />
          ) : isWeekError ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 p-8 text-center">
              <WarningCircleIcon
                weight="bold"
                className="mb-2 size-8 text-destructive"
              />
              <h3 className="text-base font-semibold text-foreground">
                Falha ao carregar o cardápio da semana
              </h3>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                {weekError?.message ||
                  'O servidor da UFC pode estar temporariamente indisponível.'}
              </p>
              <button
                type="button"
                onClick={() => refetchWeek()}
                className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-all hover:bg-primary/90"
              >
                Tentar novamente
              </button>
            </div>
          ) : weekData ? (
            <WeekBoard
              week={weekData}
              activeMealFilter={weekMealFilter}
              searchQuery={searchQuery}
              onlyVegetarian={onlyVegetarian}
              glutenFree={glutenFree}
              lactoseFree={lactoseFree}
              onSelectDay={handleSelectDayFromWeek}
            />
          ) : null}
        </main>

        {/* Rodapé: hora da última leitura e recarga do cartão */}
        <footer className="flex flex-wrap items-center gap-3">
          {updatedLabel && (
            <p className="min-w-48 flex-1 text-[13px] text-muted-foreground">
              Atualizado {updatedLabel}, a partir do site da UFC.
            </p>
          )}
          <a
            href={RU_RECHARGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-3 rounded-2xl border border-border px-3 py-2.5 text-foreground transition-colors hover:bg-accent sm:w-auto"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-foreground/90">
              <CreditCardIcon weight="bold" className="size-4.5" />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="text-sm font-semibold">
                Recarregar cartão do RU
              </span>
              <span className="text-xs text-muted-foreground">
                Abre o SI3 da UFC
              </span>
            </span>
            <ArrowSquareOutIcon
              weight="bold"
              className="size-4.5 text-muted-foreground"
            />
          </a>
        </footer>
      </div>

      {/* Dock Inferior Flutuante Padrão UFC Flow */}
      <div className="fixed bottom-8 left-0 z-50 flex w-full justify-center px-4">
        <AppSearchBar
          placeholder="Buscar no cardápio..."
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery('')}
          currentNavId="restaurante"
          isFilterActive={isAnyDietaryActive}
          filterToolbar={
            <>
              <div className="relative flex min-w-0 flex-1">
                <DietaryFilters
                  isDietaryActive={isDietaryActive}
                  onToggleFilter={toggleDietaryFilter}
                />
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div className="h-4 w-px bg-muted-foreground/50" />
                <button
                  type="button"
                  onClick={clearDietaryFilters}
                  className="text-foreground/90 transition-all ease-in-out hover:text-foreground not-disabled:active:scale-90 disabled:opacity-40"
                  disabled={!isAnyDietaryActive}
                  title="Limpar filtros"
                  aria-label="Limpar filtros de dieta"
                >
                  <BroomIcon weight="bold" className="size-4 sm:size-5" />
                </button>
              </div>
            </>
          }
        />
      </div>
      <div className="pointer-events-none fixed bottom-0 z-49 h-12 w-full bg-linear-to-b from-transparent to-background" />
    </div>
  )
}
