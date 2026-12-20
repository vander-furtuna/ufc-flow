// Histórico acadêmico salvo no IndexedDB do aparelho.
//
// Fica num banco próprio: o `UFCFlowDB` é dividido com a v2 do UFC Flow no
// mesmo domínio, que já usa a versão 7 com outro esquema. Subir a versão de
// lá para criar uma store quebraria a migração de um dos dois lados.

import { openDB, type IDBPDatabase } from 'idb'

import type { AcademicRecord } from '@ufc-flow/academic-core'

export type StoredAcademicRecord = {
  id: 'current'
  record: AcademicRecord
  /** Um ponto por histórico enviado, para acompanhar as atualizações. */
  uploads: {
    issuedAt: string
    officialIra: number | null
    ira: number | null
  }[]
  savedAt: string
}

const DB_NAME = 'UFCFlowAcademicDB'
const DB_VERSION = 1
const STORE = 'academic_records'
const KEY = 'current'
/** Quantas atualizações do histórico guardamos para o gráfico de evolução. */
const MAX_UPLOADS = 24

let dbPromise: Promise<IDBPDatabase> | null = null

function getDb() {
  if (typeof window === 'undefined') {
    throw new Error('IndexedDB só existe no navegador')
  }
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    },
  })
  return dbPromise
}

export async function getStoredAcademicRecord(): Promise<StoredAcademicRecord | null> {
  const db = await getDb()
  return (
    ((await db.get(STORE, KEY)) as StoredAcademicRecord | undefined) ?? null
  )
}

export type SaveOutcome = 'created' | 'updated' | 'replaced' | 'same'

/**
 * Salva o histórico. Um histórico da mesma matrícula substitui o anterior e
 * entra na linha do tempo de atualizações; de outra matrícula, recomeça.
 */
export async function saveAcademicRecord(
  record: AcademicRecord,
  ira: number | null,
): Promise<{ stored: StoredAcademicRecord; outcome: SaveOutcome }> {
  const db = await getDb()
  const previous = await getStoredAcademicRecord()
  const sameStudent = previous?.record.registration === record.registration

  const upload = {
    issuedAt: record.issuedAt,
    officialIra: record.officialIra,
    ira,
  }
  const uploads = sameStudent
    ? [
        ...previous.uploads.filter((u) => u.issuedAt !== record.issuedAt),
        upload,
      ]
        .sort((a, b) => a.issuedAt.localeCompare(b.issuedAt))
        .slice(-MAX_UPLOADS)
    : [upload]

  const stored: StoredAcademicRecord = {
    id: KEY,
    record,
    uploads,
    savedAt: new Date().toISOString(),
  }
  await db.put(STORE, stored)

  let outcome: SaveOutcome = 'created'
  if (previous && !sameStudent) outcome = 'replaced'
  else if (previous?.record.issuedAt === record.issuedAt) outcome = 'same'
  else if (previous) outcome = 'updated'

  return { stored, outcome }
}

export async function deleteAcademicRecord(): Promise<void> {
  const db = await getDb()
  await db.delete(STORE, KEY)
}
