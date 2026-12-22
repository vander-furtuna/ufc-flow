// middleware.ts
import { NextRequest, NextResponse } from 'next/server'

// Caminho do curso salvo no cookie quando o estudante escolhe um curso em /cursos
// (ex.: "/engenharia-de-computacao/2020-1"). Só aceita o formato
// /curso/estrutura, para o redirecionamento nunca sair do site.
const SAVED_COURSE_PATH = /^\/[\w-]+\/[\w-]+$/

function getSavedCoursePath(request: NextRequest): string | undefined {
  const slug = request.cookies.get('meu_cookie_slug')?.value
  return slug && SAVED_COURSE_PATH.test(slug) ? slug : undefined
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

export function proxy(request: NextRequest) {
  // 1. Tenta aplicar redirecionamento
  const redirectResponse = redirectToSavedCourse(request)
  if (redirectResponse) return redirectResponse

  // 2. Se não houve redirecionamento, aplica headers
  return injectCurrentUrlHeaders(request)
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|favicon-natal.png|favicon-ano-novo.png|icon.svg|banner.jpg).*)',
  ],
}
