# EduNest Product Backlog (Scrum)

Paste each user story into a GitHub Project board as a card (or an Issue). Priorities (H/M/L) come from the SRS. Five two-week sprints cover 27 September to 5 December. End each sprint with a demo and a short retrospective.

> The code already implements every story below. Use the stories to plan, assign, review and demo, and to practise Scrum with your team.

## Sprint 1 (27 Sep to 10 Oct): Foundation and accounts
Goal: project set up; people can sign up, log in and reset a password.

| ID | User story | FR | Pri | Acceptance criteria |
|---|---|---|---|---|
| S1-1 | As a team, we set up the repo, GitHub Project board, branching rules and `.env` files so everyone can run the app | all | H | Everyone runs the server and client locally; board holds these stories |
| S1-2 | As a visitor, I can register as a Student or Instructor with name, email and password | FR1 | H | Duplicate email rejected; admin role cannot be chosen |
| S1-3 | As a user, I can log in and log out securely | FR2 | H | JWT issued; protected pages redirect to login |
| S1-4 | As a user, my password is stored hashed | FR3 | M | `passwordHash` never appears in any API response |
| S1-5 | As a user, I can reset a forgotten password through an emailed link | FR3 | M | Same message for unknown emails; link works once and expires in 30 min |
| S1-6 | As a user, I can view and edit my name, bio and profile picture URL | FR4 | M | Changes persist after refresh |
| S1-7 | As an admin, I exist through a seed script, not public signup | FR19 | M | `npm run seed` creates the admin |

## Sprint 2 (11 Oct to 24 Oct): Instructor course management
Goal: instructors can build and publish a course.

| ID | User story | FR | Pri | Acceptance criteria |
|---|---|---|---|---|
| S2-1 | As an instructor, I create a course with title, description, category, thumbnail URL | FR5 | H | Course starts as draft and unapproved |
| S2-2 | As an instructor, I set a price (0 = free) | FR8 | H | Negative prices rejected |
| S2-3 | As an instructor, I add lessons with a YouTube link and/or text notes | FR6 | H | Invalid YouTube links rejected; a lesson needs video or notes |
| S2-4 | As an instructor, I edit, delete and reorder lessons | FR6 | H | New order persists |
| S2-5 | As an instructor, I mark lessons as free previews | FR6, FR11 | H | Preview flag toggles in one click |
| S2-6 | As an instructor, I publish or unpublish my course | FR8 | H | Cannot publish with zero lessons |
| S2-7 | As an instructor, I only manage my own courses | FR5 | H | Other instructors get 403 |
| S2-8 | As an instructor, I see my courses and their status on a dashboard | FR8 | M | Draft, awaiting approval, live |

## Sprint 3 (25 Oct to 7 Nov): Discovery, enrollment and payment
Goal: students can find, preview, enroll in and buy courses.

| ID | User story | FR | Pri | Acceptance criteria |
|---|---|---|---|---|
| S3-1 | As a student, I browse and search courses by title, category or instructor | FR10 | H | Results paginated; empty state shown |
| S3-2 | As a student, I view course details and watch free preview lessons | FR11 | H | Locked lessons show title only; no content in the API response |
| S3-3 | As a student, I enroll in a free course with one click | FR12 | H | Second click says "already enrolled" |
| S3-4 | As a student, I buy a paid course through the simulated gateway | FR13 | H | Order summary shown; Pay and Cancel payment buttons both work |
| S3-5 | As the system, I record payments and grant access only after server-side success | FR14 | H | Failed payment gives no access; retry possible |
| S3-6 | As a student, I see My Courses | FR15 | M | Shows progress bars |
| S3-7 | As a student, I see My Payments history | FR13 | M | Course, amount, status, date, transaction ID |
| S3-8 | As an instructor, I see who is enrolled in each course | FR9 | M | Table with progress |

## Sprint 4 (8 Nov to 21 Nov): Learning experience
Goal: students can learn, track progress and take quizzes.

| ID | User story | FR | Pri | Acceptance criteria |
|---|---|---|---|---|
| S4-1 | As a student, I watch lessons in an embedded YouTube player | FR16 | H | Friendly message if a video is unavailable |
| S4-2 | As a student, I read lesson text notes | FR16 | H | Notes shown beside the video |
| S4-3 | As a student, I mark lessons complete (and auto-complete when a video ends) | FR17 | H | Progress bar and percentage update |
| S4-4 | As an instructor, I create multiple-choice quizzes for a course or a lesson | FR7 | M | Correct answer chosen per question |
| S4-5 | As a student, I take a quiz and see my score immediately | FR18 | M | Server grades; correct answers never sent to the browser |
| S4-6 | As a student, I get a notification when a new lesson is added to my course | FR21 | L | Bell icon shows unread count |

## Sprint 5 (22 Nov to 5 Dec): Admin, quality and release
Goal: admin tools, testing, deployment and the final demo.

| ID | User story | FR | Pri | Acceptance criteria |
|---|---|---|---|---|
| S5-1 | As an admin, I approve or remove courses | FR19 | M | Only approved courses appear in the catalog |
| S5-2 | As an admin, I activate or deactivate users | FR19 | M | Deactivated users cannot log in |
| S5-3 | As an admin, I see basic statistics | FR20 | L | Users, courses, enrollments, simulated payments |
| S5-4 | As a team, we test key flows manually (Postman) and run the Jest suite | all | H | All tests pass; manual test sheet filled |
| S5-5 | As a team, we deploy for free (Atlas, Render, Vercel) | all | H | Public URL works end to end |
| S5-6 | As a team, we fix bugs, polish the UI and rehearse the demo | all | M | Mobile layout checked on a phone |
| S5-7 | As a team, we write the sprint report and retrospective | n/a | M | Board screenshots saved |

## Out of scope (SRS open items and free-only deviations)
Refunds, instructor payouts, preview duration rules, real-time chat, PDF lessons, file uploads.
