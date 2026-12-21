import { describe, expect, it } from 'vitest'
import type { Meal } from '@/types/ru'
import { countMealItems, filterMeal } from './use-filtered-meal'

const item = (
  id: string,
  name: string,
  hasGluten = false,
  hasLactose = false,
) => ({
  id,
  name,
  hasGluten,
  hasLactose,
})

const almoco: Meal = {
  type: 'almoco',
  title: 'Almoço',
  isEmpty: false,
  categories: [
    {
      category: 'Principal',
      items: [item('1', 'Frango ao molho de ervas'), item('2', 'Carne de sol')],
    },
    {
      category: 'Vegetariano',
      items: [item('3', 'Escondidinho de soja', false, true)],
    },
    { category: 'Guarnição', items: [item('4', 'Macarrão alho e óleo', true)] },
    { category: 'Sobremesa', items: [item('5', 'Doce de leite', false, true)] },
  ],
}

describe('countMealItems', () => {
  it('conta todos os itens da refeição', () => {
    expect(countMealItems(almoco)).toBe(5)
  })

  it('devolve 0 sem refeição', () => {
    expect(countMealItems(null)).toBe(0)
  })
})

describe('filterMeal', () => {
  it('separa principal e vegetariano do resto', () => {
    const result = filterMeal({ meal: almoco })
    expect(result.heroCategories.map((c) => c.category)).toEqual([
      'Principal',
      'Vegetariano',
    ])
    expect(result.otherCategories.map((c) => c.category)).toEqual([
      'Guarnição',
      'Sobremesa',
    ])
    expect(result.totalItemsCount).toBe(5)
  })

  it('esconde os itens com lactose e conta o que sobrou', () => {
    const result = filterMeal({ meal: almoco, lactoseFree: true })
    expect(result.totalItemsCount).toBe(3)
    expect(
      result.heroCategories.some((c) => c.category === 'Vegetariano'),
    ).toBe(false)
  })

  it('marca a refeição vazia', () => {
    const result = filterMeal({
      meal: { ...almoco, isEmpty: true, categories: [] },
    })
    expect(result.isEmptyMeal).toBe(true)
  })
})
