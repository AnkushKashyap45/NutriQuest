# NutriQuest — Kids Nutrition Learning App

A full-stack educational web application designed to teach children about balanced diets, food groups, healthy vs. occasional food choices, hands-on nutrition activities, and interactive quizzes.

---

## Technology Stack

- **Frontend:** React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4, custom NutriQuest theme (`Fredoka` & `DM Sans`)
- **Backend:** Node.js, Express.js, `mysql2` (connection pool), `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`, `express-rate-limit`
- **Database:** MySQL 8.0+ / MariaDB 10.4+ (`nutriquest_db`, InnoDB relational schema with foreign keys & indexes)

---

## Project Folder Structure

```text
NutritionalAware/
├── backend/
│   ├── config/
│   │   ├── db.js                  # MySQL2 connection pool & health check
│   │   └── env.js                 # Environment loader & config validation
│   ├── controllers/               # Request validation & response handlers
│   │   ├── activityController.js
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── foodController.js
│   │   ├── progressController.js
│   │   ├── quizController.js
│   │   └── userController.js
│   ├── database/
│   │   ├── initDb.js              # Automated idempotent schema + seed runner
│   │   ├── schema.sql             # 11 relational tables, foreign keys, indexes
│   │   └── seed.sql               # Sample categories, foods, quizzes, activities
│   ├── middleware/
│   │   ├── adminMiddleware.js     # Role === 'admin' check
│   │   ├── authMiddleware.js      # JWT verification + revoked_tokens check
│   │   ├── errorMiddleware.js     # 404 & centralized error translator
│   │   └── rateLimitMiddleware.js # API & auth rate limiting
│   ├── models/                    # Parameterized MySQL data access layer
│   ├── routes/                    # Express REST route definitions
│   ├── tests/                     # Node test runner integration suites
│   ├── utils/                     # AppError, asyncHandler, token, validators
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/                   # Centralized fetch client & service modules
│   │   ├── components/            # LoginView, FoodExplorerSection, CampsSection, QuizPanel, ProgressPanel, ProfilePanel, AdminDashboard
│   │   ├── types/api.ts           # Shared TypeScript API contracts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts             # Vite config with /api proxy -> :5000
└── README.md
```

---

## VS Code Local Setup Instructions

### 1. Required Software
1. **Node.js (v20+ / v22+ / v24+)** & **npm** — download from [nodejs.org](https://nodejs.org/).
2. **MySQL Server 8+** or **XAMPP (MariaDB)** — e.g. [apachefriends.org](https://www.apachefriends.org/) or MySQL Community Server.
3. **Visual Studio Code** — [code.visualstudio.com](https://code.visualstudio.com/).
4. *(Optional)* **Postman** for manual API testing.

### 2. Open the Project in VS Code
1. Launch VS Code (`File` → `Open Folder...`).
2. Select `NutritionalAware`.

### 3. Install Dependencies
Open the integrated terminal in VS Code (`Ctrl + \``):
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 4. Configure Environment Variables
1. In `backend/`, copy `.env.example` to `.env`:
   ```bash
   cd backend
   copy .env.example .env
   ```
2. Edit `backend/.env` with your local MySQL settings and a strong random `JWT_SECRET`:
   ```env
   PORT=5000
   NODE_ENV=development
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=nutriquest_db
   JWT_SECRET=replace_with_a_long_random_secret_string
   JWT_EXPIRES_IN=7d
   CORS_ORIGIN=http://localhost:8443,http://localhost:5173
   ```
   *(Optional)* To seed an administrator account for demonstrating the Admin Dashboard, also set `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` temporarily in `backend/.env` before running `npm run db:init`.

### 5. Start MySQL & Initialize the Database
1. Start MySQL (via **XAMPP Control Panel** → click **Start** next to **MySQL**, or start the MySQL Windows service).
2. Run the automated database initializer from `backend/`:
   ```bash
   cd backend
   npm run db:init
   ```
   *(Alternatively, import `backend/database/schema.sql` followed by `backend/database/seed.sql` manually in MySQL Workbench / phpMyAdmin / `mysql` CLI.)*

### 6. Run Backend & Frontend in Two VS Code Terminals
- **Terminal 1 — Backend API (`http://localhost:5000`):**
  ```bash
  cd backend
  npm run dev
  ```
- **Terminal 2 — Frontend Vite Dev Server (`http://localhost:8443`):**
  ```bash
  cd frontend
  npm run dev
  ```
Open **`http://localhost:8443`** in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

---

## Running Automated Tests

Make sure MySQL is running, then run:
```bash
# Backend integration tests (Node test runner against nutriquest_db)
cd backend
npm test

# Frontend TypeScript check & production build
cd frontend
npx tsc --noEmit
npm run build
```

---

## REST API Summary

All endpoints are prefixed with `/api`. Protected endpoints require header `Authorization: Bearer <jwt_token>`.

### Health & Auth
- `GET /api/health` — API + database connectivity status
- `POST /api/auth/register` — Register new child account (`{ name, email, password, confirmPassword }`)
- `POST /api/auth/login` — Sign in (`{ email, password }`) → returns `{ user, token }`
- `POST /api/auth/logout` — *(Auth)* Revokes active JWT token
- `GET /api/auth/me` — *(Auth)* Returns current user
- `GET /api/users/profile` & `PUT /api/users/profile` — *(Auth)* View/update profile or password

### Food Education & Activities
- `GET /api/categories` — List all food groups with food counts
- `GET /api/categories/:id` & `GET /api/categories/:id/foods` — Category details & items
- `GET /api/foods?q=&categoryId=&category=&healthy=` — Search/filter foods & nutrition facts
- `GET /api/foods/:id` — Detailed food item nutrition breakdown
- `GET /api/activities` & `GET /api/activities/:id` — Fun + Food Camp activities

### Quizzes & Learning Progress
- `GET /api/quizzes?difficulty=` — List quiz levels (`easy`, `medium`, `hard`)
- `GET /api/quizzes/:id/questions` — Public quiz questions (answers omitted)
- `POST /api/quizzes/:id/submit` — *(Auth)* Server-side grading (`{ answers: [{ questionId, selectedOption }] }`)
- `GET /api/quizzes/history` & `GET /api/quizzes/results/:attemptId` — *(Auth)* Attempt history & review
- `GET /api/progress`, `GET /api/progress/summary`, `GET /api/progress/history` — *(Auth)* Overall progress, milestones, and timeline
- `POST /api/progress/activities/:activityId/complete` — *(Auth)* Record activity completion

### Admin Console (`role === 'admin'`)
- `GET /api/admin/overview`, `GET /api/admin/users`, `GET /api/admin/performance`, `GET /api/admin/attempts`
- `POST / PUT / DELETE` on `/api/admin/categories`, `/api/admin/foods`, `/api/admin/questions`, `/api/admin/activities` (+ `GET /api/admin/questions`, `GET /api/admin/activities`)

---

## Troubleshooting Common Errors

- **`ECONNREFUSED 127.0.0.1:3306`:** MySQL / XAMPP MySQL is not running. Start MySQL first, verify `DB_HOST=127.0.0.1` and `DB_PORT=3306` in `backend/.env`.
- **`ER_BAD_DB_ERROR: Unknown database 'nutriquest_db'`:** Run `cd backend && npm run db:init` to create and seed the database.
- **`ER_ACCESS_DENIED_ERROR`:** Check `DB_USER` and `DB_PASSWORD` in `backend/.env` (XAMPP default is `root` with an empty password).
- **`EADDRINUSE` on port `5000` or `8443`:** Another process is using that port. Stop the old process or change `PORT` in `backend/.env` (and update `VITE_API_PROXY_TARGET` if changing backend port).
- **Frontend shows "Unable to connect to the NutriQuest server":** Confirm Terminal 1 (`cd backend && npm run dev`) is running on port `5000`.
- **Admin tab not visible:** Only users with `role = 'admin'` in `users` see the Admin tab; public registration always creates `'child'` accounts for security.
