import { getContrast, lighten, mix, saturate } from 'polished'

import { DEFAULT_COLORS } from '../constants/default-colors.ts'

export function getGradientColor(color: string, degree: number = 90) {
  return `linear-gradient(${degree}deg, ${saturate(0.8, lighten(0.15, color))}, ${color})`
}

/** Mesma cor escura do texto que vai em cima das opções marcadas */
const SELECTED_TEXT_COLOR = '#020618'
const MIN_CONTRAST = 6

/**
 * Degradê para preencher uma opção marcada: clareia a cor até o texto escuro
 * ficar legível em cima dela.
 */
export function getSelectedGradient(color: string = DEFAULT_COLORS.FORTRESS) {
  let end = color
  while (getContrast(end, SELECTED_TEXT_COLOR) < MIN_CONTRAST) {
    end = mix(0.05, '#ffffff', end)
  }
  return `linear-gradient(90deg, ${mix(0.28, '#ffffff', end)}, ${end})`
}
