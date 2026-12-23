import { PopupTrigger } from '@/components/filter/popups/popup-trigger'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useTools } from '@/contexts/tools'
import type { GroupBy } from '@/types/tools'
import { SquaresFourIcon } from '@phosphor-icons/react'

const options = [
  { value: 'semester', label: 'Semestre' },
  { value: 'map', label: 'Mapa' },
  { value: 'branch', label: 'Vertente' },
  { value: 'duration', label: 'Duração' },
]

type GroupByPopupProps = {
  /** O mapa não cabe na lista da agenda */
  excludeMap?: boolean
}

export function GroupByPopup({ excludeMap = false }: GroupByPopupProps) {
  const { selectGroupBy, groupBy } = useTools()
  const visibleOptions = options.filter(
    ({ value }) => !excludeMap || value !== 'map',
  )

  const handleSelectGroupBy = (value: GroupBy) => {
    selectGroupBy(value)
  }

  return (
    <Popover>
      <PopoverTrigger asChild className="group">
        <PopupTrigger
          icon={<SquaresFourIcon weight="bold" className="size-4" />}
          label="Agrupar por"
        />
      </PopoverTrigger>
      <PopoverContent
        className="border-border bg-accent/50 flex w-fit flex-col gap-4 backdrop-blur-md"
        side="top"
      >
        <strong className="text-foreground text-center">Agrupar por</strong>

        <RadioGroup
          defaultValue={excludeMap && groupBy === 'map' ? 'semester' : groupBy}
          onValueChange={handleSelectGroupBy}
          className="gap-3"
        >
          {visibleOptions.map((option) => (
            <div className="flex items-center gap-3" key={option.value}>
              <RadioGroupItem value={option.value} id={option.value} />
              <Label htmlFor={option.value}>{option.label}</Label>
            </div>
          ))}
        </RadioGroup>
      </PopoverContent>
    </Popover>
  )
}
