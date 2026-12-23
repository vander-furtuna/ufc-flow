import { getRenamedPath } from '@/utils/renamed-curriculums'

/** Cookie com a última grade escolhida, como "/medicina-ufc-sobral/2024-1" */
export const SAVED_COURSE_COOKIE = 'meu_cookie_slug'

export const SAVED_COURSE_COOKIE_OPTIONS = {
  httpOnly: true, // Segurança: impede acesso via JavaScript no navegador
  secure: process.env.NODE_ENV === 'production', // Apenas HTTPS em produção
  maxAge: 60 * 60 * 24 * 365, // 1 ano, renovado a cada visita (ver proxy.ts)
  path: '/', // Disponível em toda a aplicação
}

// Só aceita o formato /curso/grade, para o redirecionamento nunca sair do site
const SAVED_COURSE_PATH = /^\/[\w-]+\/[\w-]+$/

/** O caminho guardado no cookie, já com o endereço atual da grade */
export function parseSavedCoursePath(value?: string): string | undefined {
  if (!value || !SAVED_COURSE_PATH.test(value)) return undefined
  return getRenamedPath(value) ?? value
}
