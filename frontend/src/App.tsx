import { useCallback, useEffect, useState } from 'react'
import { getCurrentUser, logoutUser } from '@/api/authApi'
import { clearStoredToken, getStoredToken, setUnauthorizedHandler } from '@/api/client'
import { getActivities, getCategories } from '@/api/foodApi'
import { getProgressOverview } from '@/api/progressApi'
import { AdminDashboard } from '@/components/AdminDashboard'
import { CampsSection } from '@/components/CampsSection'
import { FoodExplorerSection } from '@/components/FoodExplorerSection'
import { Icon } from '@/components/Icon'
import { LoginView } from '@/components/LoginView'
import { ProfilePanel } from '@/components/ProfilePanel'
import { ProgressPanel } from '@/components/ProgressPanel'
import { QuizPanel } from '@/components/QuizPanel'
import type {
  EducationalActivity,
  FoodCategory,
  ProgressOverview,
  User,
} from '@/types/api'

type ActiveView = 'home' | 'quiz' | 'progress' | 'profile' | 'admin'

function HomePortal({
  user,
  onUserUpdated,
  onLogout,
}: {
  user: User
  onUserUpdated: (user: User) => void
  onLogout: () => void
}) {
  const [activeView, setActiveView] = useState<ActiveView>('home')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [categories, setCategories] = useState<FoodCategory[]>([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')

  const [activities, setActivities] = useState<EducationalActivity[]>([])
  const [loadingActivities, setLoadingActivities] = useState(true)
  const [activitiesError, setActivitiesError] = useState('')

  const [progress, setProgress] = useState<ProgressOverview | null>(null)

  const refreshData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoadingCategories(true)
      setLoadingActivities(true)
    }
    setCategoriesError('')
    setActivitiesError('')

    const [catRes, actRes, progRes] = await Promise.allSettled([
      getCategories(),
      getActivities(),
      getProgressOverview(),
    ])

    if (catRes.status === 'fulfilled') {
      setCategories(catRes.value)
    } else if (!silent) {
      setCategoriesError(
        catRes.reason instanceof Error ? catRes.reason.message : 'Unable to load food groups.',
      )
    }
    if (!silent) setLoadingCategories(false)

    if (actRes.status === 'fulfilled') {
      setActivities(actRes.value)
    } else if (!silent) {
      setActivitiesError(
        actRes.reason instanceof Error ? actRes.reason.message : 'Unable to load camp activities.',
      )
    }
    if (!silent) setLoadingActivities(false)

    if (progRes.status === 'fulfilled') {
      setProgress(progRes.value)
    }
  }, [])

  useEffect(() => {
    refreshData(false)
  }, [refreshData])

  function navigateToSection(sectionId: string) {
    setMobileMenuOpen(false)
    if (activeView !== 'home') {
      setActiveView('home')
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
        })
      })
      return
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
  }

  function openView(view: ActiveView) {
    setMobileMenuOpen(false)
    setActiveView(view)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleLogoutClick() {
    setLoggingOut(true)
    try {
      await logoutUser()
    } finally {
      setLoggingOut(false)
      onLogout()
    }
  }

  const firstName = user.name.trim().split(/\s+/)[0] || user.name
  const totalQuizzes = progress?.summary.totalQuizzes ?? 3
  const overallProgressPct = progress?.summary.learningProgress ?? 0

  return (
    <div className="site-shell">
      <header className="topbar">
        <a
          href="#home"
          className="brand"
          aria-label="NutriQuest home"
          onClick={(e) => {
            e.preventDefault()
            navigateToSection('home')
          }}
        >
          <span className="brand-mark">
            <Icon name="apple" className="h-7 w-7" />
          </span>
          <span>
            Nutri<span>Quest</span>
          </span>
        </a>

        <nav aria-label="Main navigation">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault()
              navigateToSection('home')
            }}
          >
            Home
          </a>
          <a
            href="#learn"
            onClick={(e) => {
              e.preventDefault()
              navigateToSection('learn')
            }}
          >
            Learn
          </a>
          <a
            href="#camps"
            onClick={(e) => {
              e.preventDefault()
              navigateToSection('camps')
            }}
          >
            Fun Camps
          </a>
          <button
            type="button"
            className={activeView === 'quiz' ? 'nav-active' : ''}
            onClick={() => openView('quiz')}
          >
            Play Quiz
          </button>
          <button
            type="button"
            className={activeView === 'progress' ? 'nav-active' : ''}
            onClick={() => openView('progress')}
          >
            Progress
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              className={activeView === 'admin' ? 'nav-active' : ''}
              onClick={() => openView('admin')}
            >
              Admin
            </button>
          )}
        </nav>

        <div className="user-menu">
          <button
            type="button"
            className="user-pill-btn"
            onClick={() => openView('profile')}
            title="View & edit profile"
          >
            <Icon name="person" /> Hi, {firstName}
          </button>
          <button type="button" onClick={handleLogoutClick} disabled={loggingOut}>
            {loggingOut ? 'Leaving...' : 'Log out'}
          </button>
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-nav-drawer" role="navigation" aria-label="Mobile navigation">
          <button type="button" onClick={() => navigateToSection('home')}>
            Home
          </button>
          <button type="button" onClick={() => navigateToSection('learn')}>
            Learn Food Groups
          </button>
          <button type="button" onClick={() => navigateToSection('camps')}>
            Fun Camps
          </button>
          <button type="button" onClick={() => openView('quiz')}>
            Play Quiz
          </button>
          <button type="button" onClick={() => openView('progress')}>
            My Progress ({overallProgressPct}%)
          </button>
          <button type="button" onClick={() => openView('profile')}>
            Profile Settings
          </button>
          {user.role === 'admin' && (
            <button type="button" onClick={() => openView('admin')}>
              Admin Dashboard
            </button>
          )}
        </div>
      )}

      <main>
        {activeView === 'quiz' ? (
          <QuizPanel
            quizBreakdown={progress?.quizBreakdown}
            onClose={() => openView('home')}
            onQuizCompleted={() => {
              refreshData(true)
            }}
          />
        ) : activeView === 'progress' ? (
          <ProgressPanel
            onBackHome={() => openView('home')}
            onOpenQuiz={() => openView('quiz')}
          />
        ) : activeView === 'profile' ? (
          <ProfilePanel
            user={user}
            onUserUpdated={onUserUpdated}
            onBackHome={() => openView('home')}
          />
        ) : activeView === 'admin' && user.role === 'admin' ? (
          <AdminDashboard
            onBackHome={() => openView('home')}
            onContentChanged={() => {
              refreshData(true)
            }}
          />
        ) : (
          <>
            <section className="hero" id="home">
              <div className="hero-copy">
                <span className="eyebrow">
                  <Icon name="spark" className="h-4 w-4" /> Big ideas for growing minds
                </span>
                <h1>
                  Eat smart.
                  <br />
                  Grow <em>strong.</em>
                </h1>
                <p>
                  Join a delicious adventure where food becomes fun, healthy choices become easy, and every child becomes a nutrition hero.
                </p>
                <div className="hero-actions">
                  <button type="button" className="primary-button" onClick={() => openView('quiz')}>
                    Play the food quiz <Icon name="play" />
                  </button>
                  <a
                    className="secondary-button"
                    href="#learn"
                    onClick={(e) => {
                      e.preventDefault()
                      navigateToSection('learn')
                    }}
                  >
                    Explore food groups <Icon name="arrow" />
                  </a>
                </div>
                <div className="hero-stats">
                  <div>
                    <strong>{categories.length || 7}</strong>
                    <span>Food groups</span>
                  </div>
                  <div>
                    <strong>{totalQuizzes}</strong>
                    <span>Quiz levels</span>
                  </div>
                  <div>
                    <strong>{overallProgressPct}%</strong>
                    <span>Your progress</span>
                  </div>
                </div>
              </div>
              <div className="hero-visual" aria-label="Illustration of a balanced plate">
                <span className="float-card card-vitamins">
                  <Icon name="leaf" />
                  <b>Vitamins</b>
                  <small>Help you shine</small>
                </span>
                <div className="hero-circle">
                  <div className="plate large">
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
                <span className="float-card card-energy">
                  <Icon name="spark" />
                  <b>Energy</b>
                  <small>Ready to play</small>
                </span>
              </div>
            </section>

            <FoodExplorerSection
              categories={categories}
              loadingCategories={loadingCategories}
              categoriesError={categoriesError}
            />

            <CampsSection
              activities={activities}
              completedActivityIds={progress?.completedActivityIds || []}
              loading={loadingActivities}
              error={activitiesError}
              onActivityCompleted={() => {
                refreshData(true)
              }}
            />
          </>
        )}
      </main>

      <footer>
        <a
          href="#home"
          className="brand"
          onClick={(e) => {
            e.preventDefault()
            navigateToSection('home')
          }}
        >
          <span className="brand-mark">
            <Icon name="apple" />
          </span>
          <span>
            Nutri<span>Quest</span>
          </span>
        </a>
        <p>Helping young minds make bright, balanced choices.</p>
        <span>Educational nutrition portal</span>
      </footer>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [restoringSession, setRestoringSession] = useState(true)

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
    })

    const token = getStoredToken()
    if (!token) {
      setRestoringSession(false)
      return
    }

    let cancelled = false
    getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser)
        }
      })
      .catch(() => {
        clearStoredToken()
        if (!cancelled) {
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRestoringSession(false)
        }
      })

    return () => {
      cancelled = true
      setUnauthorizedHandler(null)
    }
  }, [])

  if (restoringSession) {
    return (
      <main className="login-shell">
        <div className="session-loader">
          <span className="brand-mark">
            <Icon name="apple" className="h-6 w-6" />
          </span>
          <p>Loading your NutriQuest adventure...</p>
        </div>
      </main>
    )
  }

  return user ? (
    <HomePortal
      user={user}
      onUserUpdated={setUser}
      onLogout={() => {
        clearStoredToken()
        setUser(null)
      }}
    />
  ) : (
    <LoginView onAuthenticated={setUser} />
  )
}
