import { getDb } from "./db";

export type Grade = { id: string; name: string; stage: string };
export type SubjectRow = {
  id: string; name: string; slug: string; summary: string; accent: string;
  grade_id: string; grade_name: string; teacher_name: string | null;
  lesson_count: number; unit_count: number;
};
export type LessonRow = {
  id: string; title: string; summary: string; body: string; minutes: number;
  unit_id: string; unit_title: string; subject_id: string; subject_name: string;
  grade_id: string; grade_name: string; accent: string;
};

export function getGrades(): Grade[] {
  return getDb().prepare("SELECT id, name, stage FROM grades ORDER BY position").all() as Grade[];
}

export function getGrade(id: string) {
  return getDb().prepare("SELECT id, name, stage FROM grades WHERE id = ?").get(id) as Grade | undefined;
}

export function getSubjects(gradeId?: string): SubjectRow[] {
  const sql = `
    SELECT s.id, s.name, s.slug, s.summary, s.accent, s.grade_id, g.name AS grade_name,
           u.name AS teacher_name,
           (SELECT COUNT(*) FROM lessons l JOIN units un ON un.id = l.unit_id WHERE un.subject_id = s.id AND l.published = 1) AS lesson_count,
           (SELECT COUNT(*) FROM units un WHERE un.subject_id = s.id) AS unit_count
    FROM subjects s
    JOIN grades g ON g.id = s.grade_id
    LEFT JOIN users u ON u.id = s.teacher_id
    ${gradeId ? "WHERE s.grade_id = ?" : ""}
    ORDER BY g.position, s.position`;
  return (gradeId ? getDb().prepare(sql).all(gradeId) : getDb().prepare(sql).all()) as SubjectRow[];
}

export function getSubject(subjectId: string) {
  return getDb()
    .prepare(
      `SELECT s.id, s.name, s.slug, s.summary, s.accent, s.grade_id, g.name AS grade_name,
              u.name AS teacher_name, u.title AS teacher_title
       FROM subjects s JOIN grades g ON g.id = s.grade_id
       LEFT JOIN users u ON u.id = s.teacher_id WHERE s.id = ?`
    )
    .get(subjectId) as (SubjectRow & { teacher_title: string | null }) | undefined;
}

export function getSubjectOutline(subjectId: string, learnerId: string | null) {
  const db = getDb();
  const units = db
    .prepare("SELECT id, title, position FROM units WHERE subject_id = ? ORDER BY position")
    .all(subjectId) as { id: string; title: string; position: number }[];
  const lessons = db
    .prepare(
      `SELECT l.id, l.title, l.summary, l.minutes, l.unit_id, l.published,
              (SELECT COUNT(*) FROM quizzes q WHERE q.lesson_id = l.id) AS has_quiz,
              CASE WHEN ? IS NULL THEN 0 ELSE
                (SELECT COUNT(*) FROM progress p WHERE p.lesson_id = l.id AND p.learner_id = ?) END AS done
       FROM lessons l JOIN units un ON un.id = l.unit_id
       WHERE un.subject_id = ? AND l.published = 1 ORDER BY un.position, l.position`
    )
    .all(learnerId, learnerId, subjectId) as {
      id: string; title: string; summary: string; minutes: number; unit_id: string;
      published: number; has_quiz: number; done: number;
    }[];
  return units.map((u) => ({ ...u, lessons: lessons.filter((l) => l.unit_id === u.id) }));
}

export function getLesson(lessonId: string) {
  return getDb()
    .prepare(
      `SELECT l.id, l.title, l.summary, l.body, l.minutes, l.unit_id, un.title AS unit_title,
              s.id AS subject_id, s.name AS subject_name, s.accent, g.id AS grade_id, g.name AS grade_name
       FROM lessons l JOIN units un ON un.id = l.unit_id
       JOIN subjects s ON s.id = un.subject_id JOIN grades g ON g.id = s.grade_id
       WHERE l.id = ?`
    )
    .get(lessonId) as LessonRow | undefined;
}

export function getSiblingLessons(lessonId: string) {
  const lesson = getLesson(lessonId);
  if (!lesson) return { prev: null, next: null };
  const rows = getDb()
    .prepare(
      `SELECT l.id, l.title FROM lessons l JOIN units un ON un.id = l.unit_id
       WHERE un.subject_id = ? AND l.published = 1 ORDER BY un.position, l.position`
    )
    .all(lesson.subject_id) as { id: string; title: string }[];
  const idx = rows.findIndex((r) => r.id === lessonId);
  return { prev: idx > 0 ? rows[idx - 1] : null, next: idx >= 0 && idx < rows.length - 1 ? rows[idx + 1] : null };
}

export function getQuizForLesson(lessonId: string) {
  const db = getDb();
  const quiz = db.prepare("SELECT id, title, pass_score FROM quizzes WHERE lesson_id = ?").get(lessonId) as
    | { id: string; title: string; pass_score: number }
    | undefined;
  if (!quiz) return null;
  const questions = db
    .prepare("SELECT id, prompt, options, position FROM questions WHERE quiz_id = ? ORDER BY position")
    .all(quiz.id) as { id: string; prompt: string; options: string; position: number }[];
  return { ...quiz, questions: questions.map((q) => ({ ...q, options: JSON.parse(q.options) as string[] })) };
}

export function isLessonDone(learnerId: string, lessonId: string) {
  return !!getDb().prepare("SELECT 1 FROM progress WHERE learner_id = ? AND lesson_id = ?").get(learnerId, lessonId);
}

export function completeLesson(learnerId: string, lessonId: string) {
  getDb()
    .prepare("INSERT OR IGNORE INTO progress (learner_id, lesson_id, completed_at) VALUES (?,?,?)")
    .run(learnerId, lessonId, new Date().toISOString());
}

export function enrol(learnerId: string, subjectId: string) {
  getDb()
    .prepare("INSERT OR IGNORE INTO enrollments (learner_id, subject_id, created_at) VALUES (?,?,?)")
    .run(learnerId, subjectId, new Date().toISOString());
}

export function isEnrolled(learnerId: string, subjectId: string) {
  return !!getDb().prepare("SELECT 1 FROM enrollments WHERE learner_id = ? AND subject_id = ?").get(learnerId, subjectId);
}

export function submitAttempt(learnerId: string, quizId: string, answers: number[]) {
  const db = getDb();
  const questions = db.prepare("SELECT id, correct_index, explanation FROM questions WHERE quiz_id = ? ORDER BY position").all(quizId) as {
    id: string; correct_index: number; explanation: string;
  }[];
  let score = 0;
  const review = questions.map((q, i) => {
    const chosen = answers[i] ?? -1;
    const correct = chosen === q.correct_index;
    if (correct) score++;
    return { question_id: q.id, chosen, correct_index: q.correct_index, correct, explanation: q.explanation };
  });
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  db.prepare("INSERT INTO attempts (id, learner_id, quiz_id, score, total, answers, created_at) VALUES (?,?,?,?,?,?,?)").run(
    id, learnerId, quizId, score, questions.length, JSON.stringify(answers), new Date().toISOString()
  );
  return { id, score, total: questions.length, review };
}

export function getLearnerDashboard(learnerId: string) {
  const db = getDb();
  const subjects = db
    .prepare(
      `SELECT s.id, s.name, s.accent, s.summary, g.name AS grade_name,
              (SELECT COUNT(*) FROM lessons l JOIN units un ON un.id = l.unit_id WHERE un.subject_id = s.id AND l.published = 1) AS total,
              (SELECT COUNT(*) FROM progress p JOIN lessons l ON l.id = p.lesson_id JOIN units un ON un.id = l.unit_id
                 WHERE un.subject_id = s.id AND p.learner_id = ?) AS done
       FROM enrollments e JOIN subjects s ON s.id = e.subject_id JOIN grades g ON g.id = s.grade_id
       WHERE e.learner_id = ? ORDER BY s.name`
    )
    .all(learnerId, learnerId) as { id: string; name: string; accent: string; summary: string; grade_name: string; total: number; done: number }[];

  const nextLesson = db
    .prepare(
      `SELECT l.id, l.title, l.minutes, s.name AS subject_name, s.id AS subject_id, s.accent
       FROM enrollments e JOIN subjects s ON s.id = e.subject_id
       JOIN units un ON un.subject_id = s.id JOIN lessons l ON l.unit_id = un.id
       WHERE e.learner_id = ? AND l.published = 1
         AND NOT EXISTS (SELECT 1 FROM progress p WHERE p.learner_id = e.learner_id AND p.lesson_id = l.id)
       ORDER BY un.position, l.position LIMIT 1`
    )
    .get(learnerId) as { id: string; title: string; minutes: number; subject_name: string; subject_id: string; accent: string } | undefined;

  const attempts = db
    .prepare(
      `SELECT a.id, a.score, a.total, a.created_at, q.title, s.name AS subject_name
       FROM attempts a JOIN quizzes q ON q.id = a.quiz_id JOIN lessons l ON l.id = q.lesson_id
       JOIN units un ON un.id = l.unit_id JOIN subjects s ON s.id = un.subject_id
       WHERE a.learner_id = ? ORDER BY a.created_at DESC LIMIT 5`
    )
    .all(learnerId) as { id: string; score: number; total: number; created_at: string; title: string; subject_name: string }[];

  const announcements = db
    .prepare(
      `SELECT an.id, an.title, an.body, an.created_at, s.name AS subject_name
       FROM announcements an JOIN subjects s ON s.id = an.subject_id
       WHERE s.id IN (SELECT subject_id FROM enrollments WHERE learner_id = ?)
       ORDER BY an.created_at DESC LIMIT 4`
    )
    .all(learnerId) as { id: string; title: string; body: string; created_at: string; subject_name: string }[];

  return { subjects, nextLesson: nextLesson ?? null, attempts, announcements };
}

export function getTeacherOverview(teacherId: string) {
  const db = getDb();
  const subjects = db
    .prepare(
      `SELECT s.id, s.name, s.accent, g.name AS grade_name,
              (SELECT COUNT(*) FROM lessons l JOIN units un ON un.id = l.unit_id WHERE un.subject_id = s.id) AS lessons,
              (SELECT COUNT(*) FROM units un WHERE un.subject_id = s.id) AS units
       FROM subjects s JOIN grades g ON g.id = s.grade_id
       WHERE s.teacher_id = ? ORDER BY g.position, s.position`
    )
    .all(teacherId) as { id: string; name: string; accent: string; grade_name: string; lessons: number; units: number }[];

  const students = db
    .prepare(
      `SELECT u.id, u.name, u.grade_id, g.name AS grade_name,
              (SELECT COUNT(*) FROM progress p WHERE p.learner_id = u.id) AS completed,
              (SELECT COUNT(*) FROM attempts a WHERE a.learner_id = u.id) AS quizzes,
              (SELECT ROUND(AVG(a.score * 100.0 / a.total)) FROM attempts a WHERE a.learner_id = u.id) AS average
       FROM users u LEFT JOIN grades g ON g.id = u.grade_id
       WHERE u.role = 'student' ORDER BY u.name`
    )
    .all() as { id: string; name: string; grade_id: string; grade_name: string; completed: number; quizzes: number; average: number | null }[];

  return { subjects, students };
}

export function getSubjectAnnouncements(subjectId: string) {
  return getDb()
    .prepare("SELECT id, title, body, created_at FROM announcements WHERE subject_id = ? ORDER BY created_at DESC")
    .all(subjectId) as { id: string; title: string; body: string; created_at: string }[];
}

export function platformStats() {
  const db = getDb();
  const one = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  return {
    grades: one("SELECT COUNT(*) AS n FROM grades"),
    subjects: one("SELECT COUNT(*) AS n FROM subjects"),
    lessons: one("SELECT COUNT(*) AS n FROM lessons"),
    quizzes: one("SELECT COUNT(*) AS n FROM quizzes"),
    students: one("SELECT COUNT(*) AS n FROM users WHERE role = 'student'"),
  };
}

export function getSubjectAdminOutline(subjectId: string) {
  const db = getDb();
  const units = db.prepare("SELECT id, title, position FROM units WHERE subject_id = ? ORDER BY position").all(subjectId) as { id: string; title: string }[];
  const lessons = db
    .prepare(
      `SELECT l.id, l.title, l.published, l.unit_id, l.minutes,
              (SELECT COUNT(*) FROM quizzes q WHERE q.lesson_id = l.id) AS has_quiz,
              (SELECT COUNT(*) FROM questions qs JOIN quizzes q ON q.id = qs.quiz_id WHERE q.lesson_id = l.id) AS questions
       FROM lessons l JOIN units un ON un.id = l.unit_id
       WHERE un.subject_id = ? ORDER BY un.position, l.position`
    )
    .all(subjectId) as { id: string; title: string; published: number; unit_id: string; minutes: number; has_quiz: number; questions: number }[];
  return units.map((u) => ({ ...u, lessons: lessons.filter((l) => l.unit_id === u.id) }));
}

export function setLessonPublished(lessonId: string, published: boolean) {
  getDb().prepare("UPDATE lessons SET published = ? WHERE id = ?").run(published ? 1 : 0, lessonId);
}

export function ensureQuiz(lessonId: string) {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM quizzes WHERE lesson_id = ?").get(lessonId) as { id: string } | undefined;
  if (existing) return existing.id;
  const lesson = db.prepare("SELECT title FROM lessons WHERE id = ?").get(lessonId) as { title: string } | undefined;
  const id = `quiz-${lessonId}`;
  db.prepare("INSERT INTO quizzes (id, lesson_id, title, pass_score) VALUES (?,?,?,60)").run(id, lessonId, `اختبار ${lesson?.title ?? ""}`);
  return id;
}

export function addQuestion(quizId: string, prompt: string, options: string[], correctIndex: number, explanation: string) {
  const db = getDb();
  const next = (db.prepare("SELECT COALESCE(MAX(position), -1) + 1 AS p FROM questions WHERE quiz_id = ?").get(quizId) as { p: number }).p;
  const id = `q-${quizId}-${next + 1}-${Math.random().toString(36).slice(2, 6)}`;
  db.prepare("INSERT INTO questions (id, quiz_id, prompt, options, correct_index, explanation, position) VALUES (?,?,?,?,?,?,?)").run(
    id, quizId, prompt, JSON.stringify(options), correctIndex, explanation, next
  );
  return id;
}

export function subjectBelongsToTeacher(subjectId: string, teacherId: string, role: string) {
  if (role === "admin") return true;
  return !!getDb().prepare("SELECT 1 FROM subjects WHERE id = ? AND teacher_id = ?").get(subjectId, teacherId);
}
