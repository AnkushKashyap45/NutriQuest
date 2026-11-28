import { apiRequest } from './client'
import type { EducationalActivity, FoodCategory, FoodItem } from '@/types/api'

export async function getCategories() {
  const res = await apiRequest<{ categories: FoodCategory[]; total: number }>('/categories', {
    auth: false,
  })
  return res.data.categories
}

export async function getFoods(filters: {
  q?: string
  categoryId?: number | null
  healthy?: boolean | null
} = {}) {
  const params = new URLSearchParams()
  if (filters.q?.trim()) params.set('q', filters.q.trim())
  if (filters.categoryId) params.set('categoryId', String(filters.categoryId))
  if (filters.healthy !== undefined && filters.healthy !== null) {
    params.set('healthy', String(filters.healthy))
  }
  const qs = params.toString()
  const res = await apiRequest<{ foods: FoodItem[]; total: number }>(`/foods${qs ? `?${qs}` : ''}`, {
    auth: false,
  })
  return res.data.foods
}

export async function getFoodById(id: number) {
  const res = await apiRequest<{ food: FoodItem }>(`/foods/${id}`, { auth: false })
  return res.data.food
}

export async function getActivities() {
  const res = await apiRequest<{ activities: EducationalActivity[]; total: number }>('/activities', {
    auth: false,
  })
  return res.data.activities
}
