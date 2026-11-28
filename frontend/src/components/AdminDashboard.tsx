import { type FormEvent, useEffect, useState } from 'react'
import {
  createAdminActivity,
  createAdminCategory,
  createAdminFood,
  createAdminQuestion,
  deleteAdminActivity,
  deleteAdminCategory,
  deleteAdminFood,
  deleteAdminQuestion,
  getAdminActivities,
  getAdminAttempts,
  getAdminOverview,
  getAdminQuestions,
  getAdminUsers,
  getStudentPerformance,
  updateAdminActivity,
  updateAdminCategory,
  updateAdminFood,
  updateAdminQuestion,
} from '@/api/adminApi'
import { getCategories, getFoods } from '@/api/foodApi'
import { getQuizzes } from '@/api/quizApi'
import type {
  AdminOverview,
  AdminQuestionRecord,
  AdminUserRecord,
  DifficultyLevel,
  EducationalActivity,
  FoodCategory,
  FoodItem,
  OptionKey,
  Quiz,
  StudentPerformanceRecord,
} from '@/types/api'
import { Icon } from './Icon'

type AdminTab = 'overview' | 'categories' | 'foods' | 'questions' | 'activities'

interface AdminDashboardProps {
  onBackHome: () => void
  onContentChanged: () => void
}

export function AdminDashboard({ onBackHome, onContentChanged }: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [users, setUsers] = useState<AdminUserRecord[]>([])
  const [students, setStudents] = useState<StudentPerformanceRecord[]>([])
  const [attempts, setAttempts] = useState<Awaited<ReturnType<typeof getAdminAttempts>>>([])

  const [categories, setCategories] = useState<FoodCategory[]>([])
  const [foods, setFoods] = useState<FoodItem[]>([])
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [questions, setQuestions] = useState<AdminQuestionRecord[]>([])
  const [activities, setActivities] = useState<EducationalActivity[]>([])

  // Category Form State
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [catName, setCatName] = useState('')
  const [catDesc, setCatDesc] = useState('')
  const [catRole, setCatRole] = useState('')
  const [catIcon, setCatIcon] = useState('leaf')

  // Food Form State
  const [editingFoodId, setEditingFoodId] = useState<number | null>(null)
  const [foodCategoryId, setFoodCategoryId] = useState<number>(1)
  const [foodName, setFoodName] = useState('')
  const [foodDesc, setFoodDesc] = useState('')
  const [foodHealthy, setFoodHealthy] = useState(true)
  const [foodServing, setFoodServing] = useState('')
  const [foodCalories, setFoodCalories] = useState('')
  const [foodVitamins, setFoodVitamins] = useState('')
  const [foodSummary, setFoodSummary] = useState('')
  const [foodImageUrl, setFoodImageUrl] = useState('')

  // Question Form State
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null)
  const [qQuizId, setQQuizId] = useState<number>(1)
  const [qFilterQuizId, setQFilterQuizId] = useState<number>(0)
  const [qCategoryLabel, setQCategoryLabel] = useState('Balanced Diet')
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('easy')
  const [qText, setQText] = useState('')
  const [qOptA, setQOptA] = useState('')
  const [qOptB, setQOptB] = useState('')
  const [qOptC, setQOptC] = useState('')
  const [qOptD, setQOptD] = useState('')
  const [qCorrect, setQCorrect] = useState<OptionKey>('A')
  const [qExplanation, setQExplanation] = useState('')

  // Activity Form State
  const [editingActivityId, setEditingActivityId] = useState<number | null>(null)
  const [actTitle, setActTitle] = useState('')
  const [actDesc, setActDesc] = useState('')
  const [actInstructions, setActInstructions] = useState('')
  const [actCategory, setActCategory] = useState('Balanced Diets')
  const [actDuration, setActDuration] = useState('20')
  const [actAgeGroup, setActAgeGroup] = useState('Ages 7-12')

  async function refreshAll() {
    setLoading(true)
    try {
      const [ov, usr, perf, att, cats, fdList, qzList, qList, actList] = await Promise.all([
        getAdminOverview(),
        getAdminUsers(),
        getStudentPerformance(),
        getAdminAttempts(),
        getCategories(),
        getFoods(),
        getQuizzes(),
        getAdminQuestions(),
        getAdminActivities(),
      ])
      setOverview(ov)
      setUsers(usr)
      setStudents(perf)
      setAttempts(att)
      setCategories(cats)
      if (cats.length > 0 && !cats.some((c) => c.id === foodCategoryId)) {
        setFoodCategoryId(cats[0].id)
      }
      setFoods(fdList)
      setQuizzes(qzList)
      setQuestions(qList)
      setActivities(actList)
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load admin dashboard data.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshAll()
  }, [])

  function showSuccess(text: string) {
    setNotice({ type: 'success', text })
    onContentChanged()
  }

  function showError(err: unknown, fallback: string) {
    setNotice({ type: 'error', text: err instanceof Error ? err.message : fallback })
  }

  // --- Category Handlers ---
  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault()
    setNotice(null)
    try {
      const payload = {
        name: catName,
        description: catDesc,
        roleInBody: catRole,
        iconKey: catIcon,
        colorTheme: 'bg-[#e5f5d5] text-[#31743a]',
      }
      if (editingCategoryId) {
        await updateAdminCategory(editingCategoryId, payload)
        showSuccess('Food category updated.')
      } else {
        await createAdminCategory(payload)
        showSuccess('Food category created.')
      }
      setEditingCategoryId(null)
      setCatName('')
      setCatDesc('')
      setCatRole('')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to save category.')
    }
  }

  async function handleDeleteCategory(id: number) {
    setNotice(null)
    try {
      await deleteAdminCategory(id)
      showSuccess('Food category deleted.')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to delete category.')
    }
  }

  // --- Food Handlers ---
  async function handleSaveFood(e: FormEvent) {
    e.preventDefault()
    setNotice(null)
    try {
      const payload = {
        categoryId: foodCategoryId,
        name: foodName,
        description: foodDesc,
        isHealthyChoice: foodHealthy,
        servingSize: foodServing || undefined,
        calories: foodCalories ? Number(foodCalories) : null,
        keyVitamins: foodVitamins || undefined,
        nutritionalInfo: foodSummary || undefined,
        imageUrl: foodImageUrl.trim() || null,
      }
      if (editingFoodId) {
        await updateAdminFood(editingFoodId, payload)
        showSuccess('Food item updated.')
      } else {
        await createAdminFood(payload)
        showSuccess('Food item created.')
      }
      setEditingFoodId(null)
      setFoodName('')
      setFoodDesc('')
      setFoodServing('')
      setFoodCalories('')
      setFoodVitamins('')
      setFoodSummary('')
      setFoodImageUrl('')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to save food item.')
    }
  }

  async function handleDeleteFood(id: number) {
    setNotice(null)
    try {
      await deleteAdminFood(id)
      showSuccess('Food item deleted.')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to delete food item.')
    }
  }

  // --- Question Handlers ---
  async function handleSaveQuestion(e: FormEvent) {
    e.preventDefault()
    setNotice(null)
    try {
      const payload = {
        quizId: qQuizId,
        foodCategory: qCategoryLabel,
        difficultyLevel: qDifficulty,
        questionText: qText,
        optionA: qOptA,
        optionB: qOptB,
        optionC: qOptC,
        optionD: qOptD.trim() || undefined,
        correctOption: qCorrect,
        explanation: qExplanation,
      }
      if (editingQuestionId) {
        await updateAdminQuestion(editingQuestionId, payload)
        showSuccess('Quiz question updated.')
      } else {
        await createAdminQuestion(payload)
        showSuccess('Quiz question added.')
      }
      setEditingQuestionId(null)
      setQText('')
      setQOptA('')
      setQOptB('')
      setQOptC('')
      setQOptD('')
      setQCorrect('A')
      setQExplanation('')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to save quiz question.')
    }
  }

  async function handleDeleteQuestion(id: number) {
    setNotice(null)
    try {
      await deleteAdminQuestion(id)
      showSuccess('Quiz question deleted.')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to delete quiz question.')
    }
  }

  // --- Activity Handlers ---
  async function handleSaveActivity(e: FormEvent) {
    e.preventDefault()
    setNotice(null)
    try {
      const payload = {
        title: actTitle,
        description: actDesc,
        instructions: actInstructions,
        category: actCategory,
        durationMinutes: Number(actDuration) || 20,
        ageGroup: actAgeGroup,
      }
      if (editingActivityId) {
        await updateAdminActivity(editingActivityId, payload)
        showSuccess('Educational activity updated.')
      } else {
        await createAdminActivity(payload)
        showSuccess('Educational activity created.')
      }
      setEditingActivityId(null)
      setActTitle('')
      setActDesc('')
      setActInstructions('')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to save activity.')
    }
  }

  async function handleDeleteActivity(id: number) {
    setNotice(null)
    try {
      await deleteAdminActivity(id)
      showSuccess('Educational activity deleted.')
      await refreshAll()
    } catch (err) {
      showError(err, 'Unable to delete activity.')
    }
  }

  const filteredQuestions = qFilterQuizId
    ? questions.filter((q) => q.quizId === qFilterQuizId)
    : questions

  return (
    <section className="quiz-panel" aria-labelledby="admin-title">
      <div className="section-heading quiz-heading">
        <div>
          <span className="eyebrow">
            <Icon name="shield" className="h-4 w-4" /> Educator & Admin Console
          </span>
          <h2 id="admin-title">Admin Dashboard</h2>
        </div>
        <button type="button" className="text-button" onClick={onBackHome}>
          Back to home
        </button>
      </div>

      <div className="admin-shell">
        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          {(
            [
              ['overview', 'Overview & Students'],
              ['categories', `Categories (${categories.length})`],
              ['foods', `Foods (${foods.length})`],
              ['questions', `Questions (${questions.length})`],
              ['activities', `Activities & Users (${activities.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? 'pill active' : 'pill'}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {notice && (
          <div
            className={`state-banner ${notice.type === 'error' ? 'error' : 'success'}`}
            role={notice.type === 'error' ? 'alert' : 'status'}
          >
            {notice.text}
          </div>
        )}

        {loading && !overview ? (
          <div className="progress-card-box">
            <p className="state-banner">Loading admin console...</p>
          </div>
        ) : (
          <>
            {tab === 'overview' && overview && (
              <div className="admin-stack">
                <div className="kpi-grid admin-kpi-grid">
                  <div className="kpi-box">
                    <small>Registered Explorers</small>
                    <strong>{overview.totalStudents}</strong>
                  </div>
                  <div className="kpi-box">
                    <small>Food Items</small>
                    <strong>{overview.totalFoods}</strong>
                  </div>
                  <div className="kpi-box">
                    <small>Quiz Questions</small>
                    <strong>{overview.totalQuestions}</strong>
                  </div>
                  <div className="kpi-box">
                    <small>Quiz Attempts</small>
                    <strong>{overview.totalAttempts}</strong>
                  </div>
                  <div className="kpi-box">
                    <small>Activity Completions</small>
                    <strong>{overview.totalActivityCompletions}</strong>
                  </div>
                  <div className="kpi-box">
                    <small>Avg Quiz Score</small>
                    <strong>{overview.averageQuizScore}%</strong>
                  </div>
                </div>

                <div className="progress-card-box">
                  <h3>Student Performance</h3>
                  {students.length === 0 ? (
                    <p className="empty-copy">No child accounts registered yet.</p>
                  ) : (
                    <div className="table-scroll">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Explorer</th>
                            <th>Quizzes Done</th>
                            <th>Avg Score</th>
                            <th>Best Score</th>
                            <th>Activities</th>
                            <th>Overall Progress</th>
                          </tr>
                        </thead>
                        <tbody>
                          {students.map((s) => (
                            <tr key={s.userId}>
                              <td>
                                <strong>{s.name}</strong>
                                <br />
                                <small>{s.email}</small>
                              </td>
                              <td>{s.completedQuizzes}</td>
                              <td>{s.averageScore}%</td>
                              <td>{s.bestScore}%</td>
                              <td>{s.completedActivities}</td>
                              <td>{s.learningProgress}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="progress-card-box">
                  <h3>Recent Quiz Attempts</h3>
                  {attempts.length === 0 ? (
                    <p className="empty-copy">No quiz attempts recorded yet.</p>
                  ) : (
                    <div className="table-scroll">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Quiz</th>
                            <th>Score</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attempts.slice(0, 15).map((a) => (
                            <tr key={a.attemptId}>
                              <td>{a.userName}</td>
                              <td>{a.quizTitle}</td>
                              <td>
                                {a.score}/{a.totalQuestions} ({a.percentage}%)
                              </td>
                              <td>{new Date(a.completedAt).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'categories' && (
              <div className="admin-split">
                <form className="progress-card-box admin-form" onSubmit={handleSaveCategory}>
                  <h3>{editingCategoryId ? 'Edit Category' : 'Add Food Category'}</h3>
                  <label htmlFor="adm-cat-name">Category name</label>
                  <input id="adm-cat-name" className="admin-input" required value={catName} onChange={(e) => setCatName(e.target.value)} />
                  <label htmlFor="adm-cat-desc">Description</label>
                  <textarea id="adm-cat-desc" className="admin-input" required rows={2} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
                  <label htmlFor="adm-cat-role">Role in the body</label>
                  <input id="adm-cat-role" className="admin-input" required value={catRole} onChange={(e) => setCatRole(e.target.value)} />
                  <label htmlFor="adm-cat-icon">Icon</label>
                  <select id="adm-cat-icon" className="admin-input" value={catIcon} onChange={(e) => setCatIcon(e.target.value)}>
                    <option value="apple">Apple</option>
                    <option value="leaf">Leaf</option>
                    <option value="grain">Grain</option>
                    <option value="protein">Protein</option>
                    <option value="milk">Milk</option>
                    <option value="spark">Spark</option>
                  </select>
                  <div className="admin-form-actions">
                    <button type="submit" className="primary-button compact-btn">
                      {editingCategoryId ? 'Update Category' : 'Add Category'}
                    </button>
                    {editingCategoryId && (
                      <button
                        type="button"
                        className="secondary-button compact-btn"
                        onClick={() => {
                          setEditingCategoryId(null)
                          setCatName('')
                          setCatDesc('')
                          setCatRole('')
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="progress-card-box">
                  <h3>Existing Categories</h3>
                  <div className="admin-list">
                    {categories.map((cat) => (
                      <div key={cat.id} className="admin-row-card">
                        <div>
                          <strong>{cat.name}</strong> ({cat.foodCount} foods)
                          <p>{cat.roleInBody}</p>
                        </div>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Edit ${cat.name}`}
                            onClick={() => {
                              setEditingCategoryId(cat.id)
                              setCatName(cat.name)
                              setCatDesc(cat.description)
                              setCatRole(cat.roleInBody)
                              setCatIcon(cat.iconKey)
                            }}
                          >
                            <Icon name="edit" className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            aria-label={`Delete ${cat.name}`}
                            onClick={() => handleDeleteCategory(cat.id)}
                          >
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'foods' && (
              <div className="admin-split">
                <form className="progress-card-box admin-form" onSubmit={handleSaveFood}>
                  <h3>{editingFoodId ? 'Edit Food Item' : 'Add Food Item'}</h3>
                  <label htmlFor="adm-food-cat">Category</label>
                  <select id="adm-food-cat" className="admin-input" value={foodCategoryId} onChange={(e) => setFoodCategoryId(Number(e.target.value))}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <label htmlFor="adm-food-name">Food name</label>
                  <input id="adm-food-name" className="admin-input" required value={foodName} onChange={(e) => setFoodName(e.target.value)} />
                  <label htmlFor="adm-food-desc">Description</label>
                  <textarea id="adm-food-desc" className="admin-input" required rows={2} value={foodDesc} onChange={(e) => setFoodDesc(e.target.value)} />
                  <label className="checkbox-row">
                    <input type="checkbox" checked={foodHealthy} onChange={(e) => setFoodHealthy(e.target.checked)} />
                    Healthy everyday choice
                  </label>
                  <label htmlFor="adm-food-serv">Serving size</label>
                  <input id="adm-food-serv" className="admin-input" value={foodServing} onChange={(e) => setFoodServing(e.target.value)} placeholder="e.g. 1 medium fruit (150g)" />
                  <label htmlFor="adm-food-cal">Calories (kcal)</label>
                  <input id="adm-food-cal" type="number" step="0.1" min="0" className="admin-input" value={foodCalories} onChange={(e) => setFoodCalories(e.target.value)} />
                  <label htmlFor="adm-food-vit">Key vitamins</label>
                  <input id="adm-food-vit" className="admin-input" value={foodVitamins} onChange={(e) => setFoodVitamins(e.target.value)} />
                  <label htmlFor="adm-food-note">Nutritional summary note</label>
                  <textarea id="adm-food-note" className="admin-input" rows={2} value={foodSummary} onChange={(e) => setFoodSummary(e.target.value)} />
                  <label htmlFor="adm-food-img">Image URL (optional)</label>
                  <input
                    id="adm-food-img"
                    className="admin-input"
                    value={foodImageUrl}
                    onChange={(e) => setFoodImageUrl(e.target.value)}
                    placeholder="/images/foods/apple.jpg"
                  />
                  <div className="admin-form-actions">
                    <button type="submit" className="primary-button compact-btn">
                      {editingFoodId ? 'Update Food' : 'Add Food'}
                    </button>
                    {editingFoodId && (
                      <button
                        type="button"
                        className="secondary-button compact-btn"
                        onClick={() => {
                          setEditingFoodId(null)
                          setFoodName('')
                          setFoodDesc('')
                          setFoodServing('')
                          setFoodCalories('')
                          setFoodVitamins('')
                          setFoodSummary('')
                          setFoodImageUrl('')
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="progress-card-box">
                  <h3>Food Items ({foods.length})</h3>
                  <div className="admin-list">
                    {foods.map((food) => (
                      <div key={food.id} className="admin-row-card">
                        <div className="admin-food-info">
                          {food.imageUrl && (
                            <img src={food.imageUrl} alt={food.name} className="admin-food-thumb" loading="lazy" />
                          )}
                          <div>
                            <strong>{food.name}</strong> • <small>{food.categoryName}</small>{' '}
                            <span className={food.isHealthyChoice ? 'choice-badge healthy' : 'choice-badge treat'}>
                              {food.isHealthyChoice ? 'Healthy' : 'Treat'}
                            </span>
                            <p>{food.description}</p>
                          </div>
                        </div>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Edit ${food.name}`}
                            onClick={() => {
                              setEditingFoodId(food.id)
                              setFoodCategoryId(food.categoryId)
                              setFoodName(food.name)
                              setFoodDesc(food.description)
                              setFoodHealthy(food.isHealthyChoice)
                              setFoodServing(food.nutrition.servingSize || '')
                              setFoodCalories(food.nutrition.calories !== null ? String(food.nutrition.calories) : '')
                              setFoodVitamins(food.nutrition.keyVitamins || '')
                              setFoodSummary(food.nutrition.summary || '')
                              setFoodImageUrl(food.imageUrl || '')
                            }}
                          >
                            <Icon name="edit" className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            aria-label={`Delete ${food.name}`}
                            onClick={() => handleDeleteFood(food.id)}
                          >
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'questions' && (
              <div className="admin-split">
                <form className="progress-card-box admin-form" onSubmit={handleSaveQuestion}>
                  <h3>{editingQuestionId ? 'Edit Question' : 'Add Quiz Question'}</h3>
                  <label htmlFor="adm-q-quiz">Quiz</label>
                  <select id="adm-q-quiz" className="admin-input" value={qQuizId} onChange={(e) => setQQuizId(Number(e.target.value))}>
                    {quizzes.map((qz) => (
                      <option key={qz.id} value={qz.id}>
                        {qz.title} ({qz.difficultyLevel})
                      </option>
                    ))}
                  </select>
                  <label htmlFor="adm-q-cat">Topic / Food category</label>
                  <input id="adm-q-cat" className="admin-input" required value={qCategoryLabel} onChange={(e) => setQCategoryLabel(e.target.value)} />
                  <label htmlFor="adm-q-diff">Difficulty</label>
                  <select id="adm-q-diff" className="admin-input" value={qDifficulty} onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <label htmlFor="adm-q-text">Question text</label>
                  <textarea id="adm-q-text" className="admin-input" required rows={2} value={qText} onChange={(e) => setQText(e.target.value)} />
                  <label htmlFor="adm-q-a">Option A</label>
                  <input id="adm-q-a" className="admin-input" required value={qOptA} onChange={(e) => setQOptA(e.target.value)} />
                  <label htmlFor="adm-q-b">Option B</label>
                  <input id="adm-q-b" className="admin-input" required value={qOptB} onChange={(e) => setQOptB(e.target.value)} />
                  <label htmlFor="adm-q-c">Option C</label>
                  <input id="adm-q-c" className="admin-input" required value={qOptC} onChange={(e) => setQOptC(e.target.value)} />
                  <label htmlFor="adm-q-d">Option D (optional)</label>
                  <input id="adm-q-d" className="admin-input" value={qOptD} onChange={(e) => setQOptD(e.target.value)} />
                  <label htmlFor="adm-q-ans">Correct option</label>
                  <select id="adm-q-ans" className="admin-input" value={qCorrect} onChange={(e) => setQCorrect(e.target.value as OptionKey)}>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                  <label htmlFor="adm-q-exp">Explanation</label>
                  <textarea id="adm-q-exp" className="admin-input" required rows={2} value={qExplanation} onChange={(e) => setQExplanation(e.target.value)} />
                  <div className="admin-form-actions">
                    <button type="submit" className="primary-button compact-btn">
                      {editingQuestionId ? 'Update Question' : 'Add Question'}
                    </button>
                    {editingQuestionId && (
                      <button
                        type="button"
                        className="secondary-button compact-btn"
                        onClick={() => {
                          setEditingQuestionId(null)
                          setQText('')
                          setQOptA('')
                          setQOptB('')
                          setQOptC('')
                          setQOptD('')
                          setQExplanation('')
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="progress-card-box">
                  <div className="history-head">
                    <h3>Quiz Questions ({filteredQuestions.length})</h3>
                    <select
                      aria-label="Filter questions by quiz"
                      className="admin-input compact-select"
                      value={qFilterQuizId}
                      onChange={(e) => setQFilterQuizId(Number(e.target.value))}
                    >
                      <option value={0}>All quizzes</option>
                      {quizzes.map((qz) => (
                        <option key={qz.id} value={qz.id}>
                          {qz.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="admin-list">
                    {filteredQuestions.map((q) => (
                      <div key={q.id} className="admin-row-card">
                        <div>
                          <strong>{q.questionText}</strong>
                          <p>
                            {q.quizTitle} • Answer: <strong>{q.correctOption}</strong>
                          </p>
                        </div>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Edit question ${q.id}`}
                            onClick={() => {
                              setEditingQuestionId(q.id)
                              setQQuizId(q.quizId)
                              setQCategoryLabel(q.foodCategory)
                              setQDifficulty(q.difficultyLevel)
                              setQText(q.questionText)
                              setQOptA(q.optionA)
                              setQOptB(q.optionB)
                              setQOptC(q.optionC)
                              setQOptD(q.optionD || '')
                              setQCorrect(q.correctOption)
                              setQExplanation(q.explanation)
                            }}
                          >
                            <Icon name="edit" className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            aria-label={`Delete question ${q.id}`}
                            onClick={() => handleDeleteQuestion(q.id)}
                          >
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'activities' && (
              <div className="admin-stack">
                <div className="admin-split">
                  <form className="progress-card-box admin-form" onSubmit={handleSaveActivity}>
                    <h3>{editingActivityId ? 'Edit Activity' : 'Add Educational Activity'}</h3>
                    <label htmlFor="adm-act-title">Title</label>
                    <input id="adm-act-title" className="admin-input" required value={actTitle} onChange={(e) => setActTitle(e.target.value)} />
                    <label htmlFor="adm-act-desc">Description</label>
                    <textarea id="adm-act-desc" className="admin-input" required rows={2} value={actDesc} onChange={(e) => setActDesc(e.target.value)} />
                    <label htmlFor="adm-act-inst">Instructions (one step per line)</label>
                    <textarea id="adm-act-inst" className="admin-input" required rows={3} value={actInstructions} onChange={(e) => setActInstructions(e.target.value)} />
                    <label htmlFor="adm-act-cat">Category</label>
                    <input id="adm-act-cat" className="admin-input" required value={actCategory} onChange={(e) => setActCategory(e.target.value)} />
                    <label htmlFor="adm-act-dur">Duration (minutes)</label>
                    <input id="adm-act-dur" type="number" min="1" className="admin-input" value={actDuration} onChange={(e) => setActDuration(e.target.value)} />
                    <label htmlFor="adm-act-age">Age group</label>
                    <input id="adm-act-age" className="admin-input" value={actAgeGroup} onChange={(e) => setActAgeGroup(e.target.value)} />
                    <div className="admin-form-actions">
                      <button type="submit" className="primary-button compact-btn">
                        {editingActivityId ? 'Update Activity' : 'Add Activity'}
                      </button>
                      {editingActivityId && (
                        <button
                          type="button"
                          className="secondary-button compact-btn"
                          onClick={() => {
                            setEditingActivityId(null)
                            setActTitle('')
                            setActDesc('')
                            setActInstructions('')
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="progress-card-box">
                    <h3>Educational Activities ({activities.length})</h3>
                    <div className="admin-list">
                      {activities.map((act) => (
                        <div key={act.id} className="admin-row-card">
                          <div>
                            <strong>{act.title}</strong> ({act.completionCount ?? 0} completions)
                            <p>
                              {act.category} • {act.durationMinutes} min • {act.ageGroup}
                            </p>
                          </div>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label={`Edit ${act.title}`}
                              onClick={() => {
                                setEditingActivityId(act.id)
                                setActTitle(act.title)
                                setActDesc(act.description)
                                setActInstructions(act.instructions)
                                setActCategory(act.category)
                                setActDuration(String(act.durationMinutes))
                                setActAgeGroup(act.ageGroup)
                              }}
                            >
                              <Icon name="edit" className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              aria-label={`Delete ${act.title}`}
                              onClick={() => handleDeleteActivity(act.id)}
                            >
                              <Icon name="trash" className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="progress-card-box">
                  <h3>All Registered Users ({users.length})</h3>
                  <div className="table-scroll">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Progress</th>
                          <th>Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u.id}>
                            <td>{u.name}</td>
                            <td>{u.email}</td>
                            <td>
                              <span className="role-chip">{u.role}</span>
                            </td>
                            <td>{u.progress.learningProgress}%</td>
                            <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
