import type { Course } from '@/types/course'

import { COURSES_DATA as DATA } from '../../../../api/src/scripts/legacy/courses-data'

// As 14 ECs que o seed leva para a API, para os testes conferirem as regras
// das grades com dados de verdade
export const COURSES_DATA = DATA as unknown as Course[]
