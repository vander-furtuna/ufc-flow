import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Meu IRA | Calculadora de IRA da UFC',
  description:
    'Envie seu histórico escolar do SIGAA e veja o seu próximo IRA Individual, calculado pelas regras da UFC, com a evolução semestre a semestre. O PDF é lido no seu aparelho.',
  keywords: [
    'IRA UFC',
    'calcular IRA',
    'IRA individual',
    'histórico escolar SIGAA',
    'índice de rendimento acadêmico',
    'UFC Flow',
  ],
  openGraph: {
    title: 'Meu IRA | UFC Flow',
    description:
      'Calcule seu próximo IRA a partir do histórico do SIGAA e acompanhe seu desempenho.',
    type: 'website',
  },
}

export default function IraLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
