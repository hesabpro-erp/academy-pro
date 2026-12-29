import { all, one, run } from './db.js';
import {  isoDay, nowInstant } from './format.js';

// Arabic is often written with diacritics and read without them. A reader who
// types what they see must find a row stored the other way round, so both the
// column and the term are compared with the marks stripped.
const MARKS = ['\u064B', '\u064C', '\u064D', '\u064E', '\u064F', '\u0650', '\u0651', '\u0652', '\u0653', '\u0654', '\u0655', '\u0670', '\u0640'];
export const normText = (value) => String(value == null ? '' : value).replace(/[\u064B-\u0655\u0670\u0640]/g, '').toLowerCase();
export const normSql = (col) => MARKS.reduce((acc, ch) => `REPLACE(${acc}, '${ch}', '')`, col);

export function kpis() {
  const courses = one("SELECT count(*) AS n FROM courses WHERE status = 'published'").n;
  const students = one('SELECT count(*) AS n FROM students').n;
  const revenue = one("SELECT coalesce(sum(amount),0) AS v FROM enrollments WHERE created_at >= date('now','start of month')").v;
  const enrollments = one("SELECT count(*) AS n FROM enrollments WHERE created_at >= date('now','start of month')").n;
  const rating = one('SELECT round(avg(rating),1) AS r FROM courses').r;
  return { courses, students, revenue, enrollments, rating };
}

export function dailySeries(days = 14) {
  const rows = all(
    `SELECT date(created_at) AS day, count(*) AS n, coalesce(sum(amount),0) AS value FROM enrollments
     WHERE date(created_at) >= date('now','localtime', ?) GROUP BY day`,
    `-${days - 1} days`
  );
  const map = new Map(rows.map((r) => [r.day, r]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = isoDay(-i);
    const hit = map.get(day);
    out.push({ day, orders: hit ? hit.n : 0, value: hit ? hit.value : 0 });
  }
  return out;
}

const COURSE_COLS = `c.*, cat.name AS category, cat.name_en AS category_en,
  i.name AS instructor, i.name_en AS instructor_en,
  (SELECT count(*) FROM lessons l WHERE l.course_id = c.id) AS lessons,
  (SELECT count(*) FROM enrollments e WHERE e.course_id = c.id) AS students`;

// The filter a list and its count must agree on: one where clause builds both,
// so a header can never count one set of rows and print another.
// null means the filter can never match, so the list is empty and the count 0.
function courseFilter({ q = '', category = 0, onlyPublished = false } = {}) {
  const where = ['1 = 1'];
  if (onlyPublished) where.push("c.status = 'published'");
  const params = [];
  // Whatever a row prints, the search must find it: the course, the instructor
  // and the category in either language, and the status word on the badge.
  if (q) {
    const term = `%${normText(q)}%`;
    const cols = [normSql('c.title'), normSql('c.title_en'), normSql('i.name'), normSql('i.name_en'), normSql('cat.name'), normSql('cat.name_en')];
    const clauses = cols.map((col) => `${col} LIKE ?`);
    for (let k = 0; k < cols.length; k++) params.push(term);
    const statusWords = { published: ['منشور', 'Published'], draft: ['مسودة', 'Draft'] };
    const statuses = Object.entries(statusWords).filter(([, w]) => w.some((x) => normText(x).includes(normText(q)))).map(([code]) => code);
    if (statuses.length) {
      clauses.push(`c.status IN (${statuses.map(() => '?').join(', ')})`);
      params.push(...statuses);
    }
    where.push(`(${clauses.join(' OR ')})`);
  }
  if (Number.isNaN(category)) return null;
  if (category) {
    if (!one('SELECT 1 AS ok FROM categories WHERE id = ?', category)) return null;
    where.push('c.category_id = ?');
    params.push(category);
  }
  return { where: where.join(' AND '), params };
}

const COURSE_FROM = `courses c JOIN categories cat ON cat.id = c.category_id JOIN instructors i ON i.id = c.instructor_id`;

export function courses({ q = '', category = 0, limit = 60, offset = 0, onlyPublished = false } = {}) {
  const f = courseFilter({ q, category, onlyPublished });
  if (!f) return [];
  return all(
    `SELECT ${COURSE_COLS} FROM ${COURSE_FROM}
     WHERE ${f.where} ORDER BY c.status = 'published' DESC, c.id LIMIT ? OFFSET ?`,
    ...f.params, limit, offset
  );
}

export function countCourses({ q = '', category = 0, onlyPublished = false } = {}) {
  const f = courseFilter({ q, category, onlyPublished });
  if (!f) return 0;
  return one(`SELECT count(*) AS n FROM ${COURSE_FROM} WHERE ${f.where}`, ...f.params).n;
}

// A filter value that matches no record is a mistake the page must name, not a
// filter that quietly produces an empty list the reader reads as "none exist".
export function filterProblem({ category = 0 } = {}) {
  if (Number.isNaN(category)) return 'category';
  if (category && !one('SELECT 1 AS ok FROM categories WHERE id = ?', category)) return 'category';
  return '';
}

export function countEnrollments() { return one('SELECT count(*) AS n FROM enrollments').n; }
export function countReviews() { return one('SELECT count(*) AS n FROM reviews').n; }
export function countCourseReviews(courseId) { return one('SELECT count(*) AS n FROM reviews WHERE course_id = ?', courseId).n; }

export function courseById(id) {
  return one(
    `SELECT ${COURSE_COLS} FROM courses c JOIN categories cat ON cat.id = c.category_id JOIN instructors i ON i.id = c.instructor_id WHERE c.id = ?`,
    id
  );
}

export function lessonsFor(courseId) {
  return all('SELECT * FROM lessons WHERE course_id = ? ORDER BY position, id', courseId);
}

export function courseReviews(courseId) {
  return all(
    `SELECT r.*, s.name AS student, s.name_en AS student_en FROM reviews r JOIN students s ON s.id = r.student_id
     WHERE r.course_id = ? ORDER BY r.created_at DESC LIMIT 8`,
    courseId
  );
}

export function createCourse({ title, titleEn, description, descriptionEn, categoryId, instructorId, price, level, hours, photo }) {
  const stamp = nowInstant();
  const info = run(
    `INSERT INTO courses (title, title_en, description, description_en, category_id, instructor_id, price, photo, level, hours, lessons_count, rating, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'published', ?)`,
    title, titleEn || '', description || '', descriptionEn || '', categoryId, instructorId, price, photo || '', level, hours, stamp
  );
  return Number(info.lastInsertRowid);
}

export function deleteCourse(id) {
  // a record other records point at is refused, never cascaded: a cascade
  // destroys rows the person deleting never saw
  const refs = one('SELECT count(*) AS n FROM lessons WHERE course_id = ?', id).n +
    one('SELECT count(*) AS n FROM enrollments WHERE course_id = ?', id).n +
    one('SELECT count(*) AS n FROM reviews WHERE course_id = ?', id).n;
  if (refs > 0) return { ok: false, refs };
  run('DELETE FROM courses WHERE id = ?', id);
  return { ok: true, refs: 0 };
}

export function addLesson({ courseId, title, titleEn, duration }) {
  const pos = one('SELECT coalesce(max(position),0) + 1 AS p FROM lessons WHERE course_id = ?', courseId).p;
  run('INSERT INTO lessons (course_id, title, title_en, duration_min, position, video_url) VALUES (?, ?, ?, ?, ?, \'\')', courseId, title, titleEn || '', duration, pos);
  run('UPDATE courses SET lessons_count = (SELECT count(*) FROM lessons WHERE course_id = ?) WHERE id = ?', courseId, courseId);
}

export function deleteLesson(id) {
  const lesson = one('SELECT course_id FROM lessons WHERE id = ?', id);
  run('DELETE FROM lessons WHERE id = ?', id);
  if (lesson) run('UPDATE courses SET lessons_count = (SELECT count(*) FROM lessons WHERE course_id = ?) WHERE id = ?', lesson.course_id, lesson.course_id);
}

export function categories() {
  return all('SELECT * FROM categories ORDER BY id');
}

export function instructors() {
  return all(
    `SELECT i.*, (SELECT count(*) FROM courses c WHERE c.instructor_id = i.id) AS courses,
            (SELECT count(*) FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE c.instructor_id = i.id) AS students
     FROM instructors i ORDER BY i.rating DESC`
  );
}

export function students({ limit = 25, offset = 0 } = {}) {
  return all(
    `SELECT s.*, (SELECT count(*) FROM enrollments e WHERE e.student_id = s.id) AS courses,
            (SELECT coalesce(sum(amount),0) FROM enrollments e WHERE e.student_id = s.id) AS spent
     FROM students s ORDER BY s.id LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function countStudents() { return one('SELECT count(*) AS n FROM students').n; }

export function enrollments(limit = 40, offset = 0) {
  return all(
    `SELECT e.*, c.title, c.title_en, s.name AS student, s.name_en AS student_en
     FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN students s ON s.id = e.student_id
     ORDER BY e.created_at DESC, e.id DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function topCourses(limit = 5) {
  return all(
    `SELECT c.id, c.title, c.title_en, count(e.id) AS students, coalesce(sum(e.amount),0) AS revenue
     FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id GROUP BY c.id ORDER BY students DESC LIMIT ?`,
    limit
  );
}

export function reviews(limit = 20, offset = 0) {
  return all(
    `SELECT r.*, c.title, c.title_en, s.name AS student, s.name_en AS student_en
     FROM reviews r JOIN courses c ON c.id = r.course_id JOIN students s ON s.id = r.student_id
     ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function avgRating() {
  return one('SELECT round(avg(rating),2) AS r FROM reviews').r;
}

export function teamMembers() {
  return all("SELECT * FROM users WHERE role IN ('admin','staff') ORDER BY role = 'admin' DESC, id");
}

export function userById(id) { return one('SELECT * FROM users WHERE id = ?', id); }
export function emailTaken(email) { return Boolean(one('SELECT id FROM users WHERE lower(email) = lower(?)', email)); }
export function adminCount() { return one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n; }

export function createStaff({ name, nameEn, email, passwordHash, role, jobTitle, jobTitleEn, phone }) {
  const stamp = nowInstant();
  const info = run(
    'INSERT INTO users (name, name_en, email, password_hash, role, job_title, job_title_en, phone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    name, nameEn || name, email.toLowerCase(), passwordHash, role, jobTitle || '', jobTitleEn || '', phone || '', stamp
  );
  return Number(info.lastInsertRowid);
}
export function deleteStaff(id) { run("DELETE FROM users WHERE id = ? AND role IN ('admin','staff')", id); }

export function teacherStats(instructorId) {
  const students = one('SELECT count(*) AS n FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE c.instructor_id = ?', instructorId).n;
  const revenue = one("SELECT coalesce(sum(e.amount),0) AS v FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE c.instructor_id = ? AND e.created_at >= date('now','start of month')", instructorId).v;
  return { students, revenue };
}

export function studentCourses(studentId) {
  return all(
    `SELECT e.*, c.title, c.title_en, c.hours, i.name AS instructor, i.name_en AS instructor_en
     FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN instructors i ON i.id = c.instructor_id
     WHERE e.student_id = ? ORDER BY e.created_at DESC`,
    studentId
  );
}
