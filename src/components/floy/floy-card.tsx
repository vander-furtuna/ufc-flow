'use client'

import { motion, useReducedMotion } from 'motion/react'
import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { Floy } from './floy'
import { FLOY_ICON_MAX_SIZE, type FloyState } from './floy-geometry'
import { FloyMini } from './floy-mini'

type FloyCardProps = {
  state: FloyState
  title?: string
  children: ReactNode
  actions?: ReactNode
  /** Tamanho do Floy dentro do card (o Figma usa 96 px). */
  floySize?: number
  className?: string
}

/**
 * Card de vidro em que o Floy fala com o aluno ("Floy · card do agente" no
 * Figma). Para animar a saída, renderize dentro de um `AnimatePresence`.
 */
export function FloyCard({
  state,
  title = 'Floy',
  children,
  actions,
  floySize = 96,
  className,
}: FloyCardProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.output
      initial={
        reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className={cn(
        'bg-background/70 border-border/80 flex items-center gap-4 rounded-3xl border py-4 pr-5 pl-4 shadow-lg backdrop-blur-[6px]',
        className,
      )}
    >
      {/* Abaixo de 64 px entra o Floy pequeno, que ainda muda por estado */}
      {floySize < FLOY_ICON_MAX_SIZE ? (
        <FloyMini state={state} size={floySize} />
      ) : (
        <Floy state={state} size={floySize} decorative />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="text-foreground text-sm font-semibold">{title}</p>
        <p className="text-sm text-slate-700 dark:text-slate-300">{children}</p>
        {actions && (
          <div className="flex flex-wrap gap-2 pt-0.5">{actions}</div>
        )}
      </div>
    </motion.output>
  )
}

type FloyCardActionProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary'
}

export function FloyCardAction({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: FloyCardActionProps) {
  return (
    <button
      type={type}
      className={cn(
        'focus-visible:ring-ring rounded-full px-3.5 py-[7px] text-[13px] font-medium transition-colors focus-visible:ring-2 focus-visible:outline-hidden',
        variant === 'primary'
          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        className,
      )}
      {...props}
    />
  )
}
