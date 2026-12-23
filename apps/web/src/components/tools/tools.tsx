'use client'

import {
  CalendarBlankIcon,
  ClockIcon,
  GearSixIcon,
  MapTrifoldIcon,
  TagIcon,
  XIcon,
} from '@phosphor-icons/react'
import { useState } from 'react'

import { OptionGroup, type Option } from '@/components/option-group'
import { OptionsPanel } from '@/components/options-panel'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useTools } from '@/contexts/tools'
import { cn } from '@/lib/utils'
import type { Availability, GroupBy } from '@/types/tools'
import { getSelectedGradient } from '@/utils/get-gradient-color'

const GROUP_BY_OPTIONS: Option<GroupBy>[] = [
  {
    value: 'semester',
    label: 'Semestre',
    icon: <CalendarBlankIcon weight="bold" className="size-5" />,
  },
  {
    value: 'map',
    label: 'Mapa',
    icon: <MapTrifoldIcon weight="bold" className="size-5" />,
  },
  {
    value: 'branch',
    label: 'Vertente',
    icon: <TagIcon weight="bold" className="size-5" />,
  },
  {
    value: 'duration',
    label: 'Duração',
    icon: <ClockIcon weight="bold" className="size-5" />,
  },
]

const AVAILABILITY_OPTIONS: Option<Availability>[] = [
  { value: 'all', label: 'Todas' },
  { value: 'available', label: 'Disponíveis' },
  { value: 'unavailable', label: 'Indisponíveis' },
]

type ToolsProps = {
  /** O mapa não cabe na lista da agenda */
  excludeMap?: boolean
  /** Só o ícone, para cabeçalhos estreitos */
  isCompact?: boolean
}

/** Opções de visualização: como agrupar e quais disciplinas mostrar */
export function Tools({ excludeMap = false, isCompact = false }: ToolsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const {
    groupBy,
    selectGroupBy,
    availability,
    selectAvailability,
    highlightUnavailable,
    setHighlightUnavailable,
  } = useTools()

  const groupByOptions = GROUP_BY_OPTIONS.filter(
    ({ value }) => !excludeMap || value !== 'map',
  )

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {availability !== 'all' && (
        <button
          type="button"
          onClick={() => selectAvailability('all')}
          aria-label="Voltar a mostrar todas as disciplinas"
          className="flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#020618] transition-transform active:scale-95"
          style={{ background: getSelectedGradient() }}
        >
          {
            AVAILABILITY_OPTIONS.find(({ value }) => value === availability)
              ?.label
          }
          <XIcon weight="bold" className="size-3" />
        </button>
      )}

      <OptionsPanel
        title="Visualização"
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        side="bottom"
        align="end"
        className="w-96"
        trigger={
          <Button
            size="icon"
            variant="ghost"
            aria-label="Visualização"
            className={cn(
              'group rounded-full',
              !isCompact &&
                'sm:w-auto sm:gap-1.5 sm:border sm:border-border sm:bg-accent sm:px-3.5',
            )}
          >
            <GearSixIcon
              weight="bold"
              className="size-5 transition-transform group-data-[state=open]:rotate-90"
            />
            {!isCompact && (
              <span className="hidden text-[13px] sm:inline">Visualização</span>
            )}
          </Button>
        }
      >
        <OptionGroup
          title="Agrupar por"
          isSingle
          columns={groupByOptions.length}
          options={groupByOptions}
          selected={[excludeMap && groupBy === 'map' ? 'semester' : groupBy]}
          onToggle={selectGroupBy}
        />
        <div className="flex flex-col gap-2">
          <OptionGroup
            title="Disponibilidade"
            isSingle
            options={AVAILABILITY_OPTIONS}
            selected={[availability]}
            onToggle={selectAvailability}
          />
          <div className="flex min-h-11 items-center justify-between gap-3 text-sm">
            <span id="highlight-unavailable">
              Destacar disciplinas indisponíveis
            </span>
            <Switch
              aria-labelledby="highlight-unavailable"
              checked={highlightUnavailable}
              onCheckedChange={setHighlightUnavailable}
              className="data-[state=checked]:bg-cyan-400"
            />
          </div>
        </div>
      </OptionsPanel>
    </div>
  )
}
