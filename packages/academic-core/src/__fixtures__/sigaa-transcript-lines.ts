// Histórico fictício no formato das linhas que o pdf.js monta a partir do PDF
// do SIGAA. Nunca use históricos reais aqui: eles trazem dados pessoais.
import type { PdfLine } from '../ira/parse-academic-record'

const at =
  (x: number) =>
  (text: string): PdfLine => ({ text, x })
const left = at(30)
const name = at(120)

export const TRANSCRIPT_LINES: PdfLine[] = [
  left('UNIVERSIDADE FEDERAL DO CEARÁ'),
  left('SIGAA - Sistema Integrado de Gestão de Atividades Acadêmicas'),
  left('Histórico Escolar'),
  left('Nome: ALUNA DE TESTE Matrícula: 500000'),
  left('Curso: 123 - ENGENHARIA DE TESTE - Fortaleza'),
  left('Município: FORTALEZA Turno: Diurno'),
  left('Currículo: 2020.1'),
  left('Período Inicial: 2021.1'),
  left('Forma de Ingresso: SISU Ano/Período de Integralização: 2025.2'),
  left('Status: ATIVO'),
  left('Contagem de Períodos Letivos: 4'),
  left('IRA - Individual: 5,1429'),
  left('IRA - Geral: --'),
  left('Emitido em: 10/12/2026 às 14:30'),

  // 2021.1 (peso 1)
  name('CÁLCULO I'),
  left(
    '2021.1 TST0001 64,00 01 100,00 8,0 APROVADO Docente(s): Dra. ALGUÉM (Doutorado) - 64h',
  ),
  left('Docente(s): OUTRA PESSOA'),
  name('ESTRUTURAS DE'),
  name('DADOS'),
  left('2021.1 * TST0002 64,00 01 40,00 2,0 REPROVADO POR FALTA'),

  // 2021.2 (peso 2)
  left('2021.2'),
  name('FÍSICA I'),
  left('2021.2 TST0003 32,00 01 100,00 10,0 APROVADO'),
  name('QUÍMICA'),
  left('2021.2 TST0004 64,00 01 -- -- TRANCADO'),
  name('ESTÁGIO'),
  left('2021.2 @ TST0005 96 -- -- -- CUMPRIU'),
  name('INGLÊS'),
  left('2021.2 TST0006 64,00 -- -- 7,5 APROVT INTERNO'),

  // 2022.1 (peso 3): docentes na mesma linha, entre o código e a CH
  name('ÁLGEBRA LINEAR'),
  left(
    '2022.1 TST0007 Docente(s): Dr. FULANO DE TAL (Doutorado) 64,00 01 95,00 9,0 APROVADO',
  ),
  name('(Doutorado) - 64h'),

  // 2022.2 (peso 4): em andamento, sem nota
  left('2022.2 TST0008 64,00 01 -- -- MATRICULADO'),

  left('Carga Horária Total 3000 1200 0 1800'),
  left('Carga Horária Optativa 300 100 0 200'),
  left('Componentes Curriculares Obrigatórios Pendentes: 2'),
  left('TST0100 TRABALHO DE CONCLUSÃO 64 h'),
  left('Página 3 de 3'),
  left('TST0101 PROJETO INTEGRADOR 32 h'),
]
