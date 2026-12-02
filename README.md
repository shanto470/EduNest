# EduNest

A mini Coursera-style online learning platform (MERN) built for a university software engineering course. **Everything is free to run**: no credit card is needed anywhere.

- **Students** browse and search courses, watch free previews, enroll in free courses, buy paid courses through a *simulated* payment gateway, watch YouTube lessons, read notes, mark progress, take quizzes (each attempt serves a random selection from the instructor's question bank) and get notifications.
- **Instructors** create courses, set prices, add lessons (YouTube link, text notes, free-preview flag), build quizzes (a question bank plus how many questions each attempt shows), publish, and see enrolled students.
- **Admins** approve or remove courses, manage users and see platform statistics.

## Tech stack
React (Vite) + React Router + Tailwind CSS v4 + Axios | Node.js + Express + Mongoose + JWT + bcryptjs + express-validator + helmet + cors + express-rate-limit | MongoDB Atlas M0 | Jest + Supertest | Deploy on Vercel (frontend), Render (backend), Atlas (database).

## Deliberate deviations from the SRS (free-only rule)
- Course media uses **YouTube links and image URLs**, not Multer/Cloudinary uploads.
- Lessons are video (YouTube) or text notes. PDF lessons are out of scope.
- Payments are **simulated** (no real money, no card details).
- Out of scope: refunds, instructor payouts, preview duration rules, real-time chat.

## Folder structure
```
EduNest/
├── server/   Express API (config, models, middleware, controllers, routes, services, scripts, utils, tests, seed.js)
├── client/   Vite React app (components, pages, context, services, utils)
├── docs/     SCRUM_BACKLOG.md, API.md
├── README.md  SETUP.md  .gitignore
```

## Quick start (after reading SETUP.md once)
```bash
# 1. Backend
cd server
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env   (then fill it in)
npm install
npm run seed
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Demo accounts created by the seed script (change them before any public deployment):

| Role | Email | Password |
|---|---|---|
| Admin | admin@edunest.test | Admin@12345 |
| Instructor | instructor@edunest.test | Instructor@123 |
| Student | student@edunest.test | Student@1234 |
| Student | student2@edunest.test | Student@1234 |

See **SETUP.md** for the full beginner guide, a 5-minute walkthrough, free deployment steps and troubleshooting. See **docs/API.md** for every endpoint and **docs/SCRUM_BACKLOG.md** for the sprint plan.
