# EduNest API

Base URL: `http://localhost:5000/api` (locally). Every response looks like `{ "success": true|false, "data": ..., "message": "..." }`.
Send the JWT as `Authorization: Bearer <token>`. "optional" in the Role column means the endpoint works for anonymous visitors but returns more to logged-in users.

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/health` | public | Wake the free server / check it is alive |
| POST | `/auth/register` | public | Register as student or instructor (FR1) |
| POST | `/auth/login` | public | Log in, returns JWT (FR2) |
| GET | `/auth/me` | any logged in | Current user |
| PUT | `/auth/profile` | any logged in | Update name, bio, profile picture URL (FR4) |
| POST | `/auth/forgot-password` | public | Email a reset link; same answer for unknown emails (FR3) |
| POST | `/auth/reset-password/:token` | public | Set a new password with a single-use token (FR3) |
| GET | `/courses?search=&category=&page=` | public | Catalog: published + approved only, paginated (FR10) |
| GET | `/courses/:id` | optional | Course details; non-public courses only for owner/admin (FR11) |
| GET | `/courses/mine` | instructor | My courses with student counts |
| POST | `/courses` | instructor | Create a course (FR5) |
| PUT | `/courses/:id` | owner | Edit details and price (FR5, FR8) |
| DELETE | `/courses/:id` | owner | Delete course and its lessons/quizzes/enrollments |
| PATCH | `/courses/:id/publish` | owner | Publish/unpublish; needs at least one lesson (FR8) |
| GET | `/courses/:id/students` | owner | Enrolled students and their progress (FR9) |
| GET | `/courses/:id/lessons` | optional | Lessons with access rules: locked lessons show title only (FR11, FR16) |
| POST | `/courses/:id/lessons` | owner | Add lesson; notifies enrolled students (FR6, FR21) |
| PATCH | `/courses/:id/lessons/reorder` | owner | Reorder lessons with `{ "order": [ids] }` (FR6) |
| PUT | `/lessons/:id` | owner | Edit lesson (FR6) |
| DELETE | `/lessons/:id` | owner | Delete lesson (FR6) |
| POST | `/lessons/:id/complete` | enrolled student | Mark lesson complete, returns new percentage (FR17) |
| POST | `/courses/:id/quizzes` | owner | Create a quiz: question bank + "questions shown per attempt" (bank must be bigger than shown) (FR7) |
| GET | `/courses/:id/quizzes` | enrolled, owner, admin | Quiz metadata + best score; never the bank or the correct answers |
| POST | `/quizzes/:id/start` | enrolled student | Start or resume an attempt; the server rolls a random subset of the bank (refresh keeps the same roll) |
| POST | `/quizzes/:id/attempt` | enrolled student | Submit `[{ questionId, optionIndex }]` for the served questions; server grades only those, once (FR18) |
| POST | `/courses/:id/enroll` | student | One-click enroll, free courses only (FR12) |
| GET | `/enrollments/mine` | student | My Courses with progress (FR15) |
| POST | `/courses/:id/checkout` | student | Start a purchase, creates a pending payment (FR13) |
| POST | `/payments/:id/confirm` | payment owner | Body `{ "outcome": "success" or "failure" }`; on success the server creates the enrollment (FR14) |
| GET | `/payments/mine` | student | Payment history |
| GET | `/notifications` | any logged in | Latest notifications + unread count (FR21) |
| PATCH | `/notifications/:id/read` | any logged in | Mark one as read |
| GET | `/admin/users` | admin | List users (FR19) |
| PATCH | `/admin/users/:id/toggle` | admin | Activate/deactivate a user (FR19) |
| GET | `/admin/courses` | admin | All courses (FR19) |
| PATCH | `/admin/courses/:id/approve` | admin | Approve/unapprove (FR19) |
| DELETE | `/admin/courses/:id` | admin | Remove a course (FR19) |
| GET | `/admin/stats` | admin | Totals: users, courses, enrollments, simulated payments (FR20) |

"owner" means the instructor who created the course (admins are also allowed).
