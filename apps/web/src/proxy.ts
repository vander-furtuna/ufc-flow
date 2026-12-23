import type { AuthTokens } from '@ufc-flow/contracts'
import { NextRequest, NextResponse } from 'next/server'

import { callApi } from '@/lib/auth/api'
import { clientIpFrom } from '@/lib/auth/client-ip'
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  sessionCookies,
} from '@/lib/auth/cookies'

// Caminho do curso salvo no cookie quando o estudante escolhe um curso em
// /cursos (ex.: "/engenharia-de-computacao/2020-1"). Só aceita o formato
// /curso/estrutura, para o redirecionamento nunca sair do site.
const SAVED_COURSE_PATH = /^\/[\w-]+\/[\w-]+$/

function getSavedCoursePath(request: NextRequest): string | undefined {
  const slug = request.cookies.get('meu_cookie_slug')?.value
  return slug && SAVED_COURSE_PATH.test(slug) ? slug : undefined
}

// 1️⃣ Redirecionamentos que dependem do curso salvo (D106)
// "/"        -> grade do curso salvo, ou seleção de cursos se não houver
// "/agenda"  -> simulação do curso salvo, ou seleção de cursos se não houver
function redirectToSavedCourse(request: NextRequest): NextResponse | undefined {
  const { pathname } = request.nextUrl

  if (pathname !== '/' && pathname !== '/agenda') return undefined

  const savedCoursePath = getSavedCoursePath(request)

  if (!savedCoursePath) {
    return NextResponse.redirect(new URL('/cursos', request.url))
  }

  const destination =
    pathname === '/agenda' ? `${savedCoursePath}/agenda` : savedCoursePath

  return NextResponse.redirect(new URL(destination, request.url))
}

// 2️⃣ Injeção de headers com caminho e URL completos
function injectCurrentUrlHeaders(request: NextRequest): NextResponse {
  const headers = new Headers()
  headers.set('x-current-path', request.nextUrl.pathname)
  headers.set('x-current-url', request.url)
  // Os cabeçalhos da requisição seguem adiante (com os cookies da sessão
  // renovada); os x-current-* vão na resposta, como antes
  return NextResponse.next({ request: { headers: request.headers }, headers })
}

type CookieChange =
  | { kind: 'set'; cookies: ReturnType<typeof sessionCookies> }
  | { kind: 'clear' }
  | null

// 3️⃣ Sessão: com o access token vencido e o refresh token presente, renova
// antes de a página rodar. Prefetch não renova, para não disputar o mesmo
// refresh token com a navegação.
async function renewSession(request: NextRequest): Promise<CookieChange> {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value
  if (!refreshToken || request.cookies.has(ACCESS_COOKIE)) return null
  if (request.headers.get('next-router-prefetch')) return null

  const result = await callApi<AuthTokens>('/v1/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
    clientIp: clientIpFrom(request.headers.get('x-forwarded-for')),
    userAgent: request.headers.get('user-agent'),
  })
  if (result.ok) return { kind: 'set', cookies: sessionCookies(result.data) }
  // Sessão inválida, expirada ou revogada: volta ao modo anônimo. Com a API
  // fora do ar, mantém os cookies e tenta de novo na próxima navegação.
  return result.problem.status === 401 || result.problem.status === 403
    ? { kind: 'clear' }
    : null
}

export async function proxy(request: NextRequest) {
  const change = await renewSession(request)

  // A página vê os cookies novos ainda nesta requisição
  if (change?.kind === 'set') {
    for (const cookie of change.cookies) {
      request.cookies.set(cookie.name, cookie.value)
    }
  } else if (change?.kind === 'clear') {
    request.cookies.delete(ACCESS_COOKIE)
    request.cookies.delete(REFRESH_COOKIE)
  }

  const response =
    redirectToSavedCourse(request) ?? injectCurrentUrlHeaders(request)

  if (change?.kind === 'set') {
    for (const { name, value, ...options } of change.cookies) {
      response.cookies.set(name, value, options)
    }
  } else if (change?.kind === 'clear') {
    response.cookies.delete(ACCESS_COOKIE)
    response.cookies.delete(REFRESH_COOKIE)
  }
  return response
}

// Rotas de API ficam de fora, menos /api/auth (o menu do usuário lê a
// sessão por lá), /api/files (upload) e /api/me (exportação dos dados): as
// três precisam da renovação
export const config = {
  matcher: [
    '/((?!api(?!/auth|/files|/me)|_next/static|_next/image|favicon.ico|favicon-natal.png|favicon-ano-novo.png|icon.svg|banner.jpg).*)',
  ],
}
