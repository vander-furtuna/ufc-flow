import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'

import type { Schedule } from '@/types/schedule'

import { backupSchedulesOnce, getAllSchedules, saveSchedule } from './indexeddb'
import { getUfcFlowDb } from './ufc-flow-db'

const schedule = (id: string, name: string): Schedule => ({
  id,
  courseId: '657484',
  year: 2026,
  semester: 2,
  name,
  createdAt: 1,
  updatedAt: 1,
  classes: [],
})

describe('backupSchedulesOnce', () => {
  it('guarda a versão de antes da primeira migração e não a sobrescreve', async () => {
    await backupSchedulesOnce([schedule('a', 'Original')])
    await backupSchedulesOnce([
      schedule('a', 'Mudada depois'),
      schedule('b', 'Outra'),
    ])
    const db = await getUfcFlowDb()
    const record = await db.get('user_preferences', 'schedules-backup-v1')
    expect(record.value.map((item: Schedule) => item.name)).toEqual([
      'Original',
      'Outra',
    ])
  })
})

describe('getAllSchedules', () => {
  it('leva para o endereço novo as agendas de uma grade renomeada', async () => {
    const course = { courseSlug: 'ciencias-economicas' }
    await saveSchedule({
      ...schedule('antiga', 'Antiga'),
      ...course,
      curriculumSlug: '2005-1',
    })
    await saveSchedule({
      ...schedule('outra', 'Outra'),
      ...course,
      curriculumSlug: '2006-2',
    })
    const slugs = (await getAllSchedules()).map((item) => [
      item.id,
      item.curriculumSlug,
    ])
    expect(slugs).toEqual([
      ['antiga', '2025-1'],
      ['outra', '2006-2'],
    ])
  })
})
