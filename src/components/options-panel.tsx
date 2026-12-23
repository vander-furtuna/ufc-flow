'use client'

import { XIcon } from '@phosphor-icons/react'
import type { ComponentProps, ReactNode, RefObject } from 'react'

import { useMediaQuery } from '@/hooks/use-media-query'
import { cn } from '@/lib/utils'

import { Button } from './ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from './ui/popover'

type OptionsPanelProps = Pick<
  ComponentProps<typeof PopoverContent>,
  'side' | 'align'
> & {
  /** Uma linha pequena acima do título */
  eyebrow?: string
  title: string
  /** O botão que abre e fecha o painel */
  trigger: ReactNode
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** No computador, o elemento em que o painel se apoia, se não for o botão */
  anchorRef?: RefObject<HTMLElement | null>
  footer?: ReactNode
  className?: string
  children: ReactNode
}

/** Vidro do Flow: levemente transparente, com o fundo desfocado */
const GLASS = 'bg-accent/65 gap-0 overflow-hidden p-0 backdrop-blur-lg'

/** Painel de opções: flutua no computador e sobe da base no celular */
export function OptionsPanel({
  eyebrow,
  title,
  trigger,
  isOpen,
  onOpenChange,
  anchorRef,
  footer,
  className,
  children,
  ...position
}: OptionsPanelProps) {
  const isWide = useMediaQuery('(min-width: 640px)')

  const eyebrowLine = eyebrow && (
    <span className="text-muted-foreground block font-sans text-[13px] font-medium">
      {eyebrow}
    </span>
  )

  const body = (
    <>
      <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-1 pb-5">
        {children}
      </div>
      {footer && (
        <div className="flex shrink-0 gap-2 border-t px-5 pt-3 pb-4">
          {footer}
        </div>
      )}
    </>
  )

  if (!isWide) {
    return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent
          side="bottom"
          className={GLASS}
          aria-describedby={undefined}
        >
          <DialogTitle className="font-clash shrink-0 px-5 pt-5 pb-2 text-xl leading-tight">
            {eyebrowLine}
            {title}
          </DialogTitle>
          {body}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      {anchorRef && (
        <PopoverAnchor virtualRef={anchorRef as RefObject<HTMLElement>} />
      )}
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        aria-label={title}
        sideOffset={8}
        collisionPadding={16}
        className={cn(
          GLASS,
          'flex max-h-(--radix-popover-content-available-height) flex-col rounded-[28px] shadow-xl',
          className,
        )}
        {...position}
      >
        <div
          className={cn(
            'flex shrink-0 items-center justify-between py-2 pr-2.5 pl-5',
            eyebrow && 'pt-4 pb-3',
          )}
        >
          <strong className="font-clash text-xl leading-tight font-semibold">
            {eyebrowLine}
            {title}
          </strong>
          <Button
            size="icon"
            variant="ghost"
            className="rounded-full"
            aria-label="Fechar"
            onClick={() => onOpenChange(false)}
          >
            <XIcon weight="bold" className="size-4.5" />
          </Button>
        </div>
        {body}
      </PopoverContent>
    </Popover>
  )
}
