import { DatabaseSync } from 'node:sqlite';
import { cairoLocalToUtc } from './format.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.ACADEMY_DB || path.join(DB_DIR, 'academy.db');

fs.mkdirSync(DB_DIR, { recursive: true });
export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Every human-readable column carries an English twin.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','staff','teacher','student')),
  job_title TEXT NOT NULL DEFAULT '',
  job_title_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  instructor_id INTEGER,
  student_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'book'
);

CREATE TABLE IF NOT EXISTS instructors (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  photo TEXT NOT NULL DEFAULT '',
  rating REAL NOT NULL DEFAULT 4.8,
  courses_count INTEGER NOT NULL DEFAULT 0,
  students_count INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  category_id INTEGER NOT NULL REFERENCES categories(id),
  instructor_id INTEGER NOT NULL REFERENCES instructors(id),
  price REAL NOT NULL DEFAULT 0,
  photo TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT 'beginner' CHECK (level IN ('beginner','intermediate','advanced')),
  hours REAL NOT NULL DEFAULT 0,
  lessons_count INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','archived')),
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  title TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  duration_min INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 1,
  video_url TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  city_en TEXT NOT NULL DEFAULT '',
  joined_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  course_id INTEGER NOT NULL REFERENCES courses(id),
  amount REAL NOT NULL DEFAULT 0,
  progress INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  rating INTEGER NOT NULL,
  body TEXT NOT NULL,
  body_en TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  value_en TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_enroll_course ON enrollments(course_id);
`;

export const SCHEMA_VERSION = 'academy-2026-12-29-v5';

export function one(sql, ...p) { return db.prepare(sql).get(...p); }
export function all(sql, ...p) { return db.prepare(sql).all(...p); }
export function run(sql, ...p) { return db.prepare(sql).run(...p); }
export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}
export function getSettingEn(key, fallback = '') {
  const row = one('SELECT value_en FROM settings WHERE key = ?', key);
  return row && row.value_en ? row.value_en : getSetting(key, fallback);
}
export function isSeeded() {
  const t = one("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='courses'");
  if (!t || t.n === 0) return false;
  const v = one("SELECT value FROM settings WHERE key = 'schema_version'");
  if (!v || v.value !== SCHEMA_VERSION) return false;
  return one('SELECT count(*) AS n FROM courses').n > 0;
}
export function resetData() {
  for (const t of ['reviews', 'enrollments', 'lessons', 'courses', 'instructors', 'students', 'categories', 'users', 'settings']) {
    try { db.exec(`DROP TABLE IF EXISTS ${t}`); } catch { /* ignore */ }
  }
  db.exec(SCHEMA);
}

// ---- timestamp shape migration -------------------------------------------
// Timestamps used to be stored as Cairo wall-clock strings ('YYYY-MM-DD HH:MM:SS').
// They are UTC instants now, so the stored value is a real moment and every
// reader formats it in the office timezone. Idempotent: it only rewrites values
// that still match the naive shape, so running it on every boot is safe.
// SAFETY: this migration is safe to run on every boot only because it matches
// one exact shape. If a writer ever produces a different naive format (a 'T'
// separator, a milliseconds suffix, a date without a time), those rows stop
// matching and are silently left behind. Change the matcher with the writer.
const NAIVE_STAMP = /^(\d{4}-\d{2}-\d{2})[ ](\d{2}:\d{2}:\d{2})$/;

export function migrateTimestamps({ log = true } = {}) {
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    .all();
  let moved = 0;
  let unparsed = 0;
  for (const { name } of tables) {
    const cols = db.prepare(`PRAGMA table_info(${name})`).all().filter((c) => /_at$/.test(c.name));
    for (const col of cols) {
      const rows = db.prepare(`SELECT rowid AS rid, ${col.name} AS v FROM ${name} WHERE ${col.name} IS NOT NULL`).all();
      for (const row of rows) {
        const value = String(row.v).trim();
        const m = NAIVE_STAMP.exec(value);
        if (!m) {
          // an ISO instant, a bare date, or something we do not recognise: leave it
          if (value && !/Z$|[+-]\d{2}:\d{2}$/.test(value) && /\d{2}:\d{2}/.test(value)) unparsed += 1;
          continue;
        }
        const iso = cairoLocalToUtc(`${m[1]} ${m[2]}`);
        if (!iso) { unparsed += 1; continue; }
        db.prepare(`UPDATE ${name} SET ${col.name} = ? WHERE rowid = ?`).run(iso, row.rid);
        moved += 1;
      }
    }
  }
  if (log) console.log(`[timestamps] rewrote ${moved} rows to UTC instants, left ${unparsed} unparsed`);
  return { moved, unparsed };
}

migrateTimestamps();
