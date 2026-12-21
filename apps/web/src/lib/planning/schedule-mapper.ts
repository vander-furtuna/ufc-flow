import type {
  ScheduleColor,
  ScheduleImportEntry,
  ScheduleInput,
  ScheduleView,
  SectionOffer,
} from '@ufc-flow/contracts'

import { WEEKDAYS } from '@/lib/classes/legacy-sections'
import type { ScheduledClass, ScheduledClassColor } from '@/types/class'
import type { Course } from '@/types/course'
import type { Schedule } from '@/types/schedule'

const COLORS: readonly ScheduledClassColor[] = [
  'red',
  'orange',
  'lime',
  'green',
  'emerald',
  'teal',
  'cyan',
  'blue',
  'violet',
  'fuchsia',
  'pink',
  'rose',
]

// Agendas locais antigas gravaram "fuschia" (D72)
export function normalizeColor(color: string | undefined): ScheduleColor {
  if (color === 'fuschia') return 'fuchsia'
  return COLORS.includes(color as ScheduledClassColor)
    ? (color as ScheduleColor)
    : 'blue'
}

export function normalizeLocalSchedule(schedule: Schedule): Schedule {
  return {
    ...schedule,
    classes: schedule.classes.map((cls) => ({
      ...cls,
      color: normalizeColor(cls.color),
    })),
  }
}

export const termOf = (schedule: Pick<Schedule, 'year' | 'semester'>) =>
  `${schedule.year}.${schedule.semester}`

// Curso cuja lista representa a turma: o da agenda, depois os extras, na
// ordem, e por fim qualquer um que a oferte
function mainOffer(view: ScheduleView, offers: readonly SectionOffer[]) {
  for (const slug of [view.courseSlug, ...view.extraCourses]) {
    const offer = offers.find((item) => item.courseSlug === slug)
    if (offer) return offer
  }
  return offers[0]
}

// Agenda da conta no formato que a tela da agenda já usa. A API fala em slugs
// de curso; o front, em ids SIGAA. Curso fora do catálogo público fica de fora.
export function fromScheduleView(
  view: ScheduleView,
  options: { courseId: string; courses: readonly Course[] },
): Schedule {
  const courseIds = new Map(
    options.courses.map((course) => [course.slug, course.id]),
  ).set(view.courseSlug, options.courseId)
  const [year, semester] = view.term.split('.').map(Number)
  return {
    id: view.id,
    courseId: options.courseId,
    courseSlug: view.courseSlug,
    curriculumSlug: view.curriculumSlug,
    year: year!,
    semester: semester!,
    name: view.name,
    createdAt: Date.parse(view.createdAt),
    updatedAt: Date.parse(view.updatedAt),
    extraCourseIds: view.extraCourses.flatMap(
      (slug) => courseIds.get(slug) ?? [],
    ),
    classes: view.items.map((item): ScheduledClass => {
      const offer = mainOffer(view, item.offers)
      return {
        id: item.sectionId,
        term: view.term,
        sectionId: item.sectionCode,
        instructors: item.instructors,
        reservedSeats: offer?.reservedSeats ?? 0,
        offeringCourseId: offer && courseIds.get(offer.courseSlug),
        offers: item.offers.flatMap(({ courseSlug, reservedSeats }) => {
          const courseId = courseIds.get(courseSlug)
          return courseId ? [{ courseId, reservedSeats }] : []
        }),
        source: 'api',
        schedule: item.slots.map((slot) => ({
          id: `${item.sectionId}-${slot.weekday}-${slot.startTime}`,
          day: WEEKDAYS[slot.weekday - 1] ?? 'SEG',
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
        validity: {
          startDate: item.validFrom ?? '',
          endDate: item.validTo ?? '',
        },
        code: item.subjectCode,
        name: item.subjectName,
        color: item.color,
        changed: item.changed,
        removed: item.removed,
      }
    }),
  }
}

// Agenda inteira para o PUT. `acknowledged` dispensa o aviso dessas turmas;
// `extraCourses` só vai quando a lista muda, porque ausente mantém a gravada
export function toScheduleInput(
  schedule: Schedule,
  position: number,
  {
    acknowledged,
    extraCourses,
  }: { acknowledged?: ReadonlySet<string>; extraCourses?: string[] } = {},
): ScheduleInput {
  return {
    courseSlug: schedule.courseSlug!,
    curriculumSlug: schedule.curriculumSlug!,
    term: termOf(schedule),
    name: schedule.name,
    position,
    ...(extraCourses ? { extraCourses } : {}),
    items: schedule.classes.map((cls) => ({
      sectionId: cls.id,
      color: normalizeColor(cls.color),
      ...(acknowledged?.has(cls.id) ? { acknowledgeChange: true } : {}),
    })),
  }
}

// Agenda local para a importação: as turmas vão pela chave natural, porque
// os ids locais vieram do scraping antigo
export function toImportEntry(
  schedule: Schedule,
  key: { courseSlug: string; curriculumSlug: string },
  extraCourses: string[] = [],
): ScheduleImportEntry {
  return {
    id: schedule.id,
    courseSlug: key.courseSlug,
    curriculumSlug: key.curriculumSlug,
    ...(extraCourses.length > 0 ? { extraCourses } : {}),
    term: termOf(schedule),
    name: schedule.name.trim().slice(0, 60) || 'Agenda',
    items: schedule.classes.slice(0, 40).map((cls) => ({
      subjectCode: cls.code,
      sectionCode: cls.sectionId,
      color: normalizeColor(cls.color),
    })),
  }
}
