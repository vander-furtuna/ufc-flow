'use client'

import { useClass } from '@/contexts/class'
import { useSchedule } from '@/contexts/schedule'
import { CaretUpIcon, QuestionIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { ModeToggle } from '@/components/theme-toggle'
import { useMediaQuery } from '@/hooks/use-media-query'
import { SubjectsSearchBar } from './subjects-search-bar'
import { CourseHeader } from './course-header'
import { ScheduleControls } from './schedule-controls'
import { SubjectsList } from './subjects-list'
import { OtherCoursesPanel } from './other-courses-panel'
import { cn } from '@/lib/utils'

export type SidebarTab = 'own' | 'others'

function SidebarTabs({
  tab,
  onChange,
  extraCount,
}: {
  tab: SidebarTab
  onChange: (tab: SidebarTab) => void
  extraCount: number
}) {
  const options: { value: SidebarTab; label: string }[] = [
    { value: 'own', label: 'Seu curso' },
    {
      value: 'others',
      label: extraCount > 0 ? `Outros cursos (${extraCount})` : 'Outros cursos',
    },
  ]

  return (
    <div
      role="tablist"
      aria-label="Disciplinas"
      id="tour-sidebar-tabs"
      className="bg-accent/60 border-border/60 flex w-full shrink-0 rounded-full border p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={tab === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'text-muted-foreground flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
            tab === option.value && 'bg-background text-foreground shadow-sm',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function SubjectsSidebar({
  onDownloadSchedule,
  startTutorial,
  wasTutorialShown,
  tab: controlledTab,
  onTabChange,
  tourLayout,
}: {
  onDownloadSchedule?: () => void
  startTutorial?: () => void
  wasTutorialShown?: boolean
  // A página controla a aba para o tutorial poder trocar de aba
  tab?: SidebarTab
  onTabChange?: (tab: SidebarTab) => void
  // Durante o tutorial no celular, abre ou fecha a gaveta conforme o passo
  tourLayout?: 'sidebar-focus' | 'calendar-focus' | 'balanced'
}) {
  const isMobile = useMediaQuery('(max-width: 768px)')
  const [isMobileMenuOpen, setIsMobileMenuExpanded] = useState(false)
  const isMobileMenuExpanded =
    tourLayout === 'sidebar-focus'
      ? true
      : tourLayout === 'calendar-focus'
        ? false
        : isMobileMenuOpen

  const { isClassLoading } = useClass()
  const { currentSchedule } = useSchedule()
  const [localTab, setLocalTab] = useState<SidebarTab>('own')
  const tab = controlledTab ?? localTab
  const setTab = (next: SidebarTab) => {
    setLocalTab(next)
    onTabChange?.(next)
  }
  const extraCount = currentSchedule?.extraCourseIds?.length ?? 0
  const tabs = (
    <SidebarTabs tab={tab} onChange={setTab} extraCount={extraCount} />
  )

  return isMobile ? (
    <div className="absolute bottom-0 z-500 flex h-fit max-h-dvh w-full flex-col items-center justify-end transition-all">
      <div className="bg-card/70 flex w-full items-center gap-2 rounded-t-md border px-3 py-3 backdrop-blur-md">
        <Link href="/" aria-label="Home">
          <Logo className="h-9" iconOnly />
        </Link>
        <ScheduleControls onDownloadSchedule={onDownloadSchedule} isMobile />
        <button
          className="bg-accent text-foreground/90 hover:bg-accent/80 group/mobile-menu relative flex size-10 shrink-0 items-center justify-center rounded-full border transition-all"
          data-state={isMobileMenuExpanded ? 'expanded' : 'collapsed'}
          onClick={() => setIsMobileMenuExpanded(!isMobileMenuOpen)}
        >
          <CaretUpIcon
            weight="bold"
            className="size-5 transition-all group-data-[state=expanded]/mobile-menu:rotate-180"
          />
        </button>
      </div>
      <div
        className="bg-background/70 relative flex h-0 w-full flex-col gap-4 overflow-y-auto py-0 backdrop-blur-md transition-all duration-300 data-[state=expanded]:h-[75dvh]"
        data-state={isMobileMenuExpanded ? 'expanded' : 'collapsed'}
      >
        <div className="no-scrollbar relative flex size-full flex-col gap-4 overflow-y-auto px-4 py-4 pb-20">
          {isClassLoading && (
            <div className="bg-background/60 absolute inset-0 z-50 flex items-center justify-center backdrop-blur-xs">
              <div className="flex flex-col items-center gap-2">
                <div className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"></div>
                <span className="text-muted-foreground animate-pulse text-xs font-semibold">
                  Carregando turmas...
                </span>
              </div>
            </div>
          )}
          <CourseHeader isMobile onShowExtras={() => setTab('others')} />
          {tabs}
          {tab === 'own' ? <SubjectsList showLine /> : <OtherCoursesPanel />}
          <SubjectsSearchBar className="fixed" />
          <div className="to-background fixed bottom-0 left-1/2 z-400 h-12 w-full -translate-x-1/2 bg-linear-to-b from-transparent"></div>
        </div>
      </div>
    </div>
  ) : (
    <aside
      className="calendar-scrollbar relative hidden min-h-0 flex-1 shrink-0 flex-col overflow-y-auto px-6 pt-6 md:flex md:overflow-y-hidden"
      id="tour-subject-list"
    >
      <header className="flex w-full shrink-0 items-center justify-between">
        <Link href="/" aria-label="Home">
          <Logo className="h-10" isResponsive id="tour-return" />
        </Link>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={startTutorial}
            className="relative"
          >
            {!wasTutorialShown && (
              <div className="absolute top-2 right-2 size-2 animate-pulse rounded-full bg-amber-500 dark:bg-yellow-400" />
            )}
            <QuestionIcon
              weight="bold"
              className="text-muted-foreground size-5"
            />
          </Button>
          <ModeToggle />
        </div>
      </header>
      <div className="border-border/50 mt-6 flex w-full flex-col gap-3 border-b pb-3">
        <CourseHeader onShowExtras={() => setTab('others')} />

        <div className="flex w-full flex-col gap-2">
          <ScheduleControls onDownloadSchedule={onDownloadSchedule} />
        </div>
        {tabs}
      </div>
      <div className="no-scrollbar relative flex h-full flex-col gap-4 pb-20 md:overflow-y-auto">
        {isClassLoading && (
          <div className="bg-background/60 absolute inset-0 z-50 flex items-center justify-center backdrop-blur-xs">
            <div className="flex flex-col items-center gap-2">
              <div className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"></div>
              <span className="text-muted-foreground animate-pulse text-xs font-semibold">
                Carregando turmas...
              </span>
            </div>
          </div>
        )}
        {tab === 'own' ? <SubjectsList /> : <OtherCoursesPanel />}
      </div>
      <SubjectsSearchBar />
      <div className="to-background absolute bottom-0 left-1/2 z-300 h-12 w-full -translate-x-1/2 bg-linear-to-b from-transparent"></div>
    </aside>
  )
}
