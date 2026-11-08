# Attendance System: Web App

Faculty-only web version of the Attendance System, for faculty on iPhone until a native iOS build exists. Students keep using the mobile app; the backend refuses student accounts here.

It follows the mobile app's faculty screens, currently v1.2.3.

Same backend (Render) and database (Neon) as the mobile app.

## What it does

- Sign in (faculty only), reset password
- Subjects: create, edit, duplicate, share the join code and delete (the warning says how many lectures, records and students go with it)
- Academic year and Odd/Even semester on every subject (the year is required). The Subjects tab is laid out as year > semester folders with Theory/Practical chips, opens on the running semester (or the year list, in Settings), and the search box looks across every year
- Start attendance: full-screen code, countdown and a live "X of N present" count with one square per student; the screen stays on while the code is showing. The attendance time (10-15 s) and the confirmation before starting are set in Settings
- Lecture summary after each session, with tap-to-correct statuses. Lecture pages have search and Needs review / Absent filters, and ask before overriding an excused student
- Per subject: students with attendance % (Below 75% filter, Lowest first sort), enrollment requests (with Approve all), leave requests (Approve, Reject with a note, Approve all, Take back), past lectures; Edit, Make a copy and Delete sit in an options menu
- Leave requests inbox: every waiting request across all subjects, reachable from the card on the Subjects tab
- Approved leave shows as Excused and is left out of attendance percentages
- Reports: a semester switcher (year, then semester, or All time) scopes both Recent lectures (search by subject or date, filters) and Excel downloads with quick date ranges
- Settings: change password (current password, or a code emailed to the account), the college's semester months, attendance time, ask before starting, where Subjects opens. Kept in this browser
- Profile: Settings, sign out, contact support, privacy policy, delete account (needs the password)
- Faculty sign-up with an email code (any email address); code screens have a resend timer and Use a different email

Not on the web: student sign-up and moving an account to a new phone (app only).

## Run locally

```bash
npm install
cp .env.example .env   # optional: point at another backend
npm run dev
```

| Variable | Purpose |
|---|---|
| `VITE_SERVER_URL` | Backend URL, no trailing slash. Defaults to the Render backend |

## Deploy on Vercel

1. Push this folder to its own GitHub repository.
2. On vercel.com, **Add New → Project** and import the repository. Vercel detects Vite (build `npm run build`, output `dist`).
3. Add the environment variable `VITE_SERVER_URL` if the backend is not the default.
4. Deploy. `vercel.json` sends every route to `index.html`, so reloading any page works.
5. On the backend (Render), set `FRONTEND_URL` to the Vercel URL, e.g. `https://attendance-web.vercel.app`, so the browser is allowed to call the API.

## Install on iPhone

Open the link in **Safari**, tap **Share**, then **Add to Home Screen**. It then opens full screen with its own icon.
