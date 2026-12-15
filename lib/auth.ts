import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";

export const SESSION_COOKIE = "masar_session";

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export type SessionUser = {
  id: string; name: string; email: string;
  role: "student" | "teacher" | "admin";
  grade_id: string | null; title: string | null;
};

export function newSessionId() {
  return "s-" + randomBytes(16).toString("hex");
}

export async function getSessionId() {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const sessionId = await getSessionId();
  if (!sessionId) return null;
  const row = getDb()
    .prepare(`SELECT u.id, u.name, u.email, u.role, u.grade_id, u.title
              FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`)
    .get(sessionId) as SessionUser | undefined;
  return row ?? null;
}

export function signIn(email: string, password: string) {
  const db = getDb();
  const user = db
    .prepare("SELECT id, name, email, role, grade_id, title, password_hash FROM users WHERE email = ?")
    .get(email.trim().toLowerCase()) as (SessionUser & { password_hash: string }) | undefined;
  if (!user || !verifyPassword(password, user.password_hash)) return null;
  const sessionId = newSessionId();
  db.prepare("INSERT INTO sessions (id, user_id, created_at) VALUES (?,?,?)").run(sessionId, user.id, new Date().toISOString());
  const { password_hash, ...safe } = user;
  void password_hash;
  return { sessionId, user: safe as SessionUser };
}

export function signOut(sessionId: string) {
  getDb().prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
}

export function ensureGuestSession(sessionId: string) {
  getDb().prepare("INSERT OR IGNORE INTO guest_sessions (id, created_at) VALUES (?,?)").run(sessionId, new Date().toISOString());
}

export function learnerIdFor(user: SessionUser | null, sessionId: string) {
  return user ? user.id : `guest:${sessionId}`;
}
