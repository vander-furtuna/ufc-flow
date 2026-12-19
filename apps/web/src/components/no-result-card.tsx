import { Floy } from '@/components/floy'

export function NoResultCard() {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <Floy state="ops" size={96} decorative />
      <span>Nenhum resultado encontrado</span>
    </div>
  )
}
