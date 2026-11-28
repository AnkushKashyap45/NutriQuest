import { apiRequest } from './client'
import type {
  OptionKey,
  ProgressSummary,
  PublicQuestion,
  Quiz,
  QuizAttemptResult,
  QuizAttemptSummary,
} from '@/types/api'

export async function getQuizzes() {
  const res = await apiRequest<{ quizzes: Quiz[]; total: number }>('/quizzes', { auth: false })
  return res.data.quizzes
}

export async function getQuizQuestions(quizId: number) {
  const res = await apiRequest<{ quiz: Quiz; questions: PublicQuestion[]; total: number }>(
    `/quizzes/${quizId}/questions`,
    { auth: false },
  )
  return res.data
}

export async function submitQuizAnswers(
  quizId: number,
  answers: Array<{ questionId: number; selectedOption: OptionKey }>,
) {
  const res = await apiRequest<{ attempt: QuizAttemptResult; progress: ProgressSummary }>(
    `/quizzes/${quizId}/submit`,
    {
      method: 'POST',
      body: { answers },
    },
  )
  return res.data
}

export async function getQuizHistory() {
  const res = await apiRequest<{ attempts: QuizAttemptSummary[]; total: number }>('/quizzes/history')
  return res.data.attempts
}

export async function getQuizAttemptResult(attemptId: number) {
  const res = await apiRequest<{ attempt: QuizAttemptResult }>(`/quizzes/results/${attemptId}`)
  return res.data.attempt
}
