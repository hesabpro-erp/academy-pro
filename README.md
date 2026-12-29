# Academy Pro — أكاديمي برو

Learning platform for a company or training centre: courses, lessons, students, enrolments,
reviews and team accounts, in Arabic and English. Server-rendered Node (no build step) on SQLite.

## Run

```bash
npm start          # http://localhost:3400, seeds the demo database on first boot
PORT=8080 npm start
```

Node 22+ (uses `node:sqlite`). `ACADEMY_DB` overrides the database path.

## Roles and demo accounts

| Role | Email | Password | Lands on |
| --- | --- | --- | --- |
| Academy director | admin@academypro.app | admin1234 | `/app` |
| Operations | staff@academypro.app | staff1234 | `/app` |
| Instructor | teacher@academypro.app | teacher1234 | `/m/teacher` |
| Student | student@academypro.app | student1234 | `/m/student` |

Accounts created from **Team & access** can sign in immediately with the password set there.

## What is inside

- **Landing** (`/`): hero, course grid, categories, how it works, instructors, contact CTA.
  No pricing or plan pages anywhere.
- **Dashboard** (`/app`): published courses, students, revenue this month, enrolments,
  average rating, 14-day enrolment chart, top courses, latest enrolments.
- **Courses CRUD** (`/app/courses`): create from a real form (title ar/en, category, instructor,
  price, hours, level, description), open the course page, delete from a confirmation page.
  **Lessons are the course's children**: add a lesson on the course page, delete one from its own
  confirmation page; lesson counts update.
- **Students**, **Enrolments & payments**, **Instructors**, **Reviews**: read views over real queries.
- **Team & access** (`/app/team`): admins and operations staff, add with email, password and role,
  delete with confirmation. You cannot delete the account you are signed in with, and the last
  admin cannot be deleted.
- **Phone apps**: `/m/teacher` and `/m/student`, 390-wide.
- **Bilingual**: one dictionary module (`src/i18n.js`) behind `t()`, resolved from `?lang=` then a
  cookie. Arabic is RTL, English is LTR, layout mirrors through CSS logical properties. Every
  seeded row carries an `_en` twin, including the login page.
- **Logo**: one mark (`public/logo.svg`, same geometry as `public/favicon.svg`) on the landing
  header, login page, dashboard sidebar and both phone apps.

## Layout

```
server.js              routes, session, CRUD handlers
src/db.js              schema (bilingual columns) and query helpers
src/seed.js            demo data, Arabic + English
src/queries.js         read models
src/i18n.js            language resolution, t(), pick(), full dictionary
src/ui.js              shell, components, icons, logo
src/views/*.js         landing, login, dashboard pages, phone apps
public/styles.css      one stylesheet, logical properties, 375/768/1280/1920
public/ui.js           mobile drawer only
scripts/shots.sh       docs screenshots with headless Chrome
docs/screenshots/      current screenshots
```

Demo data: names, figures and prices are fictional.
