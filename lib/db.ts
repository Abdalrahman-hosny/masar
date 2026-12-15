import { randomBytes, scryptSync } from "node:crypto";
import path from "node:path";

/**
 * Storage driver.
 *
 * Development and any host with a real disk: the local SQLite file (better-sqlite3).
 * Production on a serverless host: a remote libSQL/Turso database, because the
 * serverless filesystem does not keep the file between invocations. The SQL dialect
 * is the same, so the schema, the seed and every query stay as written.
 */
const REMOTE_URL = process.env.LIBSQL_URL ?? process.env.TURSO_DATABASE_URL ?? "";
const AUTH_TOKEN = process.env.LIBSQL_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN;
export const isRemoteDb = REMOTE_URL.length > 0;

const DB_PATH = process.env.MASAR_DB ?? path.join(process.cwd(), "data", "masar.db");

type SqliteDb = import("better-sqlite3").Database;

let db: SqliteDb | null = null;

function open(): SqliteDb {
  if (isRemoteDb) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Libsql = require("libsql") as new (url: string, opts?: { authToken?: string }) => SqliteDb;
    return new Libsql(REMOTE_URL, { authToken: AUTH_TOKEN });
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const BetterSqlite3 = require("better-sqlite3") as new (file: string) => SqliteDb;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("node:fs") as typeof import("node:fs");
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const local = new BetterSqlite3(DB_PATH);
  local.pragma("journal_mode = WAL");
  return local;
}

export function getDb() {
  if (db) return db;
  db = open();
  db.pragma("foreign_keys = ON");
  migrate(db);
  seed(db);
  return db;
}

export function resetDb() {
  if (isRemoteDb) throw new Error("resetDb() only works with the local SQLite file");
  if (db) { db.close(); db = null; }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("node:fs") as typeof import("node:fs");
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  for (const suffix of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(DB_PATH + suffix); } catch {}
  }
  return getDb();
}

function migrate(d: SqliteDb) {
  d.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('student','teacher','admin')),
    password_hash TEXT NOT NULL, grade_id TEXT, title TEXT, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS guest_sessions (id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS grades (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, stage TEXT NOT NULL, position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY, grade_id TEXT NOT NULL REFERENCES grades(id),
    name TEXT NOT NULL, slug TEXT NOT NULL, summary TEXT NOT NULL,
    accent TEXT NOT NULL, teacher_id TEXT REFERENCES users(id), position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS units (
    id TEXT PRIMARY KEY, subject_id TEXT NOT NULL REFERENCES subjects(id),
    title TEXT NOT NULL, position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY, unit_id TEXT NOT NULL REFERENCES units(id),
    title TEXT NOT NULL, summary TEXT NOT NULL, body TEXT NOT NULL,
    minutes INTEGER NOT NULL, position INTEGER NOT NULL, published INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS quizzes (
    id TEXT PRIMARY KEY, lesson_id TEXT NOT NULL UNIQUE REFERENCES lessons(id),
    title TEXT NOT NULL, pass_score INTEGER NOT NULL DEFAULT 60
  );
  CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY, quiz_id TEXT NOT NULL REFERENCES quizzes(id),
    prompt TEXT NOT NULL, options TEXT NOT NULL, correct_index INTEGER NOT NULL,
    explanation TEXT NOT NULL, position INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS enrollments (
    learner_id TEXT NOT NULL, subject_id TEXT NOT NULL REFERENCES subjects(id),
    created_at TEXT NOT NULL, PRIMARY KEY (learner_id, subject_id)
  );
  CREATE TABLE IF NOT EXISTS progress (
    learner_id TEXT NOT NULL, lesson_id TEXT NOT NULL REFERENCES lessons(id),
    completed_at TEXT NOT NULL, PRIMARY KEY (learner_id, lesson_id)
  );
  CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY, learner_id TEXT NOT NULL, quiz_id TEXT NOT NULL REFERENCES quizzes(id),
    score INTEGER NOT NULL, total INTEGER NOT NULL, answers TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY, subject_id TEXT NOT NULL REFERENCES subjects(id),
    title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_subjects_grade ON subjects(grade_id);
  CREATE INDEX IF NOT EXISTS idx_units_subject ON units(subject_id);
  CREATE INDEX IF NOT EXISTS idx_lessons_unit ON lessons(unit_id);
  CREATE INDEX IF NOT EXISTS idx_progress_learner ON progress(learner_id);
  CREATE INDEX IF NOT EXISTS idx_attempts_learner ON attempts(learner_id);
  `);
}

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function seed(d: SqliteDb) {
  const count = d.prepare("SELECT COUNT(*) AS n FROM grades").get() as { n: number };
  if (count.n > 0) return;
  const now = new Date().toISOString();

  const grades = [
    ["prep-1", "الأول الإعدادي", "prep"],
    ["prep-2", "الثاني الإعدادي", "prep"],
    ["prep-3", "الثالث الإعدادي", "prep"],
    ["sec-1", "الأول الثانوي", "sec"],
    ["sec-2", "الثاني الثانوي", "sec"],
    ["sec-3", "الثالث الثانوي", "sec"],
  ] as const;

  const insertGrade = d.prepare("INSERT INTO grades (id,name,stage,position) VALUES (?,?,?,?)");
  grades.forEach(([id, name, stage], i) => insertGrade.run(id, name, stage, i));

  const insertUser = d.prepare(
    "INSERT INTO users (id,name,email,role,password_hash,grade_id,title,created_at) VALUES (?,?,?,?,?,?,?,?)"
  );
  const demoPass = hashPassword("masar1234");
  insertUser.run("u-teacher", "حسن عبد الرحيم", "hassan@masar.demo", "teacher", demoPass, null, "مدرّس رياضيات وفيزياء", now);
  insertUser.run("u-teacher-2", "نهى الشريف", "noha@masar.demo", "teacher", demoPass, null, "مدرّسة لغة عربية", now);
  insertUser.run("u-admin", "إدارة مسار", "admin@masar.demo", "admin", demoPass, null, "مسؤول المنصة", now);
  insertUser.run("u-student", "سلمى محمد", "salma@masar.demo", "student", demoPass, "sec-2", "الثاني الثانوي", now);
  insertUser.run("u-student-2", "يوسف عادل", "youssef@masar.demo", "student", demoPass, "prep-3", "الثالث الإعدادي", now);
  insertUser.run("u-student-3", "مريم سامي", "mariam@masar.demo", "student", demoPass, "sec-2", "الثاني الثانوي", now);

  const subjectPlan: Record<string, { name: string; slug: string; accent: string; summary: string; topics: string[] }[]> = {
    prep: [
      { name: "الرياضيات", slug: "math", accent: "#1d4ed8", summary: "الجبر والهندسة وحل المسائل خطوة بخطوة.", topics: ["الأعداد النسبية", "المعادلات من الدرجة الأولى", "المتباينات", "مساحات الأشكال", "النسبة والتناسب", "الإحصاء والاحتمال"] },
      { name: "العلوم", slug: "science", accent: "#0f766e", summary: "الفيزياء والكيمياء والأحياء بمستوى الإعدادي.", topics: ["المادة وتغيراتها", "الحركة والقوة", "الخلية والأنسجة", "الضوء والانعكاس", "التغذية والهضم", "الطاقة وتحولاتها"] },
      { name: "اللغة العربية", slug: "arabic", accent: "#b91c1c", summary: "النحو والبلاغة والتعبير الكتابي.", topics: ["المبتدأ والخبر", "كان وأخواتها", "الجملة الاسمية والفعلية", "الاستعارة والكناية", "القراءة المتحررة", "التعبير الكتابي"] },
      { name: "English", slug: "english", accent: "#7c3aed", summary: "Reading, grammar and writing for the prep stage.", topics: ["Present and past tenses", "Countable and uncountable nouns", "Reading comprehension", "Prepositions of place", "Writing a short email", "Vocabulary in context"] },
    ],
    sec: [
      { name: "الرياضيات", slug: "math", accent: "#1d4ed8", summary: "النهايات والتفاضل والتكامل والجبر.", topics: ["النهايات والاتصال", "الاشتقاق وقواعده", "تطبيقات المشتقة", "المتجهات", "التكامل", "المتتابعات والمتسلسلات"] },
      { name: "الفيزياء", slug: "physics", accent: "#0f766e", summary: "الميكانيكا والكهرباء والفيزياء الحديثة.", topics: ["الحركة في خط مستقيم", "قوانين نيوتن", "الشغل والطاقة", "الدوائر الكهربية", "المجال المغناطيسي", "الفيزياء الحديثة"] },
      { name: "الكيمياء", slug: "chemistry", accent: "#c2410c", summary: "التركيب الذري والتفاعلات والكيمياء العضوية.", topics: ["التركيب الذري", "الجدول الدوري", "الروابط الكيميائية", "سرعة التفاعل", "الاتزان الكيميائي", "الكيمياء العضوية"] },
      { name: "الأحياء", slug: "biology", accent: "#15803d", summary: "الخلية والوراثة وأجهزة جسم الإنسان.", topics: ["الخلية وتركيبها", "الانقسام الخلوي", "الوراثة المندلية", "الجهاز العصبي", "المناعة", "التنوع الحيوي"] },
      { name: "اللغة العربية", slug: "arabic", accent: "#b91c1c", summary: "النحو والبلاغة والأدب والتحليل.", topics: ["الإعراب والبناء", "الأساليب البلاغية", "تحليل النصوص", "الأدب الحديث", "القراءة والتحليل", "الكتابة الإبداعية"] },
    ],
  };

  const insertSubject = d.prepare(
    "INSERT INTO subjects (id,grade_id,name,slug,summary,accent,teacher_id,position) VALUES (?,?,?,?,?,?,?,?)"
  );
  const insertUnit = d.prepare("INSERT INTO units (id,subject_id,title,position) VALUES (?,?,?,?)");
  const insertLesson = d.prepare(
    "INSERT INTO lessons (id,unit_id,title,summary,body,minutes,position,published) VALUES (?,?,?,?,?,?,?,1)"
  );
  const insertQuiz = d.prepare("INSERT INTO quizzes (id,lesson_id,title,pass_score) VALUES (?,?,?,?)");
  const insertQuestion = d.prepare(
    "INSERT INTO questions (id,quiz_id,prompt,options,correct_index,explanation,position) VALUES (?,?,?,?,?,?,?)"
  );
  const insertAnnouncement = d.prepare(
    "INSERT INTO announcements (id,subject_id,title,body,created_at) VALUES (?,?,?,?,?)"
  );

  let sIdx = 0;
  for (const [gradeId, gradeName, stage] of grades) {
    subjectPlan[stage].forEach((subject, position) => {
      const subjectId = `sub-${gradeId}-${subject.slug}`;
      insertSubject.run(subjectId, gradeId, subject.name, subject.slug, subject.summary, subject.accent, subject.slug === "arabic" ? "u-teacher-2" : "u-teacher", position);

      const units = [
        { title: "الوحدة الأولى", topics: subject.topics.slice(0, 3) },
        { title: "الوحدة الثانية", topics: subject.topics.slice(3, 6) },
      ];
      units.forEach((unit, unitIdx) => {
        const unitId = `unit-${subjectId}-${unitIdx + 1}`;
        insertUnit.run(unitId, subjectId, unit.title, unitIdx);
        unit.topics.forEach((topic, lessonIdx) => {
          const lessonId = `les-${unitId}-${lessonIdx + 1}`;
          const body = [
            `## ${topic}`,
            "",
            `درس ${topic} ضمن مقرر ${subject.name} للصف ${gradeName}. يبدأ الدرس بفكرة مبسطة ثم يبني عليها مثالًا محلولًا، وينتهي بتدريب قصير.`,
            "",
            "### الفكرة الأساسية",
            `نبدأ من تعريف ${topic} ثم نربطه بما درسه الطالب في الوحدة السابقة، ونوضح أين يستخدمه في الامتحان.`,
            "",
            "### مثال محلول",
            "١. نكتب المعطيات. ٢. نحدد المطلوب. ٣. نطبق القاعدة خطوة بخطوة. ٤. نراجع الناتج ونكتب الوحدة المناسبة.",
            "",
            "### تدريب",
            "حل التمرين التالي ثم افتح الاختبار القصير للتأكد من فهمك.",
          ].join("\n");
          insertLesson.run(lessonId, unitId, topic, `شرح ${topic} مع مثال محلول وتدريب.`, body, 18 + lessonIdx * 4, lessonIdx);

          if (lessonIdx === 0) {
            const quizId = `quiz-${lessonId}`;
            insertQuiz.run(quizId, lessonId, `اختبار ${topic}`, 60);
            const qs = [
              { prompt: `أي العبارات التالية تصف ${topic} وصفًا صحيحًا؟`, options: ["التعريف الوارد في الدرس", "تعريف من وحدة أخرى", "عبارة غير متعلقة بالموضوع", "لا شيء مما سبق"], correct: 0, explanation: "التعريف الصحيح هو ما ورد في بداية الدرس مع المثال المحلول." },
              { prompt: "ما الخطوة الأولى في حل المسألة؟", options: ["كتابة المعطيات", "كتابة الناتج", "تخطي السؤال", "اختيار أي قانون"], correct: 0, explanation: "كتابة المعطيات أولًا تحدد المطلوب وتقلل الأخطاء." },
              { prompt: "متى تكون الإجابة مكتملة؟", options: ["عند كتابة الناتج مع وحدته", "عند كتابة رقم فقط", "عند نسخ السؤال", "عند ترك المسألة"], correct: 0, explanation: "الناتج بلا وحدة يعتبر ناقصًا في التصحيح." },
            ];
            qs.forEach((q, i) => {
              insertQuestion.run(`q-${quizId}-${i + 1}`, quizId, q.prompt, JSON.stringify(q.options), q.correct, q.explanation, i);
            });
          }
        });
      });

      if (sIdx % 3 === 0) {
        insertAnnouncement.run(`ann-${subjectId}`, subjectId, `مراجعة ${subject.name}`, "مراجعة الوحدة الأولى يوم الخميس، والاختبار القصير مفتوح حتى نهاية الأسبوع.", now);
      }
      sIdx++;
    });
  }

  const insertEnrollment = d.prepare("INSERT INTO enrollments (learner_id,subject_id,created_at) VALUES (?,?,?)");
  for (const s of ["sub-sec-2-math", "sub-sec-2-physics", "sub-sec-2-arabic"]) insertEnrollment.run("u-student", s, now);
  insertEnrollment.run("u-student-3", "sub-sec-2-math", now);
  insertEnrollment.run("u-student-2", "sub-prep-3-math", now);

  const insertProgress = d.prepare("INSERT INTO progress (learner_id,lesson_id,completed_at) VALUES (?,?,?)");
  for (const lessonId of [
    "les-unit-sub-sec-2-math-1-1",
    "les-unit-sub-sec-2-math-1-2",
    "les-unit-sub-sec-2-physics-1-1",
    "les-unit-sub-sec-2-arabic-1-1",
    "les-unit-sub-sec-2-arabic-1-2",
  ]) insertProgress.run("u-student", lessonId, now);

  const insertAttempt = d.prepare("INSERT INTO attempts (id,learner_id,quiz_id,score,total,answers,created_at) VALUES (?,?,?,?,?,?,?)");
  insertAttempt.run("att-demo-1", "u-student", "quiz-les-unit-sub-sec-2-math-1-1", 3, 3, "[]", now);
  insertAttempt.run("att-demo-2", "u-student", "quiz-les-unit-sub-sec-2-arabic-1-1", 2, 3, "[]", now);
}
