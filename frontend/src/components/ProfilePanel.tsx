import { type FormEvent, useState } from 'react'
import { updateUserProfile } from '@/api/authApi'
import type { User } from '@/types/api'
import { Icon } from './Icon'

interface ProfilePanelProps {
  user: User
  onUserUpdated: (user: User) => void
  onBackHome: () => void
}

export function ProfilePanel({ user, onUserUpdated, onBackHome }: ProfilePanelProps) {
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const payload: {
      name?: string
      email?: string
      currentPassword?: string
      newPassword?: string
      confirmPassword?: string
    } = {}

    if (name.trim() !== user.name) {
      payload.name = name.trim()
    }
    if (email.trim().toLowerCase() !== user.email.toLowerCase()) {
      payload.email = email.trim().toLowerCase()
    }
    if (newPassword) {
      if (!currentPassword) {
        setError('Please enter your current password to set a new password.')
        return
      }
      if (newPassword !== confirmPassword) {
        setError('New passwords do not match.')
        return
      }
      payload.currentPassword = currentPassword
      payload.newPassword = newPassword
      payload.confirmPassword = confirmPassword
    }

    if (Object.keys(payload).length === 0) {
      setError('No changes made yet.')
      return
    }

    setSaving(true)
    try {
      const res = await updateUserProfile(payload)
      onUserUpdated(res.data.user)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setSuccess(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="quiz-panel" aria-labelledby="profile-title">
      <div className="section-heading quiz-heading">
        <div>
          <span className="eyebrow">
            <Icon name="person" className="h-4 w-4" /> Account settings
          </span>
          <h2 id="profile-title">Explorer Profile</h2>
        </div>
        <button type="button" className="text-button" onClick={onBackHome}>
          Back to home
        </button>
      </div>

      <div className="quiz-card">
        <div className="profile-role-bar">
          <span>Account Role:</span>
          <strong className="role-chip">{user.role === 'admin' ? 'Administrator' : 'Child Explorer'}</strong>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="profile-name">Display name</label>
          <div className="input-shell">
            <Icon name="person" />
            <input
              id="profile-name"
              value={name}
              disabled={saving}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <label htmlFor="profile-email">Email address</label>
          <div className="input-shell">
            <Icon name="mail" />
            <input
              id="profile-email"
              type="email"
              value={email}
              disabled={saving}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <hr className="profile-divider" />
          <p className="overline">Change Password (Optional)</p>

          <label htmlFor="profile-cur-pwd">Current password</label>
          <div className="input-shell">
            <Icon name="lock" />
            <input
              id="profile-cur-pwd"
              type="password"
              value={currentPassword}
              disabled={saving}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
            />
          </div>

          <label htmlFor="profile-new-pwd">New password</label>
          <div className="input-shell">
            <Icon name="lock" />
            <input
              id="profile-new-pwd"
              type="password"
              value={newPassword}
              disabled={saving}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars with upper, lower, and number"
            />
          </div>

          <label htmlFor="profile-confirm-pwd">Confirm new password</label>
          <div className="input-shell">
            <Icon name="lock" />
            <input
              id="profile-confirm-pwd"
              type="password"
              value={confirmPassword}
              disabled={saving}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="form-success" role="status">
              <Icon name="check" /> {success}
            </p>
          )}

          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? 'Saving changes...' : 'Save profile changes'} <Icon name="arrow" />
          </button>
        </form>
      </div>
    </section>
  )
}
