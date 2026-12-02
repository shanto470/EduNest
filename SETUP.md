# EduNest setup guide (beginner friendly)

You do not need to have used MongoDB Atlas, Render, Vercel or Brevo before. Follow the sections in order. Commands are shown for **Windows PowerShell** and **macOS/Linux**. Where they differ, both are given.

---
## 1. Prerequisites
Install these (all free):
1. **Node.js LTS** from https://nodejs.org (this installs `npm` too).
2. **Git** from https://git-scm.com.
3. A code editor such as **VS Code**.

Check them in a terminal (PowerShell on Windows, Terminal on macOS/Linux):
```
node -v     # should print v20 or newer (v22 is fine)
npm -v
git --version
```

## 2. Unzip and open the project
Unzip `EduNest.zip`. Open the `EduNest` folder in VS Code (File > Open Folder). Open the built-in terminal (Terminal > New Terminal). You will use **two terminals**: one for `server`, one for `client`.

## 3. Create the free MongoDB Atlas database
1. Go to https://www.mongodb.com/cloud/atlas and sign up (no credit card for the free tier).
2. Create a project, then **Create a cluster** and choose the **M0 Free** tier. Pick any nearby region and create it. It takes a minute or two.
3. **Database user:** in the left menu choose *Database Access* > *Add New Database User*. Choose *Password* authentication, pick a username and a password (avoid special characters like `@` or `/` to keep things simple), and give it *Read and write to any database*. Save the password somewhere.
4. **Network access:** *Network Access* > *Add IP Address* > **Allow access from anywhere** (`0.0.0.0/0`). This is fine for a student project. Never put real private data in it.
5. **Connection string:** *Database* > *Connect* on your cluster > *Drivers*. Copy the string that looks like
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`.
   Replace `<user>` and `<password>` with yours, and add the database name `edunest` before the `?`:
   `mongodb+srv://myuser:mypass@cluster0.xxxxx.mongodb.net/edunest?retryWrites=true&w=majority`
   This is your `MONGO_URI`.

(Menu names on the Atlas website change from time to time. If something is called slightly differently, look for the same idea.)

## 4. Brevo for password-reset emails (optional locally)
Without Brevo, the app **prints the reset link in the server terminal** instead of emailing it, so you can skip this section while developing.
1. Sign up at https://www.brevo.com (the free plan has a daily sending limit, around 300 emails per day at the time of writing; check their pricing page).
2. Add and verify a sender: in Brevo find *Senders* (under Senders, Domains & Dedicated IPs) > *Add a sender*, enter the email you want to send from, and click the link Brevo emails you. Brevo rejects emails from an unverified sender.
3. Create an API key: find *SMTP & API* > *API Keys* > *Generate a new API key*. Copy it right away.
4. In `server/.env` set `BREVO_API_KEY` to the key and `EMAIL_FROM` to the verified sender email.

Notes: the app uses Brevo's HTTPS API (not SMTP) because Render's free tier blocks SMTP ports. Free sender addresses like Gmail can land in spam folders; if reset emails do not arrive, check spam first. I could not test real email delivery while building this project, so test it yourself.

## 5. Fill in the environment files
Copy the example files, then edit the copies.

**macOS/Linux**
```
cp server/.env.example server/.env
cp client/.env.example client/.env
```
**Windows PowerShell**
```
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

`server/.env`
| Variable | Meaning |
|---|---|
| `MONGO_URI` | Your Atlas connection string from step 3 |
| `JWT_SECRET` | Any long random text. It signs login tokens. Keep it secret |
| `JWT_EXPIRES_IN` | How long a login lasts (default `7d`) |
| `PORT` | Backend port (default `5000`) |
| `CLIENT_URL` | Frontend address allowed by CORS, no trailing slash (`http://localhost:5173` locally) |
| `CURRENCY_LABEL` | Currency text for payments (e.g. `BDT`) |
| `BREVO_API_KEY` | Brevo API key. Leave empty locally to print reset links in the terminal |
| `EMAIL_FROM` | Your verified Brevo sender email |
| `EMAIL_FROM_NAME` | Name shown as the sender |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed script. Change them before deploying |

`client/.env`
| Variable | Meaning |
|---|---|
| `VITE_API_URL` | Backend address ending in `/api` (`http://localhost:5000/api` locally) |
| `VITE_CURRENCY_LABEL` | Currency text next to prices (same as `CURRENCY_LABEL`) |

Never commit `.env` files to GitHub (the included `.gitignore` already blocks them).

## 6. Install dependencies
**Terminal 1 (backend)**
```
cd server
npm install
```
**Terminal 2 (frontend)**
```
cd client
npm install
```
The commands are the same on Windows, macOS and Linux.

## 7. Seed the database
In the `server` folder:
```
npm run seed
```
This creates the admin, a demo instructor, two students and a few sample courses. To wipe everything and start clean, run `npm run seed -- --reset` (careful: this deletes all data).

**Upgrading an existing database?** Run `npm run migrate:quiz-bank` (in `server`). It backfills the quiz question-bank fields on old quizzes and attempts, keeps old quizzes serving their whole bank, and is safe to run repeatedly — running it twice changes nothing.

## 8. Run the app
```
# Terminal 1, in server/
npm run dev        # API at http://localhost:5000 (check http://localhost:5000/api/health)

# Terminal 2, in client/
npm run dev        # App at http://localhost:5173
```
Open http://localhost:5173 in your browser.

## 9. Demo accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@edunest.test | Admin@12345 (or what you set in `.env`) |
| Instructor | instructor@edunest.test | Instructor@123 |
| Student | student@edunest.test | Student@1234 (already enrolled in the free HTML course) |
| Student | student2@edunest.test | Student@1234 |

## 10. Try it in 5 minutes
1. **Register:** click *Sign up*, create an *Instructor* account (e.g. your own email).
2. **Log out and log in** again with it.
3. **Create a course with a price:** *Instructor* > *New course*. Fill in title (3+ characters), a description (10+ characters), category, price `300`, optional thumbnail URL. Click *Create course*.
4. **Add lessons with a preview:** on the edit page add lesson 1 with only text notes and tick *Free preview*. Add lesson 2 with a YouTube link (e.g. `https://youtu.be/dQw4w9WgXcQ`) and notes. Click *Publish*. It shows "Awaiting admin approval".
5. **Admin approval:** log in as `admin@edunest.test`, open *Admin* > *Courses*, click *Approve* on your course.
6. **Enroll in a free course:** log in as `student@edunest.test`, open *Courses*, choose a free course (e.g. *HTML & CSS for Beginners*) and click *Enroll for free*. Student 2 (or a new student) can try it too.
7. **Buy a paid course (failure, then success):** open your 300 course (or *JavaScript Essentials*) as a student, click *Buy*. On the Checkout page click **Cancel payment**: you see "Payment not completed" and get no access. Click *Try again*, then **Pay**: you are enrolled and the **Start learning** button opens the course. Check *Payments* in the top menu.
8. **Watch a lesson and mark complete:** *My Learning* > *Start learning*. Click *Mark as complete*. The progress bar moves. (When a YouTube video ends, the lesson also completes by itself.)
9. **Take a quiz:** in *JavaScript Essentials* open the quiz under the lessons, answer and submit; you see your score right away.
10. **Receive a notification:** as the instructor add a new lesson to a course the student is enrolled in. As the student, refresh and click the bell icon: the unread count and message appear.
11. **Password reset:** *Log in* > *Forgot password?*, enter an account email. With no Brevo key, copy the link printed in the **server terminal** into your browser, choose a new password, then log in with it. The link works only once.

## 11. Run the automated tests
```
cd server
npm test
```
The tests use an in-memory MongoDB (`mongodb-memory-server`), so no real database is touched. **The first run downloads a MongoDB binary** (roughly a few hundred MB), so it needs internet and can take a few minutes. They check the YouTube parsing, registration and login, password reset, preview/locked lesson rules, the simulated payment flow (failed, retried, succeeded, double-confirm blocked, someone else's payment blocked), progress, quiz grading (answers never leak), notifications and role permissions.

You can also test the API manually in Postman or Thunder Client using **docs/API.md**: log in, copy the `token`, and send it as `Authorization: Bearer <token>`.

## 12. Deploy for free

### 12.1 Push to GitHub
1. Create an empty repository on https://github.com (no README).
2. In the `EduNest` folder:
```
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```
Check on GitHub that no `.env` file was uploaded.

### 12.2 Backend on Render (free web service)
1. Sign up at https://render.com with GitHub. Choose *New* > *Web Service* and pick your repo. Choose the free instance type.
2. **Root Directory:** `server`. **Build Command:** `npm install`. **Start Command:** `npm start`.
3. Add **Environment Variables**: `MONGO_URI`, `JWT_SECRET` (a new long random value), `CLIENT_URL` (fill this in after step 12.3; for now `http://localhost:5173`), `CURRENCY_LABEL`, `NODE_ENV=production`, and the Brevo values if you use email (`BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME`).
4. Deploy. When it is live you get a URL like `https://edunest-api.onrender.com`. Test `https://edunest-api.onrender.com/api/health`.
5. **Sleeping server:** free Render services go to sleep after a period without traffic (about 15 minutes at the time of writing). The first request afterwards can take up to a minute. The app shows a "Waking up the server" banner during that time. Before a demo, open the `/api/health` URL once to wake it.

### 12.3 Frontend on Vercel (Hobby plan)
1. Sign up at https://vercel.com with GitHub. *Add New* > *Project* and import the repo.
2. **Root Directory:** `client`. Framework preset: **Vite** (build `npm run build`, output `dist`).
3. **Environment Variables:** `VITE_API_URL` = `https://<your-render-url>/api` and `VITE_CURRENCY_LABEL`.
4. Deploy. You get a URL like `https://edunest.vercel.app`. The included `client/vercel.json` makes page refreshes work with React Router.
5. Variables starting with `VITE_` are baked in at build time: if you change them later, **redeploy** the frontend.

### 12.4 Connect the two (CORS)
In Render, set `CLIENT_URL` to your exact Vercel URL (`https://edunest.vercel.app`, no trailing slash) and let Render redeploy. Vercel preview URLs are different addresses, so test on the main one.

### 12.5 Seed the production database
Run the seed script from your own computer against Atlas (your local `server/.env` already points at Atlas, so this is the same command as before):
```
cd server
npm run seed
```
**Before showing it publicly**, set your own `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` first, and consider changing or deleting the demo accounts, because their passwords are in this guide.

## 13. Troubleshooting
| Problem | What to try |
|---|---|
| `MongooseServerSelectionError` or "could not connect" | Atlas *Network Access* must allow your IP (`0.0.0.0/0`). Check the username and password in `MONGO_URI` (special characters must be URL-encoded) and that the database name is included. Wait a minute after changing Atlas settings. |
| Browser shows a **CORS error** | `CLIENT_URL` must exactly match the address in the browser bar (protocol and port, no trailing slash). Restart the server after changing `.env`. On Render, redeploy after changing it. |
| Environment variables seem ignored | The file must be named exactly `.env` (not `.env.txt`) and sit inside `server/` or `client/`. Restart the dev server after edits. For Vite, only `VITE_` variables are visible and a restart (or redeploy) is needed. |
| First request after a while is very slow | That is the free Render server waking up. Open `/api/health` first, or just wait up to a minute. |
| No reset email arrives | Check spam. Confirm the sender in `EMAIL_FROM` is verified in Brevo, the API key is correct, and the daily limit was not reached. Check the Render/server logs for a Brevo error. Locally, leave `BREVO_API_KEY` empty and use the link printed in the terminal. |
| `Port 5000 is already in use` / `EADDRINUSE` | Another program uses that port. Stop it, or change `PORT` in `server/.env` (and `VITE_API_URL` in `client/.env`). |
| `JWT_SECRET is missing` on start | `server/.env` is missing or empty. Copy it from `.env.example`. |
| Login works but pages say "Please log in" after refresh | Check that the browser can reach `VITE_API_URL` and that the server and client use the same `JWT_SECRET` setup (only the server needs it). |
| `npm test` fails while downloading MongoDB | It needs internet on the first run (and a firewall or school network may block it). Try another network, or run the tests later. |
| Videos show "unavailable" | The YouTube video is private, deleted, or has embedding disabled. Use *Unlisted* (not *Private*). |
| A course is not in the catalog | It must be both **published** (instructor) and **approved** (admin). |
