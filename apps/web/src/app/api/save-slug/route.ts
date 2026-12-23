import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import {
  SAVED_COURSE_COOKIE,
  SAVED_COURSE_COOKIE_OPTIONS,
} from '@/config/saved-course'

export async function POST(request: Request) {
  try {
    // 1. Recebe os dados do corpo da requisição
    const body = await request.json()
    const { slug } = body

    if (!slug) {
      return NextResponse.json(
        { error: 'O parâmetro "slug" é obrigatório.' },
        { status: 400 },
      )
    }

    // 2. Acessa a store de cookies (Async no Next.js 15, compatível com 13/14)
    const cookieStore = await cookies()

    // 3. Define o cookie
    cookieStore.set(SAVED_COURSE_COOKIE, slug, SAVED_COURSE_COOKIE_OPTIONS)

    return NextResponse.json({ message: 'Slug salvo com sucesso!' })
  } catch {
    return NextResponse.json(
      { error: 'Erro interno ao processar a requisição.' },
      { status: 500 },
    )
  }
}
