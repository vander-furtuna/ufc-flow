'use client'

import { AnimatePresence } from 'motion/react'
import { FloyCard, FloyCardAction } from '@/components/floy'
import type { Meal, MealType } from '@/types/ru'
import { filterMeal, isVegetarianCategory } from './meal-card'

const MEAL_NAMES: Record<MealType, string> = {
  desjejum: 'desjejum',
  almoco: 'almoço',
  jantar: 'jantar',
}

interface FloyVegetarianHintProps {
  meals: Record<MealType, Meal | null>
  activeMeal: MealType
  glutenFree: boolean
  lactoseFree: boolean
  onSelectMeal: (meal: MealType) => void
}

function hasVegetarian(meal: Meal | null): boolean {
  return Boolean(
    meal?.categories.some(
      (cat) => isVegetarianCategory(cat.category) && cat.items.length > 0,
    ),
  )
}

/**
 * Quando um filtro de glúten ou lactose esconde a opção vegetariana da
 * refeição aberta, o Floy explica por quê e aponta outra refeição do dia que
 * ainda tem uma.
 */
export function FloyVegetarianHint({
  meals,
  activeMeal,
  glutenFree,
  lactoseFree,
  onSelectMeal,
}: FloyVegetarianHintProps) {
  const current = meals[activeMeal]
  const filters = { glutenFree, lactoseFree }

  const hidesVegetarian =
    (glutenFree || lactoseFree) &&
    hasVegetarian(current) &&
    !filterMeal({ meal: current, ...filters }).heroCategories.some((cat) =>
      isVegetarianCategory(cat.category),
    )

  let message: string | null = null
  let alternative: MealType | null = null

  if (hidesVegetarian && current) {
    const vegItems = current.categories
      .filter((cat) => isVegetarianCategory(cat.category))
      .flatMap((cat) => cat.items)
    const blocker =
      lactoseFree && vegItems.some((item) => item.hasLactose)
        ? 'lactose'
        : 'glúten'

    alternative =
      (['almoco', 'jantar'] as MealType[]).find(
        (type) =>
          type !== activeMeal &&
          filterMeal({ meal: meals[type], ...filters }).heroCategories.some(
            (cat) => isVegetarianCategory(cat.category),
          ),
      ) ?? null

    message = `A opção vegetariana do ${MEAL_NAMES[activeMeal]} tem ${blocker}.`
    if (alternative) {
      message += ` No ${MEAL_NAMES[alternative]} tem uma sem ${blocker}.`
    }
  }

  return (
    <AnimatePresence>
      {message && (
        <FloyCard
          key={`${activeMeal}-${message}`}
          state={alternative ? 'falando' : 'ops'}
          floySize={48}
          className="rounded-2xl py-3 pr-4 pl-3 shadow-none"
          actions={
            alternative && (
              <FloyCardAction onClick={() => onSelectMeal(alternative)}>
                Ver {MEAL_NAMES[alternative]}
              </FloyCardAction>
            )
          }
        >
          {message}
        </FloyCard>
      )}
    </AnimatePresence>
  )
}
