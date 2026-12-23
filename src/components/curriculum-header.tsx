import { CurriculumInformations } from './curriculum-informations'

type CurriculumHeaderProps = {
  savedCoursePath?: string
}

export function CurriculumHeader({ savedCoursePath }: CurriculumHeaderProps) {
  return (
    <article className="flex w-full flex-col items-start justify-between gap-6 @4xl:flex-row">
      <div className="flex w-full items-center gap-4">
        <CurriculumInformations savedCoursePath={savedCoursePath} />
      </div>
    </article>
  )
}
