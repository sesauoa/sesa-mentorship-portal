import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = join(__dirname, "../supabase/migrations");

// The parts of Supabase our migrations rely on. Default privileges copy
// Supabase's open ones, so the tests prove our migrations close them.
const SUPABASE_STUB = `
  create role anon; create role authenticated;
  create role service_role bypassrls; create role supabase_auth_admin;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, email_confirmed_at timestamptz);
  create table auth.identities (user_id uuid, provider text, provider_id text);
  create function auth.jwt() returns jsonb language sql stable
    as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create function auth.uid() returns uuid language sql stable
    as $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant execute on all functions in schema auth to anon, authenticated;
`;

/** A fresh in-memory Postgres with every migration applied. No Docker needed. */
export async function createDb() {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
  return db;
}

type Person = {
  upi: string;
  name: string;
  role: "mentee" | "mentor" | "exec";
  canReveal?: boolean;
};

/** Puts someone on the whitelist and gives them an account. */
export async function addPerson(db: PGlite, p: Person) {
  const email = `${p.upi}@aucklanduni.ac.nz`;
  await db.query(
    `insert into members (email, full_name, display_name, role, can_reveal) values ($1, $2, $2, $3, $4)`,
    [email, p.name, p.role, p.canReveal ?? false],
  );
  return addAccount(db, email);
}

export async function addAccount(db: PGlite, email: string, confirmed = true) {
  const { rows } = await db.query<{ id: string }>(
    `insert into auth.users (email, email_confirmed_at) values ($1, $2) returning id`,
    [email, confirmed ? new Date() : null],
  );
  return rows[0].id;
}

/** Runs one query exactly as the browser would for this signed-in user. */
export async function as<T = Record<string, unknown>>(
  db: PGlite,
  userId: string | null,
  sql: string,
  params: unknown[] = [],
  method = "otp",
): Promise<T[]> {
  return db.transaction(async (tx) => {
    const claims = userId ? JSON.stringify({ sub: userId, amr: [{ method }] }) : "";
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [claims]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}
