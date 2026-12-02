import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { jsonb, pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import type { ProfileData } from "./types";

export const classroomProfiles = pgTable("classroom_profiles", {
  id: text("id").primaryKey(),
  nickname: text("nickname").notNull().unique(),
  pinSalt: text("pin_salt").notNull(),
  pinHash: text("pin_hash").notNull(),
  profile: jsonb("profile").notNull().$type<ProfileData>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const classroomSessions = pgTable("classroom_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  profileId: text("profile_id").notNull(),
  role: text("role").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const classroomPinAttempts = pgTable("classroom_pin_attempts", {
  nickname: text("nickname").primaryKey(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});

export const classroomQuestions = pgTable("classroom_questions", {
  id: text("id").primaryKey(),
  position: integer("position").notNull(),
  lab: text("lab").notNull(),
  text: text("text").notNull(),
  options: jsonb("options").notNull().$type<string[]>(),
  answer: integer("answer").notNull(),
});

const schema = { classroomProfiles, classroomSessions, classroomPinAttempts, classroomQuestions };

// Krijon tabelat vetë (nuk ka migrime): punon si me Postgres të jashtëm ashtu edhe me bazën e brendshme.
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS classroom_profiles (
  id text PRIMARY KEY,
  nickname text NOT NULL UNIQUE,
  pin_salt text NOT NULL,
  pin_hash text NOT NULL,
  profile jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS classroom_sessions (
  token_hash text PRIMARY KEY,
  profile_id text NOT NULL,
  role text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS classroom_pin_attempts (
  nickname text PRIMARY KEY,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz
);
CREATE TABLE IF NOT EXISTS classroom_questions (
  id text PRIMARY KEY,
  position integer NOT NULL,
  lab text NOT NULL,
  text text NOT NULL,
  options jsonb NOT NULL,
  answer integer NOT NULL
);`;

type Db = NodePgDatabase<typeof schema>;

async function connect(): Promise<Db> {
  const url = process.env["DATABASE_URL"];
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    await pool.query(SCHEMA_SQL);
    return drizzlePg(pool, { schema });
  }
  // Pa DATABASE_URL: Postgres i brendshëm (PGlite), i ruajtur në dosjen data/pglite.
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env["PGLITE_DIR"] ?? "./data/pglite";
  if (!dir.startsWith("memory://")) {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(dir, { recursive: true });
  }
  const client = new PGlite(dir);
  await client.exec(SCHEMA_SQL);
  return drizzleLite(client, { schema }) as unknown as Db;
}

const globalForDb = globalThis as typeof globalThis & { classroomDb?: Promise<Db> };
export const db: Db = await (globalForDb.classroomDb ??= connect());
