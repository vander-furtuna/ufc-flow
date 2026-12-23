'use client'

import { useParams } from 'next/navigation'
import { useFilter } from '@/contexts/filter'
import { AppSearchBar } from './app-search-bar'
import { ActiveFilters } from './filter/active-filters'
import { CurriculumFilterPanel } from './filter/curriculum-filter-panel'

export type SearchBarProps = {
  className?: string
  placeholder?: string
}

export function SearchBar({
  className,
  placeholder = 'Pesquisar',
}: SearchBarProps = {}) {
  const params = useParams()
  const courseSlug = params?.courseSlug as string | undefined
  const curriculumSlug = params?.curriculumSlug as string | undefined
  const baseHref =
    courseSlug && curriculumSlug
      ? `/${courseSlug}/${curriculumSlug}`
      : undefined

  const { isFiltersActive, filterCount, queryFilter, changeQueryFilter } =
    useFilter()

  return (
    <AppSearchBar
      className={className}
      placeholder={placeholder}
      value={queryFilter}
      onChange={changeQueryFilter}
      onClear={queryFilter ? () => changeQueryFilter('') : undefined}
      baseHref={baseHref}
      currentNavId="grade"
      isFilterActive={isFiltersActive}
      filterCount={filterCount}
      FilterPanel={CurriculumFilterPanel}
      activeFilters={<ActiveFilters />}
    />
  )
}
