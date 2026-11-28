import { useState } from 'react'
import { completeActivity } from '@/api/progressApi'
import type { EducationalActivity } from '@/types/api'
import { Icon } from './Icon'

interface CampsSectionProps {
  activities: EducationalActivity[]
  completedActivityIds: number[]
  loading: boolean
  error: string
  onActivityCompleted: () => void
}

export function CampsSection({
  activities,
  completedActivityIds,
  loading,
  error,
  onActivityCompleted,
}: CampsSectionProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [submittingId, setSubmittingId] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const activeActivity =
    activities.find((item) => item.id === selectedId) || activities[0] || null

  const isCompleted = activeActivity ? completedActivityIds.includes(activeActivity.id) : false

  async function handleComplete(activityId: number) {
    setSubmittingId(activityId)
    setFeedback(null)
    try {
      const res = await completeActivity(activityId)
      setFeedback({ type: 'success', text: res.message })
      onActivityCompleted()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save activity completion.',
      })
    } finally {
      setSubmittingId(null)
    }
  }

  return (
    <section className="camp-section" id="camps">
      <div className="camp-copy">
        <span className="eyebrow eyebrow-light">
          <Icon name="calendar" className="h-4 w-4" /> Learn together
        </span>
        <h2>Fun + Food Camps</h2>
        <p>
          Hands-on games, colorful plates, and simple activities help children understand a balanced diet in a joyful way.
        </p>

        {error ? (
          <p className="camp-error" role="alert">
            {error}
          </p>
        ) : loading ? (
          <p className="camp-loading">Loading camp activities...</p>
        ) : (
          <div className="camp-list" role="tablist" aria-label="Educational activities">
            {activities.map((activity) => {
              const done = completedActivityIds.includes(activity.id)
              const selected = activeActivity?.id === activity.id
              return (
                <button
                  key={activity.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`camp-tab ${selected ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedId(activity.id)
                    setFeedback(null)
                  }}
                >
                  <span className="camp-tab-check">{done ? <Icon name="check" className="h-4 w-4" /> : '•'}</span>
                  <span>{activity.title}</span>
                </button>
              )
            })}
          </div>
        )}

        <button
          type="button"
          className="light-button"
          onClick={() => document.getElementById('camp-info')?.scrollIntoView({ behavior: 'smooth' })}
        >
          Discover camp activities <Icon name="arrow" />
        </button>
      </div>

      <div className="camp-card" id="camp-info">
        {activeActivity ? (
          <>
            <div className="camp-card-top">
              <span className="camp-icon">
                <Icon name="book" />
              </span>
              {isCompleted && (
                <span className="camp-done-badge">
                  <Icon name="check" className="h-4 w-4" /> Completed
                </span>
              )}
            </div>
            <p className="overline">{activeActivity.category}</p>
            <h3>{activeActivity.title}</h3>
            <p>{activeActivity.description}</p>

            <div className="camp-instructions">
              <strong>How to play:</strong>
              <ol>
                {activeActivity.instructions.split('\n').map((step, i) => (
                  <li key={i}>{step.replace(/^\d+\.\s*/, '')}</li>
                ))}
              </ol>
            </div>

            <div className="camp-meta">
              <span>
                <Icon name="calendar" /> {activeActivity.durationMinutes} minutes
              </span>
              <span>{activeActivity.ageGroup}</span>
            </div>

            {feedback && (
              <p
                className={feedback.type === 'error' ? 'camp-feedback error' : 'camp-feedback success'}
                role={feedback.type === 'error' ? 'alert' : 'status'}
              >
                {feedback.text}
              </p>
            )}

            <button
              type="button"
              className="camp-complete-btn"
              disabled={submittingId === activeActivity.id || isCompleted}
              onClick={() => handleComplete(activeActivity.id)}
            >
              {submittingId === activeActivity.id
                ? 'Saving...'
                : isCompleted
                  ? 'Activity Completed ✓'
                  : 'Mark Activity Complete'}
            </button>
          </>
        ) : (
          <p>No camp activities available yet.</p>
        )}
      </div>
    </section>
  )
}
