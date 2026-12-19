// Optional cloud sync, straight to Supabase from the browser.
//
// There is no server in between: every request carries the signed-in user's session, and the
// database's row-level security policies only allow a user to read and write their own rows
// (see supabase/schema.sql). Only the public URL and publishable/anon key are needed.

import { supabase } from "./supabase";
import type { FavoriteExercise, LoggedSession } from "./types";

type Row = Record<string, unknown>;

async function client() {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  const user = data.session?.user;
  return user ? { sb, user } : null;
}

/** `timestamp without time zone` columns hold UTC; mark them as such when reading. */
function utc(v: unknown): string {
  const s = String(v ?? "");
  return /[zZ]|[+-]\d\d:?\d\d$/.test(s) ? new Date(s).toISOString() : new Date(`${s}Z`).toISOString();
}

/** The `users` row is created by a trigger on sign-up; older accounts may lack one. */
export async function ensureUser(): Promise<boolean> {
  const c = await client();
  if (!c) return false;
  const { data, error } = await c.sb.from("users").select("id").eq("id", c.user.id).maybeSingle();
  if (error) throw error;
  if (data) return true;
  const ins = await c.sb.from("users").insert({ id: c.user.id, email: c.user.email ?? `${c.user.id}@users.local` });
  if (ins.error && ins.error.code !== "23505") throw ins.error;
  return true;
}

// ── Sessions ───────────────────────────────────────────────

/** Uploads a session. Idempotent: the session id is the row id, so a retry is a no-op. */
export async function pushSession(s: LoggedSession): Promise<boolean> {
  const c = await client();
  if (!c) return false;
  const meta = {
    cid: s.id,
    kind: s.kind,
    title: s.title,
    volumeKg: s.volumeKg,
    goal: s.goal,
    cardio: s.cardio,
    detail: s.exercises,
  };
  const { data, error } = await c.sb
    .from("workout_sessions")
    .upsert(
      {
        id: s.id,
        userId: c.user.id,
        exercisesCount: s.exercises.length,
        exerciseNames: s.exercises.map((e) => e.name),
        durationMinutes: s.durationMin,
        notes: JSON.stringify(meta),
        completedAt: s.completedAt,
      },
      { onConflict: "id", ignoreDuplicates: true }
    )
    .select("id");
  if (error) throw error;

  // First upload only: one row per exercise, readable outside the app too.
  if (data && data.length && s.exercises.length) {
    const rows = s.exercises.map((e) => ({
      sessionId: s.id,
      exerciseId: e.id,
      exerciseName: e.name,
      sets: e.sets.length,
      reps: e.sets.map((x) => (x.weightKg ? `${x.reps}×${x.weightKg}` : `${x.reps}`)).join(" · "),
    }));
    const ex = await c.sb.from("session_exercises").insert(rows);
    if (ex.error) throw ex.error;
  }
  return true;
}

export async function deleteSession(id: string): Promise<void> {
  const c = await client();
  if (!c) return;
  const { error } = await c.sb.from("workout_sessions").delete().eq("id", id).eq("userId", c.user.id);
  if (error) throw error;
}

function parseReps(reps: unknown): { reps: number; weightKg: number }[] {
  return String(reps ?? "")
    .split("·")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [r, w] = p.split("×");
      return { reps: parseInt(r) || 0, weightKg: parseFloat(w) || 0 };
    });
}

function fromRow(row: Row): LoggedSession {
  let meta: Row = {};
  try {
    meta = row.notes ? JSON.parse(String(row.notes)) : {};
  } catch {
    meta = {};
  }
  const detail = Array.isArray(meta.detail) ? (meta.detail as LoggedSession["exercises"]) : null;
  const children = Array.isArray(row.session_exercises) ? (row.session_exercises as Row[]) : [];
  const names = Array.isArray(row.exerciseNames) ? (row.exerciseNames as string[]) : [];
  const exercises: LoggedSession["exercises"] =
    detail ??
    (children.length
      ? children.map((e) => ({ id: String(e.exerciseId), name: String(e.exerciseName), sets: parseReps(e.reps) }))
      : names.map((name, i) => ({ id: `${row.id}-${i}`, name, sets: [] })));
  return {
    id: (meta.cid as string) || String(row.id),
    kind: meta.kind === "cardio" ? "cardio" : "strength",
    title: (meta.title as string) || names.slice(0, 2).join(", ") || "Workout",
    completedAt: utc(row.completedAt),
    durationMin: Number(row.durationMinutes) || 0,
    exercises,
    volumeKg:
      Number(meta.volumeKg) ||
      exercises.reduce((v, e) => v + e.sets.reduce((s, x) => s + x.reps * x.weightKg, 0), 0),
    goal: meta.goal as LoggedSession["goal"],
    cardio: meta.cardio as LoggedSession["cardio"],
    synced: true,
  };
}

export async function pullSessions(limit = 500): Promise<LoggedSession[] | null> {
  const c = await client();
  if (!c) return null;
  const { data, error } = await c.sb
    .from("workout_sessions")
    .select("*, session_exercises(*)")
    .eq("userId", c.user.id)
    .order("completedAt", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as Row[]).map(fromRow);
}

// ── Favorites ──────────────────────────────────────────────

export async function pullFavorites(): Promise<FavoriteExercise[] | null> {
  const c = await client();
  if (!c) return null;
  const { data, error } = await c.sb.from("favorite_exercises").select("exerciseId, exerciseName, bodyPart").eq("userId", c.user.id);
  if (error) throw error;
  return (data as Row[])
    .filter((f) => !String(f.exerciseId).startsWith("exr_")) // ids from WorkoutNow v1's old exercise API, not in today's catalog
    .map((f) => ({ id: String(f.exerciseId), name: String(f.exerciseName), focus: (f.bodyPart as string) || undefined }));
}

export async function setFavorite(f: FavoriteExercise, on: boolean): Promise<void> {
  const c = await client();
  if (!c) return;
  if (on) {
    const { error } = await c.sb
      .from("favorite_exercises")
      .upsert(
        { userId: c.user.id, exerciseId: f.id, exerciseName: f.name, bodyPart: f.focus ?? null },
        { onConflict: "userId,exerciseId", ignoreDuplicates: true }
      );
    if (error) throw error;
  } else {
    const { error } = await c.sb.from("favorite_exercises").delete().eq("userId", c.user.id).eq("exerciseId", f.id);
    if (error) throw error;
  }
}

// ── Profile ────────────────────────────────────────────────

export interface CloudProfile {
  fitnessGoal: string | null;
  weightKg: number | null;
  heightCm: number | null;
}

export async function pullProfile(): Promise<CloudProfile | null> {
  const c = await client();
  if (!c) return null;
  const { data, error } = await c.sb.from("users").select("fitnessGoal, weightKg, heightCm").eq("id", c.user.id).maybeSingle();
  if (error) throw error;
  return (data as CloudProfile) ?? null;
}

export async function pushProfile(p: CloudProfile): Promise<void> {
  const c = await client();
  if (!c) return;
  const { error } = await c.sb.from("users").update(p).eq("id", c.user.id);
  if (error) throw error;
}
