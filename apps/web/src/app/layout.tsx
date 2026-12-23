import './globals.css'

import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { connection } from 'next/server'
import localFont from 'next/font/local'
import { DM_Mono, Geist, Outfit } from 'next/font/google'

import { BetaBanner, betaFeedbackUrl } from '@/components/beta-banner'
import { FloyIntroDialog } from '@/components/floy'
import { SeasonalLogoSync } from '@/components/seasonal-logo-sync'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'

import { getPublicCatalog } from '@/lib/catalog/public-catalog'
import { getCurrentTerm } from '@/lib/classes/classes-api'
import { SEASONAL_LOGO_SCRIPT } from '@/utils/seasonal-logo'

import { AppProvider } from './app-provider'

const poppins = localFont({
  src: [
    {
      path: '../assets/fonts/poppins/Poppins-Regular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../assets/fonts/poppins/Poppins-Medium.ttf',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../assets/fonts/poppins/Poppins-SemiBold.ttf',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../assets/fonts/poppins/Poppins-Bold.ttf',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-poppins',
  display: 'swap',
  preload: false,
})

const clashDisplay = localFont({
  src: '../assets/fonts/clash-display/ClashDisplay-Variable.woff2',
  variable: '--font-clash-display',
  display: 'swap',
  preload: false,
})

const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-dm-mono',
  display: 'swap',
  preload: false,
})

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
  preload: false,
})

const geist = Geist({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-geist',
  display: 'swap',
  preload: false,
})

export const viewport: Viewport = {
  initialScale: 1,
  minimumScale: 1,
  height: 'device-height',
  width: 'device-width',
}

export const metadata: Metadata = {
  title: {
    template: 'UFC Flow | %s',
    default: 'UFC Flow',
  },
  description:
    'Explore as disciplinas de seu curso na Universidade Federal do Ceará com UFC Flow',
  keywords: [
    'ufc flow',
    'ufc',
    'universidade federal do ceará',
    'cursos',
    'disciplinas',
    'grade curricular',
    'grade',
    'currículo',
    'curricular',
    'faculdade',
    'universidade',
    'curso',
    'disciplinas obrigatórias',
    'diagrama',
    'engenharia',
    'computação',
  ],
  authors: [
    {
      name: 'Vanderlei Furtuna',
      url: 'https://github.com/vander-furtuna',
    },
  ],
  openGraph: {
    title: 'UFC Flow | Explore as disciplinas de seu curso',
    description:
      'Explore as disciplinas de seu curso na Universidade Federal do Ceará com UFC Flow',
    images: [
      { url: 'https://flow.ufc.br/banner.jpg', width: 1440, height: 1024 },
    ],
    siteName: 'UFC Flow',
    url: 'https://flow.ufc.br',
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UFC Flow | Explore as disciplinas de seu curso',
    description:
      'Explore as disciplinas de seu curso na Universidade Federal do Ceará com UFC Flow',
    images: ['https://flow.ufc.br/banner.jpg'],
  },
  robots: 'index, follow',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Renderiza a cada requisição: o catálogo vem só da API (D51), que não
  // existe durante o build da imagem. As respostas ficam no cache de dados
  // do Next por 5 minutos (D65). O semestre vigente vem da API, ou das
  // variáveis de ambiente sem ela.
  await connection()
  const feedbackUrl = betaFeedbackUrl(process.env.BETA_FEEDBACK_URL)
  const [courses, currentTerm] = await Promise.all([
    getPublicCatalog(),
    getCurrentTerm(),
  ])
  return (
    <html lang="pt-br" suppressHydrationWarning>
      {/* O script do Vercel Analytics só existe na Vercel; no Coolify ele
          viraria um 404 em HTML no console */}
      {process.env.VERCEL ? <Analytics /> : null}

      <head>
        <script dangerouslySetInnerHTML={{ __html: SEASONAL_LOGO_SCRIPT }} />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />

        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link
          rel="apple-touch-icon"
          href="/apple-touch-icon.png"
          type="image/png"
          sizes="180x180"
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta
          name="google-site-verification"
          content="lEERZRNV6hWpvwYW_wxSznIO01jlKtfA-5S-GMDaO3g"
        />
      </head>

      <body
        className={`${clashDisplay.variable} ${poppins.variable} ${dmMono.variable} ${outfit.variable} ${geist.variable} max-h-full min-h-dvh bg-background font-sans antialiased`}
      >
        <AppProvider
          courses={courses}
          currentTerm={currentTerm}
          apiEnabled={Boolean(process.env.API_URL)}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {feedbackUrl ? <BetaBanner feedbackUrl={feedbackUrl} /> : null}
            <main className="flex min-h-dvh w-full flex-col items-center justify-start">
              {children}
            </main>
            <Toaster />
            <FloyIntroDialog />
            <SeasonalLogoSync />
          </ThemeProvider>
        </AppProvider>
      </body>
    </html>
  )
}
