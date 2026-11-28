export type IconName =
  | 'apple'
  | 'arrow'
  | 'book'
  | 'calendar'
  | 'chart'
  | 'check'
  | 'close'
  | 'edit'
  | 'grain'
  | 'leaf'
  | 'lock'
  | 'mail'
  | 'menu'
  | 'milk'
  | 'person'
  | 'play'
  | 'plus'
  | 'protein'
  | 'search'
  | 'shield'
  | 'spark'
  | 'trash'
  | 'trophy'

export type UserRole = 'child' | 'admin'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  createdAt?: string
  updatedAt?: string
}

export interface FoodCategory {
  id: number
  slug: string
  name: string
  description: string
  roleInBody: string
  iconKey: string
  colorTheme: string
  imageUrl: string | null
  foodCount: number
  createdAt?: string
}

export interface FoodNutrition {
  servingSize: string | null
  calories: number | null
  proteinG: number | null
  carbsG: number | null
  fiberG: number | null
  fatG: number | null
  keyVitamins: string | null
  summary: string | null
}

export interface FoodItem {
  id: number
  categoryId: number
  categoryName: string
  categorySlug: string
  categoryRoleInBody: string | null
  name: string
  description: string
  isHealthyChoice: boolean
  nutrition: FoodNutrition
  imageUrl: string | null
  createdAt?: string
}

export interface EducationalActivity {
  id: number
  title: string
  description: string
  instructions: string
  categoryId: number | null
  category: string
  categorySlug?: string | null
  durationMinutes: number
  ageGroup: string
  imageUrl: string | null
  completionCount?: number
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard'
export type OptionKey = 'A' | 'B' | 'C' | 'D'

export interface Quiz {
  id: number
  title: string
  description: string
  difficultyLevel: DifficultyLevel
  categoryId: number | null
  categoryName: string | null
  questionCount: number
}

export interface QuizOption {
  key: OptionKey
  text: string
}

export interface PublicQuestion {
  id: number
  quizId: number
  categoryId: number | null
  foodCategory: string
  difficultyLevel: DifficultyLevel
  questionText: string
  options: QuizOption[]
}

export interface GradedQuestionResult {
  questionId: number
  questionText: string
  foodCategory: string
  options: QuizOption[]
  selectedOption: OptionKey
  correctOption: OptionKey
  isCorrect: boolean
  explanation: string
}

export interface QuizAttemptSummary {
  attemptId: number
  quizId: number
  quizTitle: string
  difficultyLevel: DifficultyLevel
  score: number
  totalQuestions: number
  percentage: number
  completedAt: string
}

export interface QuizAttemptResult {
  attemptId: number
  quizId: number
  quizTitle: string
  difficultyLevel: DifficultyLevel
  score: number
  totalQuestions: number
  percentage: number
  feedbackMessage?: string
  completedAt?: string
  results: GradedQuestionResult[]
}

export interface ProgressSummary {
  userId: number
  completedActivities: number
  totalActivities: number
  completedQuizzes: number
  totalQuizzes: number
  totalQuizAttempts: number
  quizPerformance: number
  bestQuizScore: number
  learningProgress: number
  updatedAt: string
}

export interface CompletedActivityItem {
  activityId: number
  title: string
  category: string
  durationMinutes: number
  ageGroup: string
  completedAt: string
}

export interface QuizBreakdownItem {
  quizId: number
  title: string
  difficultyLevel: DifficultyLevel
  attemptsCount: number
  completed: boolean
  bestPercentage: number
  averagePercentage: number
  lastAttemptedAt: string | null
}

export interface LearningMilestone {
  id: string
  title: string
  description: string
  earned: boolean
}

export interface ProgressOverview {
  summary: ProgressSummary
  completedActivities: CompletedActivityItem[]
  completedActivityIds: number[]
  quizBreakdown: QuizBreakdownItem[]
  recentAttempts: QuizAttemptSummary[]
  milestones: LearningMilestone[]
}

export interface TimelineEntry {
  type: 'quiz' | 'activity'
  id: number
  referenceId: number
  title: string
  detail: string
  timestamp: string
}

export interface ProgressHistory {
  quizAttempts: QuizAttemptSummary[]
  completedActivities: CompletedActivityItem[]
  timeline: TimelineEntry[]
}

export interface AdminOverview {
  totalStudents: number
  totalAdmins: number
  totalCategories: number
  totalFoods: number
  totalQuizzes: number
  totalQuestions: number
  totalActivities: number
  totalAttempts: number
  totalActivityCompletions: number
  averageQuizScore: number
}

export interface AdminUserRecord extends User {
  progress: {
    completedActivities: number
    completedQuizzes: number
    quizPerformance: number
    bestQuizScore: number
    learningProgress: number
  }
}

export interface StudentPerformanceRecord {
  userId: number
  name: string
  email: string
  joinedAt: string
  totalAttempts: number
  completedQuizzes: number
  averageScore: number
  bestScore: number
  completedActivities: number
  learningProgress: number
  lastQuizAt: string | null
}

export interface AdminQuestionRecord {
  id: number
  quizId: number
  quizTitle: string | null
  categoryId: number | null
  foodCategory: string
  difficultyLevel: DifficultyLevel
  questionText: string
  optionA: string
  optionB: string
  optionC: string
  optionD: string | null
  correctOption: OptionKey
  explanation: string
}
