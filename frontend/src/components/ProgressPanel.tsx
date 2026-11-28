import { useEffect, useState } from 'react'
import { getProgressHistory, getProgressOverview } from '@/api/progressApi'
import { getQuizAttemptResult } from '@/api/quizApi'
import type { ProgressHistory, ProgressOverview, QuizAttemptResult } from '@/types/api'
import { Icon } from './Icon'

interface ProgressPanelProps {
  onBackHome: () => void
  onOpenQuiz: () => void
}

export function ProgressPanel({ onBackHome, onOpenQuiz }: ProgressPanelProps) {
  const [overview, setOverview] = useState<ProgressOverview | null>(null)
  const [history, setHistory] = useState<ProgressHistory | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedAttempt, setSelectedAttempt] = useState<QuizAttemptResult | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [ov, hist] = await Promise.all([getProgressOverview(), getProgressHistory()])
        if (!cancelled) {
          setOverview(ov)
          setHistory(hist)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load learning progress.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleInspectAttempt(attemptId: number) {
    try {
      const detail = await getQuizAttemptResult(attemptId)
      setSelectedAttempt(detail)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load attempt details.')
    }
  }

  return (
    <section className="quiz-panel" aria-labelledby="progress-title">
      <div className="section-heading quiz-heading">
        <div>
          <span className="eyebrow">
            <Icon name="chart" className="h-4 w-4" /> My learning journey
          </span>
          <h2 id="progress-title">Learning Progress</h2>
        </div>
        <div className="quiz-heading-actions">
          <button type="button" className="secondary-button compact-btn" onClick={onOpenQuiz}>
            Play a quiz
          </button>
          <button type="button" className="text-button" onClick={onBackHome}>
            Back to home
          </button>
        </div>
      </div>

      {error ? (
        <div className="state-banner error max-w-[1100px] mx-auto" role="alert">
          {error}
        </div>
      ) : loading || !overview || !history ? (
        <div className="quiz-card">
          <p className="state-banner">Loading your nutrition progress...</p>
        </div>
      ) : (
        <div className="progress-dashboard">
          <div className="progress-banner-card">
            <div className="progress-banner-top">
              <div>
                <p className="overline">Overall Mastery</p>
                <h3>{overview.summary.learningProgress}% Complete</h3>
              </div>
              <span className="trophy-chip">
                <Icon name="trophy" className="h-6 w-6" /> Best Quiz: {overview.summary.bestQuizScore}%
              </span>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ width: `${Math.min(100, overview.summary.learningProgress)}%` }}
              />
            </div>
            <div className="kpi-grid">
              <div className="kpi-box">
                <small>Quizzes Completed</small>
                <strong>
                  {overview.summary.completedQuizzes} / {overview.summary.totalQuizzes}
                </strong>
              </div>
              <div className="kpi-box">
                <small>Activities Done</small>
                <strong>
                  {overview.summary.completedActivities} / {overview.summary.totalActivities}
                </strong>
              </div>
              <div className="kpi-box">
                <small>Avg Quiz Score</small>
                <strong>{overview.summary.quizPerformance}%</strong>
              </div>
              <div className="kpi-box">
                <small>Total Attempts</small>
                <strong>{overview.summary.totalQuizAttempts}</strong>
              </div>
            </div>
          </div>

          <div className="progress-columns">
            <div className="progress-card-box">
              <h3>Earned Milestones</h3>
              <div className="milestone-list">
                {overview.milestones.map((badge) => (
                  <div key={badge.id} className={`milestone-item ${badge.earned ? 'earned' : 'locked'}`}>
                    <span className="milestone-icon">
                      <Icon name={badge.earned ? 'check' : 'spark'} className="h-4 w-4" />
                    </span>
                    <div>
                      <strong>{badge.title}</strong>
                      <small>{badge.description}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="progress-card-box">
              <h3>Quiz Level Breakdown</h3>
              <div className="breakdown-list">
                {overview.quizBreakdown.map((item) => (
                  <div key={item.quizId} className="breakdown-row">
                    <div>
                      <strong>{item.title}</strong>
                      <small>
                        {item.difficultyLevel} • {item.attemptsCount} attempt(s)
                      </small>
                    </div>
                    <span className={`score-pill ${item.completed ? '' : 'muted'}`}>
                      {item.completed ? `Best ${item.bestPercentage}%` : 'Not tried yet'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="progress-card-box">
            <h3>Learning Activity Timeline</h3>
            {history.timeline.length === 0 ? (
              <p className="empty-copy">Complete a quiz or Fun + Food Camp activity to start building your timeline!</p>
            ) : (
              <div className="history-list">
                {history.timeline.map((entry) => (
                  <div key={`${entry.type}-${entry.id}`} className="history-row">
                    <div>
                      <strong>
                        {entry.type === 'quiz' ? 'Quiz: ' : 'Activity: '}
                        {entry.title}
                      </strong>
                      <small>
                        {entry.detail} • {new Date(entry.timestamp).toLocaleString()}
                      </small>
                    </div>
                    {entry.type === 'quiz' ? (
                      <button
                        type="button"
                        className="review-link-btn"
                        onClick={() => handleInspectAttempt(entry.id)}
                      >
                        Review answers
                      </button>
                    ) : (
                      <span className="score-pill">Completed ✓</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {selectedAttempt && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attempt-modal-title"
          onClick={() => setSelectedAttempt(null)}
        >
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <p className="overline">Attempt #{selectedAttempt.attemptId}</p>
                <h3 id="attempt-modal-title">
                  {selectedAttempt.quizTitle} — {selectedAttempt.score}/{selectedAttempt.totalQuestions} (
                  {selectedAttempt.percentage}%)
                </h3>
              </div>
              <button
                type="button"
                className="icon-close-btn"
                aria-label="Close attempt details"
                onClick={() => setSelectedAttempt(null)}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="quiz-review-list">
              {selectedAttempt.results.map((item, idx) => (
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
                    Your answer: <strong>{item.selectedOption}</strong> • Correct answer:{' '}
                    <strong>{item.correctOption}</strong>
                  </p>
                  <p className="review-explanation">{item.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
