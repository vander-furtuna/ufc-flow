// middleware.ts
import { NextRequest, NextResponse } from 'next/server'

import {
  SAVED_COURSE_COOKIE,
  SAVED_COURSE_COOKIE_OPTIONS,
} from '@/config/saved-course'
import { getRenamedPath } from '@/utils/renamed-curriculums'

// Caminho do curso salvo no cookie quando o estudante escolhe um curso em /cursos
// (ex.: "/engenharia-de-computacao/2020-1"). Só aceita o formato
// /curso/estrutura, para o redirecionamento nunca sair do site.
const SAVED_COURSE_PATH = /^\/[\w-]+\/[\w-]+$/

function getSavedCoursePath(request: NextRequest): string | undefined {
  const slug = request.cookies.get(SAVED_COURSE_COOKIE)?.value
  if (!slug || !SAVED_COURSE_PATH.test(slug)) return undefined
  return getRenamedPath(slug) ?? slug
}

// 1️⃣ Redirecionamentos que dependem do curso salvo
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
  const headers = new Headers(request.headers)
  headers.set('x-current-path', request.nextUrl.pathname)
  headers.set('x-current-url', request.url)
  return NextResponse.next({ headers })
}

// 3️⃣ Grades que mudaram de endereço: links antigos levam ao novo
function redirectRenamedCurriculum(
  request: NextRequest,
): NextResponse | undefined {
  const renamedPath = getRenamedPath(request.nextUrl.pathname)
  if (!renamedPath) return undefined

  const url = new URL(request.url)
  url.pathname = renamedPath
  return NextResponse.redirect(url, 308)
}

// 4️⃣ Quem usa o próprio curso não precisa escolher de novo: cada visita renova
// o prazo do cookie
function renewSavedCourse(request: NextRequest, response: NextResponse) {
  const savedCoursePath = getSavedCoursePath(request)
  if (!savedCoursePath) return

  const { pathname } = request.nextUrl
  const isOwnCourse =
    pathname === '/' ||
    pathname === '/agenda' ||
    pathname === savedCoursePath ||
    pathname.startsWith(`${savedCoursePath}/`)

  if (isOwnCourse) {
    response.cookies.set(
      SAVED_COURSE_COOKIE,
      savedCoursePath,
      SAVED_COURSE_COOKIE_OPTIONS,
    )
  }
}

export function proxy(request: NextRequest) {
  // Tenta redirecionar; se não for o caso, aplica os headers
  const response =
    redirectToSavedCourse(request) ??
    redirectRenamedCurriculum(request) ??
    injectCurrentUrlHeaders(request)

  renewSavedCourse(request, response)
  return response
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|favicon-natal.png|favicon-ano-novo.png|icon.svg|banner.jpg).*)',
  ],
}
