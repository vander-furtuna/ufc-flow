/** Cookie com a última grade escolhida, como "/medicina-ufc-sobral/2024-1" */
export const SAVED_COURSE_COOKIE = 'meu_cookie_slug'

export const SAVED_COURSE_COOKIE_OPTIONS = {
  httpOnly: true, // Segurança: impede acesso via JavaScript no navegador
  secure: process.env.NODE_ENV === 'production', // Apenas HTTPS em produção
  maxAge: 60 * 60 * 24 * 365, // 1 ano, renovado a cada visita (ver proxy.ts)
  path: '/', // Disponível em toda a aplicação
}
