import { type FormEvent, useState } from 'react'
import { loginUser, registerUser } from '@/api/authApi'
import type { User } from '@/types/api'
import { Icon } from './Icon'

type AuthMode = 'login' | 'register'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateClientPassword(password: string): string | null {
  if (password !== password.trim()) {
    return 'Password cannot start or end with spaces.'
  }
  if (password.length < 8 || password.length > 72) {
    return 'Password must be between 8 and 72 characters.'
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, and at least one number.'
  }
  return null
}

export function LoginView({ onAuthenticated }: { onAuthenticated: (user: User) => void }) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setName('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setShowHelp(false)
    setError('')
    setNotice('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')

    const cleanEmail = email.trim().toLowerCase()
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (mode === 'register') {
      const cleanName = name.trim()
      if (cleanName.length < 2) {
        setError('Please enter your name (at least 2 characters).')
        return
      }
      const pwdIssue = validateClientPassword(password)
      if (pwdIssue) {
        setError(pwdIssue)
        return
      }
      if (password !== confirmPassword) {
        setError('The passwords do not match. Please try again.')
        return
      }

      setSubmitting(true)
      try {
        const result = await registerUser({
          name: cleanName,
          email: cleanEmail,
          password,
          confirmPassword,
        })
        onAuthenticated(result.user)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to create account.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (!password) {
      setError('Please enter your password to continue.')
      return
    }

    setSubmitting(true)
    try {
      const result = await loginUser({ email: cleanEmail, password })
      onAuthenticated(result.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const title = mode === 'login' ? 'Ready to learn?' : 'Create your account'
  const intro =
    mode === 'login'
      ? 'Sign in to continue your healthy adventure.'
      : 'Register once, then start exploring food groups and quizzes.'

  return (
    <main className="login-shell">
      <div className="login-blob blob-one" />
      <div className="login-blob blob-two" />
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-art">
          <a href="#top" className="brand brand-light" aria-label="NutriQuest home" onClick={(e) => e.preventDefault()}>
            <span className="brand-mark">
              <Icon name="apple" className="h-7 w-7" />
            </span>
            <span>
              Nutri<span>Quest</span>
            </span>
          </a>
          <div className="art-copy">
            <span className="eyebrow eyebrow-light">
              <Icon name="spark" className="h-4 w-4" /> Learn. Play. Grow.
            </span>
            <h1>
              Healthy choices
              <br />
              start with <em>you!</em>
            </h1>
            <p>Explore the colorful world of food and discover how every bite helps you grow.</p>
          </div>
          <div className="plate-illustration" aria-hidden="true">
            <div className="plate">
              <span className="food food-leaf">
                <Icon name="leaf" />
              </span>
              <span className="food food-apple">
                <Icon name="apple" />
              </span>
              <span className="food food-grain">
                <Icon name="grain" />
              </span>
              <span className="food food-milk">
                <Icon name="milk" />
              </span>
            </div>
          </div>
          <p className="art-note">
            <Icon name="check" /> Fun nutrition lessons made for curious minds
          </p>
        </div>

        <div className="login-form-wrap">
          <div className="mobile-brand">
            <span className="brand-mark">
              <Icon name="apple" className="h-6 w-6" />
            </span>
            <strong>
              Nutri<span>Quest</span>
            </strong>
          </div>
          <div className="welcome-icon">
            <Icon name="person" className="h-7 w-7" />
          </div>
          <p className="overline">{mode === 'login' ? 'Welcome, explorer!' : 'New explorer'}</p>
          <h2 id="login-title">{title}</h2>
          <p className="form-intro">{intro}</p>

          <form onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <>
                <label htmlFor="auth-name">Your name</label>
                <div className="input-shell">
                  <Icon name="person" />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    disabled={submitting}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      setError('')
                    }}
                    placeholder="Enter your name"
                  />
                </div>
              </>
            )}

            <label htmlFor="auth-email">Email address</label>
            <div className="input-shell">
              <Icon name="mail" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                disabled={submitting}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                  setNotice('')
                }}
                placeholder="explorer@example.com"
              />
            </div>

            <div className="password-label">
              <label htmlFor="auth-password">Password</label>
              {mode === 'login' && (
                <button type="button" onClick={() => setShowHelp((prev) => !prev)}>
                  Need password help?
                </button>
              )}
            </div>
            <div className="input-shell">
              <Icon name="lock" />
              <input
                id="auth-password"
                type="password"
                maxLength={72}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                disabled={submitting}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                placeholder="Enter your password"
                aria-describedby="password-help"
              />
            </div>
            <p className="password-help" id="password-help">
              <Icon name="check" />
              {mode === 'register'
                ? '8+ characters with uppercase, lowercase, and at least one number'
                : 'Your password is safely encrypted'}
            </p>

            {mode === 'register' && (
              <>
                <label htmlFor="auth-confirm-password">Confirm password</label>
                <div className="input-shell">
                  <Icon name="lock" />
                  <input
                    id="auth-confirm-password"
                    type="password"
                    maxLength={72}
                    autoComplete="new-password"
                    disabled={submitting}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value)
                      setError('')
                    }}
                    placeholder="Enter the password again"
                  />
                </div>
              </>
            )}

            {showHelp && (
              <p className="form-note-box" role="note">
                For child safety, passwords cannot be overwritten without signing in. You can update your password anytime from Profile Settings once logged in.
              </p>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="form-success" role="status">
                <Icon name="check" /> {notice}
              </p>
            )}

            <button className="primary-button" type="submit" disabled={submitting}>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign in and explore'
                  : 'Create my account'}{' '}
              <Icon name="arrow" />
            </button>
          </form>

          <div className="auth-switch">
            {mode === 'login' ? (
              <p>
                New to NutriQuest?{' '}
                <button type="button" onClick={() => changeMode('register')}>
                  Register as a new user
                </button>
              </p>
            ) : (
              <p>
                Already have an account?{' '}
                <button type="button" onClick={() => changeMode('login')}>
                  Back to sign in
                </button>
              </p>
            )}
          </div>
          <p className="privacy-note">Minimal account info collected — built for child-safe nutrition learning.</p>
        </div>
      </section>
    </main>
  )
}
