export type SeasonalLogoId = 'natal' | 'ano-novo'

type SeasonalLogoPeriod = {
  id: SeasonalLogoId
  /** Primeiro dia no ar, em MM-DD. */
  start: string
  /** Último dia no ar, em MM-DD, até as 23h59. */
  end: string
}

/**
 * Períodos dos logos comemorativos. Valem para todo ano e são o único lugar a
 * mexer para mudar as datas. Um período pode atravessar a virada do ano.
 */
export const SEASONAL_LOGO_PERIODS: SeasonalLogoPeriod[] = [
  { id: 'natal', start: '12-01', end: '12-25' },
  { id: 'ano-novo', start: '12-26', end: '01-01' },
]

/** Atributo do <html> que diz ao CSS qual logo mostrar. */
export const SEASONAL_LOGO_ATTRIBUTE = 'data-seasonal-logo'

const DAY_IN_MS = 24 * 60 * 60 * 1000

// O Ceará fica em UTC-3 o ano inteiro, sem horário de verão. O deslocamento
// fixo faz a troca seguir o horário daqui em qualquer fuso do aparelho.
const FORTALEZA_OFFSET_IN_MS = -3 * 60 * 60 * 1000

/** Logo comemorativo do momento, ou `null` quando é o logo normal. */
export function getSeasonalLogo(now: number): SeasonalLogoId | null {
  const today = new Date(now + FORTALEZA_OFFSET_IN_MS)
    .toISOString()
    .slice(5, 10)

  const period = SEASONAL_LOGO_PERIODS.find(({ start, end }) =>
    start <= end
      ? today >= start && today <= end
      : today >= start || today <= end,
  )

  return period?.id ?? null
}

/** Tempo até a próxima meia-noite do Ceará, quando o logo pode mudar. */
export function getMsUntilNextDay(now: number): number {
  return DAY_IN_MS - ((now + FORTALEZA_OFFSET_IN_MS) % DAY_IN_MS)
}

/**
 * Mesma regra de `getSeasonalLogo`, em texto, para rodar no <head> antes da
 * primeira pintura. Assim as páginas continuam estáticas e o logo não pisca.
 */
export const SEASONAL_LOGO_SCRIPT = `(function(){try{var d=new Date(Date.now()+(${FORTALEZA_OFFSET_IN_MS})).toISOString().slice(5,10);var p=${JSON.stringify(SEASONAL_LOGO_PERIODS)}.find(function(p){return p.start<=p.end?d>=p.start&&d<=p.end:d>=p.start||d<=p.end});if(p)document.documentElement.setAttribute(${JSON.stringify(SEASONAL_LOGO_ATTRIBUTE)},p.id)}catch(e){}})()`
