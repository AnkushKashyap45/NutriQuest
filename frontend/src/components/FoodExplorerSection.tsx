import { useEffect, useState } from 'react'
import { getFoods } from '@/api/foodApi'
import type { FoodCategory, FoodItem } from '@/types/api'
import { Icon, resolveCategoryIcon } from './Icon'

interface FoodExplorerSectionProps {
  categories: FoodCategory[]
  loadingCategories: boolean
  categoriesError: string
}

export function FoodExplorerSection({
  categories,
  loadingCategories,
  categoriesError,
}: FoodExplorerSectionProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [healthyFilter, setHealthyFilter] = useState<'all' | 'healthy' | 'treats'>('all')
  const [foods, setFoods] = useState<FoodItem[]>([])
  const [loadingFoods, setLoadingFoods] = useState(true)
  const [foodsError, setFoodsError] = useState('')
  const [activeFood, setActiveFood] = useState<FoodItem | null>(null)
  const [brokenImageIds, setBrokenImageIds] = useState<Record<number, boolean>>({})

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setLoadingFoods(true)
      setFoodsError('')
      try {
        const result = await getFoods({
          q: searchTerm,
          categoryId: selectedCategoryId,
          healthy: healthyFilter === 'all' ? null : healthyFilter === 'healthy',
        })
        if (!cancelled) {
          setFoods(result)
        }
      } catch (err) {
        if (!cancelled) {
          setFoodsError(err instanceof Error ? err.message : 'Unable to load food items.')
        }
      } finally {
        if (!cancelled) {
          setLoadingFoods(false)
        }
      }
    }, 180)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [searchTerm, selectedCategoryId, healthyFilter])

  function handleSelectCategory(categoryId: number) {
    setSelectedCategoryId((prev) => (prev === categoryId ? null : categoryId))
    document.getElementById('food-explorer')?.scrollIntoView({ behavior: 'smooth' })
  }

  const activeCategory = categories.find((cat) => cat.id === selectedCategoryId) || null
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]))

  function markImageBroken(foodId: number) {
    setBrokenImageIds((prev) => (prev[foodId] ? prev : { ...prev, [foodId]: true }))
  }

  return (
    <section className="food-section" id="learn">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Build your balanced plate</span>
          <h2>Meet the food groups</h2>
        </div>
        <p>Every group has a special superpower. Click any food group below to explore real foods and nutrition facts.</p>
      </div>

      {categoriesError ? (
        <div className="state-banner error" role="alert">
          {categoriesError}
        </div>
      ) : loadingCategories ? (
        <div className="state-banner">Loading food groups...</div>
      ) : categories.length === 0 ? (
        <div className="state-banner">No food categories available right now.</div>
      ) : (
        <div className="food-grid">
          {categories.map((group, index) => {
            const isSelected = selectedCategoryId === group.id
            return (
              <article
                key={group.id}
                className={isSelected ? 'selected-group-card' : ''}
              >
                <span className={`group-icon ${group.colorTheme}`}>
                  <Icon name={resolveCategoryIcon(group.iconKey)} />
                </span>
                <span className="card-number">{String(index + 1).padStart(2, '0')}</span>
                <h3>{group.name}</h3>
                <p>{group.roleInBody || group.description}</p>
                <button
                  type="button"
                  className="card-action-link"
                  onClick={() => handleSelectCategory(group.id)}
                >
                  {isSelected ? 'Showing foods' : `Explore ${group.foodCount} foods`} <Icon name="arrow" />
                </button>
              </article>
            )
          })}
        </div>
      )}

      <div className="food-explorer-panel" id="food-explorer">
        <div className="explorer-header">
          <div>
            <span className="eyebrow">Healthy vs. Sometimes Foods</span>
            <h3>{activeCategory ? `${activeCategory.name} Explorer` : 'Food & Nutrition Explorer'}</h3>
            {activeCategory && <p className="explorer-sub">{activeCategory.description}</p>}
          </div>

          <div className="explorer-controls">
            <div className="search-shell">
              <Icon name="search" className="h-4 w-4" />
              <input
                type="search"
                aria-label="Search foods or vitamins"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search apples, calcium, carrots..."
              />
            </div>
            <div className="filter-pills" role="group" aria-label="Filter food choices">
              <button
                type="button"
                className={healthyFilter === 'all' ? 'pill active' : 'pill'}
                onClick={() => setHealthyFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                className={healthyFilter === 'healthy' ? 'pill active' : 'pill'}
                onClick={() => setHealthyFilter('healthy')}
              >
                Healthy Everyday
              </button>
              <button
                type="button"
                className={healthyFilter === 'treats' ? 'pill active' : 'pill'}
                onClick={() => setHealthyFilter('treats')}
              >
                Sometimes Treats
              </button>
              {selectedCategoryId !== null && (
                <button
                  type="button"
                  className="pill clear"
                  onClick={() => setSelectedCategoryId(null)}
                >
                  Clear group
                </button>
              )}
            </div>
          </div>
        </div>

        {foodsError ? (
          <div className="state-banner error" role="alert">
            {foodsError}
          </div>
        ) : loadingFoods ? (
          <div className="state-banner">Searching foods...</div>
        ) : foods.length === 0 ? (
          <div className="state-banner">
            No matching foods found. Try clearing your search or choosing another filter.
          </div>
        ) : (
          <div className="food-items-grid">
            {foods.map((food) => {
              const cat = categoryMap.get(food.categoryId)
              const hasImage = Boolean(food.imageUrl && !brokenImageIds[food.id])
              return (
                <div key={food.id} className="food-item-card">
                  <div className="food-item-media">
                    {hasImage ? (
                      <img
                        src={food.imageUrl!}
                        alt={food.name}
                        loading="lazy"
                        onError={() => markImageBroken(food.id)}
                      />
                    ) : (
                      <div className="food-item-media-fallback">
                        <Icon name={resolveCategoryIcon(cat?.iconKey ?? 'apple')} />
                        <span>{food.categoryName}</span>
                      </div>
                    )}
                  </div>
                  <div className="food-item-top">
                    <span className={food.isHealthyChoice ? 'choice-badge healthy' : 'choice-badge treat'}>
                      {food.isHealthyChoice ? 'Healthy Choice' : 'Sometimes Treat'}
                    </span>
                    <span className="food-cat-tag">{food.categoryName}</span>
                  </div>
                  <h4>{food.name}</h4>
                  <p>{food.description}</p>
                  <div className="food-item-meta">
                    {food.nutrition.calories !== null && <span>{food.nutrition.calories} kcal</span>}
                    {food.nutrition.servingSize && <span>{food.nutrition.servingSize}</span>}
                  </div>
                  <button
                    type="button"
                    className="card-action-link"
                    onClick={() => setActiveFood(food)}
                  >
                    See nutrition facts <Icon name="arrow" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {activeFood && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="food-modal-title"
          onClick={() => setActiveFood(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className={activeFood.isHealthyChoice ? 'choice-badge healthy' : 'choice-badge treat'}>
                  {activeFood.isHealthyChoice ? 'Healthy Everyday Choice' : 'Enjoy Only Occasionally'}
                </span>
                <h3 id="food-modal-title">{activeFood.name}</h3>
                <p className="modal-subtitle">{activeFood.categoryName}</p>
              </div>
              <button
                type="button"
                className="icon-close-btn"
                aria-label="Close food details"
                onClick={() => setActiveFood(null)}
              >
                <Icon name="close" />
              </button>
            </div>

            {activeFood.imageUrl && !brokenImageIds[activeFood.id] && (
              <div className="modal-food-banner">
                <img
                  src={activeFood.imageUrl}
                  alt={activeFood.name}
                  onError={() => markImageBroken(activeFood.id)}
                />
              </div>
            )}

            <p className="modal-desc">{activeFood.description}</p>

            {activeFood.categoryRoleInBody && (
              <div className="role-callout">
                <strong>Food Group Superpower:</strong> {activeFood.categoryRoleInBody}
              </div>
            )}

            <div className="nutrition-grid">
              <div>
                <small>Serving Size</small>
                <strong>{activeFood.nutrition.servingSize || 'Standard serving'}</strong>
              </div>
              <div>
                <small>Calories</small>
                <strong>{activeFood.nutrition.calories ?? '—'} kcal</strong>
              </div>
              <div>
                <small>Protein</small>
                <strong>{activeFood.nutrition.proteinG ?? '—'} g</strong>
              </div>
              <div>
                <small>Carbs</small>
                <strong>{activeFood.nutrition.carbsG ?? '—'} g</strong>
              </div>
              <div>
                <small>Fiber</small>
                <strong>{activeFood.nutrition.fiberG ?? '—'} g</strong>
              </div>
              <div>
                <small>Fat</small>
                <strong>{activeFood.nutrition.fatG ?? '—'} g</strong>
              </div>
            </div>

            {activeFood.nutrition.keyVitamins && (
              <p className="vitamins-line">
                <strong>Key Vitamins & Minerals:</strong> {activeFood.nutrition.keyVitamins}
              </p>
            )}

            {activeFood.nutrition.summary && (
              <p className="nutrition-note">{activeFood.nutrition.summary}</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
