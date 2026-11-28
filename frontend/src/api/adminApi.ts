import { apiRequest } from './client'
import type {
  AdminOverview,
  AdminQuestionRecord,
  AdminUserRecord,
  EducationalActivity,
  FoodCategory,
  FoodItem,
  OptionKey,
  DifficultyLevel,
  StudentPerformanceRecord,
} from '@/types/api'

export async function getAdminOverview() {
  const res = await apiRequest<{ overview: AdminOverview }>('/admin/overview')
  return res.data.overview
}

export async function getAdminUsers() {
  const res = await apiRequest<{ users: AdminUserRecord[]; total: number }>('/admin/users')
  return res.data.users
}

export async function getStudentPerformance() {
  const res = await apiRequest<{ students: StudentPerformanceRecord[]; total: number }>('/admin/performance')
  return res.data.students
}

export async function getAdminAttempts() {
  const res = await apiRequest<{
    attempts: Array<{
      attemptId: number
      userId: number
      userName: string
      userEmail: string
      quizId: number
      quizTitle: string
      difficultyLevel: DifficultyLevel
      score: number
      totalQuestions: number
      percentage: number
      completedAt: string
    }>
  }>('/admin/attempts')
  return res.data.attempts
}

export async function createAdminCategory(input: {
  name: string
  description: string
  roleInBody: string
  iconKey: string
  colorTheme: string
}) {
  const res = await apiRequest<{ category: FoodCategory }>('/admin/categories', {
    method: 'POST',
    body: input,
  })
  return res.data.category
}

export async function updateAdminCategory(
  id: number,
  input: Partial<{
    name: string
    description: string
    roleInBody: string
    iconKey: string
    colorTheme: string
  }>,
) {
  const res = await apiRequest<{ category: FoodCategory }>(`/admin/categories/${id}`, {
    method: 'PUT',
    body: input,
  })
  return res.data.category
}

export async function deleteAdminCategory(id: number) {
  return apiRequest<null>(`/admin/categories/${id}`, { method: 'DELETE' })
}

export async function createAdminFood(input: {
  categoryId: number
  name: string
  description: string
  isHealthyChoice: boolean
  servingSize?: string
  calories?: number | null
  proteinG?: number | null
  carbsG?: number | null
  fiberG?: number | null
  fatG?: number | null
  keyVitamins?: string
  nutritionalInfo?: string
  imageUrl?: string | null
}) {
  const res = await apiRequest<{ food: FoodItem }>('/admin/foods', {
    method: 'POST',
    body: input,
  })
  return res.data.food
}

export async function updateAdminFood(
  id: number,
  input: Partial<{
    categoryId: number
    name: string
    description: string
    isHealthyChoice: boolean
    servingSize: string
    calories: number | null
    proteinG: number | null
    carbsG: number | null
    fiberG: number | null
    fatG: number | null
    keyVitamins: string
    nutritionalInfo: string
    imageUrl: string | null
  }>,
) {
  const res = await apiRequest<{ food: FoodItem }>(`/admin/foods/${id}`, {
    method: 'PUT',
    body: input,
  })
  return res.data.food
}

export async function deleteAdminFood(id: number) {
  return apiRequest<null>(`/admin/foods/${id}`, { method: 'DELETE' })
}

export async function getAdminQuestions(quizId?: number) {
  const qs = quizId ? `?quizId=${quizId}` : ''
  const res = await apiRequest<{ questions: AdminQuestionRecord[]; total: number }>(`/admin/questions${qs}`)
  return res.data.questions
}

export async function createAdminQuestion(input: {
  quizId: number
  categoryId?: number | null
  foodCategory: string
  difficultyLevel: DifficultyLevel
  questionText: string
  optionA: string
  optionB: string
  optionC: string
  optionD?: string
  correctOption: OptionKey
  explanation: string
}) {
  const res = await apiRequest<{ question: AdminQuestionRecord }>('/admin/questions', {
    method: 'POST',
    body: input,
  })
  return res.data.question
}

export async function updateAdminQuestion(
  id: number,
  input: Partial<{
    quizId: number
    foodCategory: string
    difficultyLevel: DifficultyLevel
    questionText: string
    optionA: string
    optionB: string
    optionC: string
    optionD: string
    correctOption: OptionKey
    explanation: string
  }>,
) {
  const res = await apiRequest<{ question: AdminQuestionRecord }>(`/admin/questions/${id}`, {
    method: 'PUT',
    body: input,
  })
  return res.data.question
}

export async function deleteAdminQuestion(id: number) {
  return apiRequest<null>(`/admin/questions/${id}`, { method: 'DELETE' })
}

export async function getAdminActivities() {
  const res = await apiRequest<{ activities: EducationalActivity[]; total: number }>('/admin/activities')
  return res.data.activities
}

export async function createAdminActivity(input: {
  title: string
  description: string
  instructions: string
  categoryId?: number | null
  category: string
  durationMinutes: number
  ageGroup: string
}) {
  const res = await apiRequest<{ activity: EducationalActivity }>('/admin/activities', {
    method: 'POST',
    body: input,
  })
  return res.data.activity
}

export async function updateAdminActivity(
  id: number,
  input: Partial<{
    title: string
    description: string
    instructions: string
    categoryId: number | null
    category: string
    durationMinutes: number
    ageGroup: string
  }>,
) {
  const res = await apiRequest<{ activity: EducationalActivity }>(`/admin/activities/${id}`, {
    method: 'PUT',
    body: input,
  })
  return res.data.activity
}

export async function deleteAdminActivity(id: number) {
  return apiRequest<null>(`/admin/activities/${id}`, { method: 'DELETE' })
}
