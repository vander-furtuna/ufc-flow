import { curriculumImportV1Schema } from '@ufc-flow/contracts'
import { describe, expect, it } from 'vitest'

import { legacyToImport, loadLegacyCourses } from './legacy-courses'

const courses = await loadLegacyCourses()
const AT = '2026-11-01T12:00:00.000Z'

describe('legacyToImport', () => {
  it('converte as 14 ECs do courses.ts em arquivos válidos', () => {
    const files = courses.flatMap((course) =>
      course.curriculumStructures.map((curriculum) =>
        legacyToImport(course, curriculum, null, AT),
      ),
    )
    expect(files).toHaveLength(14)
    for (const file of files) {
      const result = curriculumImportV1Schema.safeParse(file)
      expect(result.error?.issues.slice(0, 3) ?? []).toEqual([])
    }
  })

  it('lista vira E de todos os códigos e a natureza do front vira MANDATORY ou OPTATIVE', () => {
    const [course] = courses
    const file = legacyToImport(
      course!,
      course!.curriculumStructures[0]!,
      { name: 'ENGENHARIA DE COMPUTAÇÃO', unitName: 'CAMPUS DA UFC EM SOBRAL' },
      AT,
    )
    expect(file.course).toEqual({
      sigaaId: course!.id,
      name: 'ENGENHARIA DE COMPUTAÇÃO',
      recognition: 'MANUAL',
    })
    const withMany = file.subjects.find(
      (subject) => subject.prerequisites?.kind === 'and',
    )
    expect(withMany?.prerequisites).toMatchObject({ kind: 'and' })
    expect(new Set(file.subjects.map((subject) => subject.nature))).toEqual(
      new Set(['MANDATORY', 'OPTATIVE']),
    )
    expect(file.curriculum.matrixName).toBe('ENGENHARIA DE COMPUTAÇÃO - SOBRAL')
  })

  const importOf = (slug: string, period: string) => {
    const course = courses.find((item) => item.slug === slug)!
    const curriculum = course.curriculumStructures.find(
      (item) => item.period === period,
    )!
    return legacyToImport(course, curriculum, null, AT)
  }

  it('usa o vigor conferido no SIGAA e, sem ele, o código', () => {
    const terms = (slug: string, period: string) => {
      const { code, effectiveTerm } = importOf(slug, period).curriculum
      return { code, effectiveTerm }
    }
    expect(terms('odontologia-ufc-sobral', '2023.1A')).toEqual({
      code: '2023.1A',
      effectiveTerm: '2026.2',
    })
    expect(terms('psicologia-ufc-sobral', '2026.1')).toEqual({
      code: '2026.1',
      effectiveTerm: '2025.1',
    })
    expect(terms('ciencias-economicas', '2025.1')).toEqual({
      code: '2025.1',
      effectiveTerm: '2025.1',
    })
  })

  it('leva os limites e a observação dos grupos de escolha', () => {
    const { branches } = importOf('medicina-ufc-sobral', '2024.1')
    expect(branches.filter((branch) => branch.maxComponents)).toMatchObject([
      { maxComponents: 2, description: 'As outras áreas vão sem recesso.' },
      { maxComponents: 4 },
    ])
  })

  it('guarda a equivalência que exige disciplinas juntas', () => {
    const { subjects } = importOf('medicina-ufc-sobral', '2017.1')
    const subject = subjects.find((item) => item.code === 'MS0108')
    expect(subject?.equivalences).toEqual({
      kind: 'or',
      items: [
        {
          kind: 'and',
          items: [
            { kind: 'subject', code: 'MS0102' },
            { kind: 'subject', code: 'MS0201' },
          ],
        },
        { kind: 'subject', code: 'MS0323' },
      ],
    })
  })
})
