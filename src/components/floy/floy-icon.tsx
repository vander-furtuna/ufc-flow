import { useId, type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type FloyIconProps = Omit<ComponentProps<'svg'>, 'width' | 'height'> & {
  size?: number
}

/**
 * Floy em tamanho pequeno (16 a 64 px): sem vidro nem desfoque, com o gradiente
 * fixo das três cores e olhos maiores, para continuar legível em 16 px.
 * Desenho do símbolo "Floy / Ícone" do design system.
 */
export function FloyIcon({ size = 24, className, ...props }: FloyIconProps) {
  const gradientId = `floy-icon-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      className={cn('shrink-0', className)}
      {...props}
    >
      <path
        d="M37.2672 12.384L51.8208 26.9376C54.7296 29.8464 54.7296 34.5632 51.8208 37.472L37.2672 52.0256C34.3584 54.9344 29.6416 54.9344 26.7328 52.0256L12.1792 37.472C9.2704 34.5632 9.2704 29.8464 12.1792 26.9376L26.7328 12.384C29.6416 9.4752 34.3584 9.4752 37.2672 12.384Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M28.32 26.4C28.32 25.0745 27.2455 24 25.92 24C24.5945 24 23.52 25.0745 23.52 26.4V31.2C23.52 32.5255 24.5945 33.6 25.92 33.6C27.2455 33.6 28.32 32.5255 28.32 31.2V26.4Z"
        style={{ fill: 'var(--floy-eye)' }}
      />
      <path
        d="M40.48 26.4C40.48 25.0745 39.4055 24 38.08 24C36.7545 24 35.68 25.0745 35.68 26.4V31.2C35.68 32.5255 36.7545 33.6 38.08 33.6C39.4055 33.6 40.48 32.5255 40.48 31.2V26.4Z"
        style={{ fill: 'var(--floy-eye)' }}
      />
      <defs>
        <linearGradient
          id={gradientId}
          x1="9.6"
          y1="9.6"
          x2="54.4"
          y2="57.6"
          gradientUnits="userSpaceOnUse"
        >
          <stop style={{ stopColor: 'var(--floy-cyan)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--floy-green)' }} />
          <stop offset="1" style={{ stopColor: 'var(--floy-amber)' }} />
        </linearGradient>
      </defs>
    </svg>
  )
}
