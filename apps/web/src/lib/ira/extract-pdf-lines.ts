// Extrai as linhas de texto de um PDF no próprio navegador (o histórico nunca
// sai do aparelho). O pdf.js devolve pedaços soltos com posição; aqui eles
// viram linhas, de cima para baixo, juntando o que está na mesma altura.

import type { PdfLine } from '@ufc-flow/academic-core'

type TextPiece = { x: number; y: number; width: number; str: string }

/** Diferença de altura (pt) até onde dois pedaços contam como a mesma linha. */
const SAME_LINE = 2.5

export function piecesToLines(pieces: TextPiece[]): PdfLine[] {
  const rows: { y: number; pieces: TextPiece[] }[] = []

  for (const piece of pieces) {
    if (!piece.str.trim()) continue
    const row = rows.find((r) => Math.abs(r.y - piece.y) <= SAME_LINE)
    if (row) row.pieces.push(piece)
    else rows.push({ y: piece.y, pieces: [piece] })
  }

  // No PDF o y cresce para cima: a linha de cima tem o maior y.
  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => {
      const sorted = row.pieces.sort((a, b) => a.x - b.x)
      let text = ''
      let end = -Infinity
      for (const piece of sorted) {
        const glued = piece.x - end < 0.8
        text += (text && !glued ? ' ' : '') + piece.str.trim()
        end = piece.x + piece.width
      }
      return { text: text.replace(/\s+/g, ' '), x: sorted[0].x }
    })
}

export async function extractPdfLines(file: File | Blob): Promise<PdfLine[]> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()

  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjs.getDocument({ data })
  const document = await loadingTask.promise
  const lines: PdfLine[] = []

  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber)
      const content = await page.getTextContent()
      const pieces: TextPiece[] = []
      for (const item of content.items) {
        if (!('str' in item)) continue
        pieces.push({
          x: item.transform[4],
          y: item.transform[5],
          width: item.width,
          str: item.str,
        })
      }
      lines.push(...piecesToLines(pieces))
      page.cleanup()
    }
  } finally {
    void loadingTask.destroy()
  }

  return lines
}
