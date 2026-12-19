import { getFromLocalStorage, setToLocalStorage } from '.'

// Dicas do Floy que o aluno dispensou com "Agora não". Cada dica tem um id
// estável (ex.: `caminho:<curso>:<disciplina>`), para não insistir na mesma.
const FLOY_DISMISSED_KEY = 'floy-dismissed-tips'

/** Limite para a lista não crescer sem fim; as mais antigas saem primeiro. */
const MAX_DISMISSED = 200

function readDismissed(): string[] {
  try {
    const parsed: unknown = JSON.parse(
      getFromLocalStorage(FLOY_DISMISSED_KEY) || '[]',
    )
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

export function isFloyTipDismissed(tipId: string): boolean {
  return readDismissed().includes(tipId)
}

export function dismissFloyTip(tipId: string): void {
  const dismissed = readDismissed().filter((id) => id !== tipId)
  dismissed.push(tipId)
  setToLocalStorage(
    FLOY_DISMISSED_KEY,
    JSON.stringify(dismissed.slice(-MAX_DISMISSED)),
  )
}
