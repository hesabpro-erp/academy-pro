import { db, one } from './db.js';
import { hashPassword } from './auth.js';
import { SCHEMA_VERSION } from './db.js';
import { isoDay } from './format.js';

const CATEGORIES = [
  ['برمجة', 'Programming', 'code'], ['تصميم', 'Design', 'brush'], ['تسويق', 'Marketing', 'chart'],
  ['محاسبة', 'Accounting', 'calc'], ['لغات', 'Languages', 'translate'], ['إدارة أعمال', 'Business', 'briefcase'],
];
const INSTRUCTORS = [
  ['م. أحمد سمير', 'Ahmed Samir', 'مهندس برمجيات', 'Software engineer', 4.9, 12, 3400],
  ['أ. سارة منير', 'Sara Moneer', 'مصممة واجهات', 'Product designer', 4.8, 8, 2100],
  ['د. طارق شعبان', 'Tarek Shaaban', 'أستاذ محاسبة', 'Accounting lecturer', 4.7, 6, 1500],
  ['أ. هبة الدسوقي', 'Heba El-Desouky', 'أخصائية تسويق', 'Marketing specialist', 4.8, 9, 2600],
  ['م. كريم فؤاد', 'Karim Fouad', 'مدرب لغات', 'Language trainer', 4.6, 5, 900],
  ['م. عمرو زكي', 'Amr Zaki', 'مدرب إدارة مشاريع', 'Project management trainer', 4.7, 4, 720],
];
const COURSES = [
  ['أساسيات جافاسكريبت من الصفر', 'JavaScript from scratch', 0, 0, 1200, 'beginner', 18, 'published', '/img/c-code.jpg'],
  ['تصميم واجهات المستخدم UX/UI', 'UX/UI design foundations', 1, 1, 1800, 'intermediate', 24, 'published', '/img/c-design.jpg'],
  ['المحاسبة لغير المحاسبين', 'Accounting for non-accountants', 3, 2, 950, 'beginner', 12, 'published', '/img/c-excel.jpg'],
  ['التسويق الرقمي العملي', 'Practical digital marketing', 2, 3, 1500, 'intermediate', 20, 'published', '/img/c-marketing.jpg'],
  ['إدارة المشاريع بشهادة PMP', 'Project management with PMP', 5, 5, 2400, 'advanced', 30, 'published', '/img/c-tablet.jpg'],
  ['الإنجليزية للأعمال', 'Business English', 4, 4, 1100, 'intermediate', 16, 'published', '/img/c-english.jpg'],
  ['رياكت للمستوى المتقدم', 'Advanced React', 0, 0, 2600, 'advanced', 28, 'draft', '/img/c-python.jpg'],
  ['التحليل المالي بالقوائم', 'Financial statement analysis', 3, 2, 1650, 'advanced', 14, 'published', '/img/c-math.jpg'],
];
const LESSONS = [
  ['مقدمة الكورس', 'Course introduction', 12], ['المتغيرات والدوال', 'Variables and functions', 22],
  ['الشروط والحلقات', 'Conditions and loops', 18], ['المصفوفات والكائنات', 'Arrays and objects', 25],
  ['مشروع تطبيقي', 'Hands-on project', 40],
];
const STUDENTS = [
  ['منى عبد الله', 'Mona Abdallah', 'mona@example.com', 'القاهرة', 'Cairo'],
  ['طارق منير', 'Tarek Moneer', 'tarek@example.com', 'الجيزة', 'Giza'],
  ['سلمى فؤاد', 'Salma Fouad', 'salma@example.com', 'الإسكندرية', 'Alexandria'],
  ['كريم منصور', 'Karim Mansour', 'karim@example.com', 'المنصورة', 'Mansoura'],
  ['مي شعبان', 'Mai Shaaban', 'mai@example.com', 'أسيوط', 'Assiut'],
  ['عمرو الزيات', 'Amr El-Zayat', 'amr@example.com', 'طنطا', 'Tanta'],
  ['رنا العشري', 'Rana El-Ashry', 'rana@example.com', 'القاهرة', 'Cairo'],
  ['يوسف رمضان', 'Youssef Ramadan', 'youssef@example.com', 'بورسعيد', 'Port Said'],
];
const REVIEWS = [
  ['شرح واضح جدًا وتمارين عملية بعد كل درس.', 'Very clear explanations and hands-on practice after each lesson.'],
  ['الكورس غيّر طريقة شغلي فعلاً.', 'This course genuinely changed how I work.'],
  ['المحتوى منظم والمدرس بيرد على الأسئلة.', 'Well-structured content and the instructor answers questions.'],
  ['استفدت كتير، بس عايز تمارين أكتر.', 'I learned a lot, though I would like more exercises.'],
];

export function seed() {
  // vary the hour per row: a table where every record was created at 09:00
  // reads as generated data, not as a business day
  let stampSeed = 7;
  const stamp = (d, h) => {
    const hour = h ?? [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19][stampSeed++ % 12];
    const minute = [5, 12, 23, 31, 40, 47, 52][stampSeed % 7];
    return `${d} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
  };
  db.exec('DELETE FROM reviews; DELETE FROM enrollments; DELETE FROM lessons; DELETE FROM courses; DELETE FROM instructors; DELETE FROM students; DELETE FROM categories; DELETE FROM users; DELETE FROM settings;');

  const insCat = db.prepare('INSERT INTO categories (id, name, name_en, slug, icon) VALUES (?, ?, ?, ?, ?)');
  CATEGORIES.forEach((c, i) => insCat.run(i + 1, c[0], c[1], `cat-${i + 1}`, c[2]));

  const insIns = db.prepare('INSERT INTO instructors (id, name, name_en, title, title_en, photo, rating, courses_count, students_count, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  INSTRUCTORS.forEach((x, i) => insIns.run(i + 1, x[0], x[1], x[2], x[3], i < 3 ? `/img/t-${i + 1}.jpg` : '', x[4], x[5], x[6], stamp(isoDay(-(200 + i * 20)))));

  const insCourse = db.prepare('INSERT INTO courses (id, title, title_en, description, description_en, category_id, instructor_id, price, photo, level, hours, lessons_count, rating, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  COURSES.forEach((c, i) => {
    insCourse.run(i + 1, c[0], c[1],
      `${c[0]}: كورس عملي بتمارين ومشروع نهائي، مع متابعة من المدرّب على المنصة.`,
      `${c[1]}: a practical course with exercises and a final project, with instructor support on the platform.`,
      c[2] + 1, c[3] + 1, c[4], c[8], c[5], c[6], LESSONS.length, Math.round((4.5 + (i % 5) * 0.1) * 10) / 10, c[7], stamp(isoDay(-(90 - i * 5))));
  });

  const insLesson = db.prepare('INSERT INTO lessons (course_id, title, title_en, duration_min, position, video_url) VALUES (?, ?, ?, ?, ?, ?)');
  for (let c = 1; c <= COURSES.length; c++) {
    LESSONS.forEach((l, i) => insLesson.run(c, l[0], l[1], l[2], i + 1, ''));
  }

  const insStudent = db.prepare('INSERT INTO students (id, name, name_en, email, phone, city, city_en, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  STUDENTS.forEach((s, i) => insStudent.run(i + 1, s[0], s[1], s[2], `0100 55${String(i).padStart(2, '0')} 11`, s[3], s[4], stamp(isoDay(-(120 - i * 7)))));

  const insEnroll = db.prepare('INSERT INTO enrollments (student_id, course_id, amount, progress, status, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  for (let i = 0; i < 26; i++) {
    const course = (i % COURSES.length) + 1;
    const student = (i % STUDENTS.length) + 1;
    const price = COURSES[course - 1][4];
    const progress = [0, 15, 40, 65, 100][i % 5];
    insEnroll.run(student, course, price, progress, progress === 100 ? 'completed' : 'active', stamp(isoDay(-(i % 20))));
  }

  const insReview = db.prepare('INSERT INTO reviews (course_id, student_id, rating, body, body_en, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  for (let i = 0; i < 16; i++) {
    const r = REVIEWS[i % REVIEWS.length];
    insReview.run((i % COURSES.length) + 1, (i % STUDENTS.length) + 1, i % 7 === 0 ? 4 : 5, r[0], r[1], stamp(isoDay(-(i % 15))));
  }

  const insSetting = db.prepare('INSERT INTO settings (key, value, value_en) VALUES (?, ?, ?)');
  for (const [k, v, ve] of [
    ['schema_version', SCHEMA_VERSION, SCHEMA_VERSION],
    ['academy_name', 'أكاديمي برو', 'Academy Pro'],
    ['support_phone', '0100 445 2211', '0100 445 2211'],
    ['support_email', 'support@academypro.app', 'support@academypro.app'],
    ['footer_note', 'منصة تعلّم متكاملة.', 'A complete learning platform.'],
  ]) insSetting.run(k, v, ve);

  const insUser = db.prepare('INSERT INTO users (name, name_en, email, password_hash, role, job_title, job_title_en, phone, instructor_id, student_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  insUser.run('هاني الشريف', 'Hany El-Sherif', 'admin@academypro.app', hashPassword('admin1234'), 'admin', 'مدير الأكاديمية', 'Academy director', '0100 445 2211', null, null, stamp(isoDay(-300)));
  insUser.run('ندى كمال', 'Nada Kamal', 'staff@academypro.app', hashPassword('staff1234'), 'staff', 'مسؤول التشغيل', 'Operations lead', '0111 908 2277', null, null, stamp(isoDay(-200)));
  insUser.run('أحمد سمير', 'Ahmed Samir', 'teacher@academypro.app', hashPassword('teacher1234'), 'teacher', 'مدرّب', 'Instructor', '0101 220 3344', 1, null, stamp(isoDay(-180)));
  insUser.run('منى عبد الله', 'Mona Abdallah', 'student@academypro.app', hashPassword('student1234'), 'student', 'طالبة', 'Student', '0100 224 5566', null, 1, stamp(isoDay(-90)));
  return { courses: COURSES.length };
}
