import { getSavedCoursePath } from '@/services/slug/get-saved-course-path'

import { CourseSelection } from './components/course-selection'

export default async function CoursesPage() {
  return <CourseSelection savedCoursePath={await getSavedCoursePath()} />
}
