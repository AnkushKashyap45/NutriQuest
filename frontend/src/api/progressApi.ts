import { apiRequest } from './client'
import type { ProgressHistory, ProgressOverview, ProgressSummary } from '@/types/api'

export async function getProgressOverview() {
  const res = await apiRequest<ProgressOverview>('/progress')
  return res.data
}

export async function getProgressSummary() {
  const res = await apiRequest<{ summary: ProgressSummary }>('/progress/summary')
  return res.data.summary
}

export async function getProgressHistory() {
  const res = await apiRequest<ProgressHistory>('/progress/history')
  return res.data
}

export async function completeActivity(activityId: number) {
  const res = await apiRequest<{
    activity: { id: number; title: string }
    alreadyCompleted: boolean
    summary: ProgressSummary
  }>(`/progress/activities/${activityId}/complete`, {
    method: 'POST',
  })
  return res
}
