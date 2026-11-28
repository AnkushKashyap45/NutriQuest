import { useEffect, useState } from 'react'
import {
  getQuizAttemptResult,
  getQuizHistory,
  getQuizQuestions,
  getQuizzes,
  submitQuizAnswers,
} from '@/api/quizApi'
import type {
  OptionKey,
  ProgressSummary,
  PublicQuestion,
  Quiz,
  QuizAttemptResult,
  QuizAttemptSummary,
  QuizBreakdownItem,
} from '@/types/api'
import { Icon } from './Icon'

interface QuizPanelProps {
  quizBreakdown?: QuizBreakdownItem[]
  onClose: () => void
  onQuizCompleted: (summary?: ProgressSummary) => void
}

export function QuizPanel({ quizBreakdown = [], onClose, onQuizCompleted }: QuizPanelProps) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [history, setHistory] = useState<QuizAttemptSummary[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState('')

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null)
  const [questions, setQuestions] = useState<PublicQuestion[]>([])
  const [loadingQuiz, setLoadingQuiz] = useState(false)
  const [quizError, setQuizError] = useState('')

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, OptionKey>>({})
  const [submitting, setSubmitting] = useState(false)
  const [gradedResult, setGradedResult] = useState<QuizAttemptResult | null>(null)

  async function loadLobbyData() {
    setLoadingList(true)
    setListError('')
    try {
      const [quizList, attemptHistory] = await Promise.all([getQuizzes(), getQuizHistory()])
      setQuizzes(quizList)
      setHistory(attemptHistory)
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Unable to load quizzes.')
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    loadLobbyData()
  }, [])

  async function startQuiz(quiz: Quiz) {
    setLoadingQuiz(true)
    setQuizError('')
    setGradedResult(null)
    setActiveQuiz(quiz)
    setIndex(0)
    setAnswers({})
    try {
      const res = await getQuizQuestions(quiz.id)
      setQuestions(res.questions)
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to load quiz questions.')
      setActiveQuiz(null)
    } finally {
      setLoadingQuiz(false)
    }
  }

  async function openPastAttempt(attemptId: number) {
    setLoadingQuiz(true)
    setQuizError('')
    try {
      const attempt = await getQuizAttemptResult(attemptId)
      setGradedResult(attempt)
      setActiveQuiz(null)
      setQuestions([])
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to load attempt review.')
    } finally {
      setLoadingQuiz(false)
    }
  }

  async function handleSubmitQuiz() {
    if (!activeQuiz) return
    setSubmitting(true)
    setQuizError('')
    try {
      const payload = questions.map((q) => ({
        questionId: q.id,
        selectedOption: answers[q.id],
      }))
      const result = await submitQuizAnswers(activeQuiz.id, payload)
      setGradedResult(result.attempt)
      onQuizCompleted(result.progress)
      const updatedHistory = await getQuizHistory()
      setHistory(updatedHistory)
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Failed to submit quiz answers.')
    } finally {
      setSubmitting(false)
    }
  }

  function resetToLobby() {
    setActiveQuiz(null)
    setQuestions([])
    setGradedResult(null)
    setQuizError('')
    setAnswers({})
    setIndex(0)
  }

  const currentQuestion = questions[index]
  const selectedOption = currentQuestion ? answers[currentQuestion.id] || null : null
  const allAnswered = questions.length > 0 && questions.every((q) => Boolean(answers[q.id]))

  return (
    <section className="quiz-panel" id="quiz" aria-labelledby="quiz-title">
      <div className="section-heading quiz-heading">
        <div>
          <span className="eyebrow">
            <Icon name="spark" className="h-4 w-4" /> Quick challenge
          </span>
          <h2 id="quiz-title">Food Smart Quiz</h2>
        </div>
        <div className="quiz-heading-actions">
          {(activeQuiz || gradedResult) && (
            <button type="button" className="secondary-button compact-btn" onClick={resetToLobby}>
              All quiz levels
            </button>
          )}
          <button type="button" className="text-button" onClick={onClose}>
            Back to home
          </button>
        </div>
      </div>

      {quizError && (
        <div className="state-banner error max-w-[760px] mx-auto mb-4" role="alert">
          {quizError}
        </div>
      )}

      {loadingQuiz ? (
        <div className="quiz-card">
          <p className="state-banner">Loading quiz...</p>
        </div>
      ) : gradedResult ? (
        <div className="quiz-card">
          <div className="results">
            <span className="result-icon">
              <Icon name="trophy" />
            </span>
            <p className="overline">Quiz complete • {gradedResult.difficultyLevel}</p>
            <h3>
              You scored {gradedResult.score} out of {gradedResult.totalQuestions} ({gradedResult.percentage}%)!
            </h3>
            <p>
              {gradedResult.feedbackMessage ||
                (gradedResult.percentage >= 80
                  ? 'Amazing! You are a nutrition star.'
                  : 'Great effort! Check the explanations below to learn more.')}
            </p>
            <div className="result-actions">
              {quizzes.find((q) => q.id === gradedResult.quizId) && (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    const target = quizzes.find((q) => q.id === gradedResult.quizId)
                    if (target) startQuiz(target)
                  }}
                >
                  Play again <Icon name="arrow" />
                </button>
              )}
              <button type="button" className="secondary-button" onClick={resetToLobby}>
                Choose another quiz
              </button>
            </div>
          </div>

          <div className="quiz-review-list">
            <h4>Answer Review & Explanations</h4>
            {gradedResult.results.map((item, idx) => (
              <div
                key={item.questionId}
                className={`review-item ${item.isCorrect ? 'correct' : 'incorrect'}`}
              >
                <div className="review-head">
                  <span className="review-q-num">Q{idx + 1}</span>
                  <span className={`review-status ${item.isCorrect ? 'ok' : 'bad'}`}>
                    {item.isCorrect ? 'Correct ✓' : 'Needs Review'}
                  </span>
                </div>
                <p className="review-question">{item.questionText}</p>
                <p className="review-choice">
                  Your answer: <strong>{item.selectedOption}</strong> (
                  {item.options.find((o) => o.key === item.selectedOption)?.text})
                  {!item.isCorrect && (
                    <>
                      {' '}
                      • Correct answer: <strong>{item.correctOption}</strong> (
                      {item.options.find((o) => o.key === item.correctOption)?.text})
                    </>
                  )}
                </p>
                <p className="review-explanation">{item.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      ) : activeQuiz && currentQuestion ? (
        <div className="quiz-card">
          <div className="quiz-progress">
            <span>
              {activeQuiz.title} • Question {index + 1} of {questions.length}
            </span>
            <div>
              <i style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
            </div>
          </div>

          <p className="quiz-cat-pill">
            {currentQuestion.foodCategory} • {currentQuestion.difficultyLevel}
          </p>
          <h3>{currentQuestion.questionText}</h3>

          <div className="options">
            {currentQuestion.options.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={selectedOption === option.key}
                className={selectedOption === option.key ? 'selected' : ''}
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: option.key,
                  }))
                }
              >
                <span>{option.key}</span>
                {option.text}
                <Icon name="check" />
              </button>
            ))}
          </div>

          <div className="quiz-nav-row">
            <button
              type="button"
              className="secondary-button compact-btn"
              disabled={index === 0 || submitting}
              onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
            >
              Previous
            </button>

            {index < questions.length - 1 ? (
              <button
                type="button"
                className="primary-button quiz-next"
                disabled={!selectedOption}
                onClick={() => setIndex((prev) => prev + 1)}
              >
                Next question <Icon name="arrow" />
              </button>
            ) : (
              <button
                type="button"
                className="primary-button quiz-next"
                disabled={!allAnswered || submitting}
                onClick={handleSubmitQuiz}
              >
                {submitting ? 'Checking answers...' : 'Submit & see score'} <Icon name="arrow" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="quiz-lobby-wrap">
          {listError ? (
            <div className="state-banner error" role="alert">
              {listError}
            </div>
          ) : loadingList ? (
            <div className="quiz-card">
              <p className="state-banner">Loading quiz levels...</p>
            </div>
          ) : (
            <>
              <div className="quiz-levels-grid">
                {quizzes.map((quiz) => {
                  const stats = quizBreakdown.find((b) => b.quizId === quiz.id)
                  return (
                    <article key={quiz.id} className="quiz-level-card">
                      <div className="quiz-level-top">
                        <span className={`difficulty-badge ${quiz.difficultyLevel}`}>
                          {quiz.difficultyLevel}
                        </span>
                        {stats?.completed && (
                          <span className="best-badge">Best: {stats.bestPercentage}%</span>
                        )}
                      </div>
                      <h3>{quiz.title}</h3>
                      <p>{quiz.description}</p>
                      <div className="quiz-level-meta">
                        <span>{quiz.questionCount} questions</span>
                        {stats && stats.attemptsCount > 0 && (
                          <span>{stats.attemptsCount} attempt(s)</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="primary-button"
                        disabled={quiz.questionCount === 0}
                        onClick={() => startQuiz(quiz)}
                      >
                        {quiz.questionCount === 0 ? 'No questions yet' : 'Start quiz'} <Icon name="play" />
                      </button>
                    </article>
                  )
                })}
              </div>

              <div className="quiz-history-card">
                <div className="history-head">
                  <h3>Your Recent Quiz Attempts</h3>
                  <span>{history.length} total</span>
                </div>
                {history.length === 0 ? (
                  <p className="empty-copy">You haven&apos;t completed a quiz yet. Pick a level above to begin!</p>
                ) : (
                  <div className="history-list">
                    {history.slice(0, 6).map((attempt) => (
                      <div key={attempt.attemptId} className="history-row">
                        <div>
                          <strong>{attempt.quizTitle}</strong>
                          <small>
                            {new Date(attempt.completedAt).toLocaleString()} • {attempt.difficultyLevel}
                          </small>
                        </div>
                        <div className="history-row-right">
                          <span className="score-pill">
                            {attempt.score}/{attempt.totalQuestions} ({attempt.percentage}%)
                          </span>
                          <button
                            type="button"
                            className="review-link-btn"
                            onClick={() => openPastAttempt(attempt.attemptId)}
                          >
                            Review
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
