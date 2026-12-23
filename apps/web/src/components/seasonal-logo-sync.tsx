'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import {
  getMsUntilNextDay,
  getSeasonalLogo,
  SEASONAL_LOGO_ATTRIBUTE,
  type SeasonalLogoId,
} from '@/utils/seasonal-logo'

// O ícone da aba usa um desenho mais simples, que se lê em 16 px.
const FAVICONS: Record<SeasonalLogoId, string> = {
  natal: '/favicon-natal.png',
  'ano-novo': '/favicon-ano-novo.png',
}

function applyFavicon(seasonalLogo: SeasonalLogoId | null) {
  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')

  for (const link of links) {
    link.dataset.defaultHref ??= link.getAttribute('href') ?? ''
    link.dataset.defaultType ??= link.type

    const href = seasonalLogo
      ? FAVICONS[seasonalLogo]
      : link.dataset.defaultHref
    if (link.getAttribute('href') === href) continue

    link.type = seasonalLogo ? 'image/png' : link.dataset.defaultType
    link.href = href
  }
}

function applySeasonalLogo() {
  const seasonalLogo = getSeasonalLogo(Date.now())
  const root = document.documentElement

  if (seasonalLogo) root.setAttribute(SEASONAL_LOGO_ATTRIBUTE, seasonalLogo)
  else root.removeAttribute(SEASONAL_LOGO_ATTRIBUTE)

  applyFavicon(seasonalLogo)
}

/**
 * Mantém o logo comemorativo certo em abas que ficam abertas: confere à
 * meia-noite do Ceará e quando a pessoa volta para a aba.
 */
export function SeasonalLogoSync() {
  const pathname = usePathname()

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>

    const sync = () => {
      applySeasonalLogo()
      clearTimeout(timer)
      timer = setTimeout(sync, getMsUntilNextDay(Date.now()))
    }

    const syncWhenVisible = () => {
      if (document.visibilityState === 'visible') sync()
    }

    sync()
    document.addEventListener('visibilitychange', syncWhenVisible)

    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', syncWhenVisible)
    }
  }, [pathname])

  return null
}
