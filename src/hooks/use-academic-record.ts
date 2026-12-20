'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import { calculateIra } from '@/lib/academic-record/calculate-ira'
import { extractPdfLines } from '@/lib/academic-record/extract-pdf-lines'
import {
  AcademicRecordParseError,
  parseAcademicRecord,
} from '@/lib/academic-record/parse-academic-record'
import {
  deleteAcademicRecord,
  getStoredAcademicRecord,
  saveAcademicRecord,
  type SaveOutcome,
} from '@/lib/academic-record/storage'
import type {
  AcademicRecord,
  StoredAcademicRecord,
} from '@/types/academic-record'

export type UploadError = {
  title: string
  message: string
}

/** O que a página mostra enquanto um histórico novo é processado. */
export type UploadPhase =
  | { kind: 'idle' }
  | { kind: 'reading'; fileName: string }
  | { kind: 'calculating'; record: AcademicRecord; outcome: SaveOutcome }
  | { kind: 'older'; record: AcademicRecord }
  | { kind: 'error'; error: UploadError }

const MAX_FILE_SIZE = 10 * 1024 * 1024

function describeError(error: unknown): UploadError {
  if (error instanceof AcademicRecordParseError) {
    return error.reason === 'not-a-record'
      ? {
          title: 'Esse PDF não é um histórico do SIGAA',
          message:
            'Envie o "Histórico Escolar" emitido pelo SIGAA da UFC, em PDF, do jeito que ele foi baixado.',
        }
      : {
          title: 'Não achei nenhuma disciplina',
          message:
            'O histórico foi reconhecido, mas a tabela de componentes curriculares veio vazia. Tente emitir o histórico de novo.',
        }
  }
  if (error instanceof Error && /password/i.test(error.name + error.message)) {
    return {
      title: 'O PDF está protegido por senha',
      message: 'Emita o histórico de novo no SIGAA e envie sem senha.',
    }
  }
  return {
    title: 'Não consegui ler esse arquivo',
    message:
      'Confira se é o PDF original do histórico (não uma foto ou digitalização) e tente de novo.',
  }
}

export function useAcademicRecord() {
  const [stored, setStored] = useState<StoredAcademicRecord | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [phase, setPhase] = useState<UploadPhase>({ kind: 'idle' })

  useEffect(() => {
    let active = true
    getStoredAcademicRecord()
      .then((value) => {
        if (active) setStored(value)
      })
      .catch((error) => console.error('Erro ao ler o histórico salvo:', error))
      .finally(() => {
        if (active) setIsLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  const breakdown = useMemo(
    () => (stored ? calculateIra(stored.record) : null),
    [stored],
  )

  const commit = useCallback(async (record: AcademicRecord) => {
    const { stored: next, outcome } = await saveAcademicRecord(
      record,
      calculateIra(record).ira,
    )
    // O painel só troca quando a animação termina (veja `finishCalculation`).
    setPhase({ kind: 'calculating', record, outcome })
    return next
  }, [])

  const [pending, setPending] = useState<StoredAcademicRecord | null>(null)

  const upload = useCallback(
    async (file: File) => {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
      if (!isPdf) {
        setPhase({
          kind: 'error',
          error: {
            title: 'Esse arquivo não é um PDF',
            message: 'O histórico precisa ser o PDF emitido pelo SIGAA.',
          },
        })
        return
      }
      if (file.size > MAX_FILE_SIZE) {
        setPhase({
          kind: 'error',
          error: {
            title: 'Arquivo grande demais',
            message: 'O histórico do SIGAA tem poucos KB; confira o arquivo.',
          },
        })
        return
      }

      setPhase({ kind: 'reading', fileName: file.name })
      try {
        const record = parseAcademicRecord(await extractPdfLines(file))
        const current = stored?.record
        const isOlder =
          current?.registration === record.registration &&
          record.issuedAt < current.issuedAt
        if (isOlder) {
          setPhase({ kind: 'older', record })
          return
        }
        setPending(await commit(record))
      } catch (error) {
        console.error('Erro ao processar o histórico:', error)
        setPhase({ kind: 'error', error: describeError(error) })
      }
    },
    [commit, stored],
  )

  const confirmOlder = useCallback(async () => {
    if (phase.kind !== 'older') return
    try {
      setPending(await commit(phase.record))
    } catch (error) {
      setPhase({ kind: 'error', error: describeError(error) })
    }
  }, [commit, phase])

  const finishCalculation = useCallback(() => {
    if (pending) setStored(pending)
    setPending(null)
    setPhase({ kind: 'idle' })
  }, [pending])

  const dismiss = useCallback(() => setPhase({ kind: 'idle' }), [])

  const remove = useCallback(async () => {
    await deleteAcademicRecord()
    setStored(null)
  }, [])

  return {
    stored,
    breakdown,
    isLoaded,
    phase,
    upload,
    confirmOlder,
    finishCalculation,
    dismiss,
    remove,
  }
}
