import type { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { addAccount, addPerson, as, createDb } from "./db";

let db: PGlite;
let mia: string, tom: string, aria: string, james: string, exec: string, admin: string;

beforeEach(async () => {
  db = await createDb();
  mia = await addPerson(db, { upi: "mkim123", name: "Mia K.", role: "mentee" });
  tom = await addPerson(db, { upi: "tlee456", name: "Tom L.", role: "mentee" });
  aria = await addPerson(db, { upi: "atan789", name: "Aria T.", role: "mentor" });
  james = await addPerson(db, { upi: "jrob321", name: "James R.", role: "mentor" });
  exec = await addPerson(db, { upi: "exec001", name: "Exec E.", role: "exec" });
  admin = await addPerson(db, { upi: "admn001", name: "Admin A.", role: "exec", canReveal: true });
});

async function ask(user: string, anonymous: boolean | null = true) {
  const [row] = await as<{ id: string }>(
    db,
    user,
    `select post_question('How do pointers work?', '', 'courses', $1) as id`,
    [anonymous],
  );
  return row.id;
}

const denied = /permission denied/;

describe("anonymity", () => {
  it("never shows other people who asked", async () => {
    await ask(mia);
    for (const user of [tom, aria, exec, admin]) {
      const rows = await as(db, user, `select * from question_feed`);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ shown_name: null, is_mine: false });
      expect(JSON.stringify(rows)).not.toMatch(/mia|mkim/i);
    }
  });

  it("keeps the tables behind it closed to everyone, admins included", async () => {
    await ask(mia);
    for (const user of [null, mia, aria, exec, admin]) {
      for (const table of ["question_authors", "questions", "me_toos"]) {
        await expect(as(db, user, `select * from ${table}`)).rejects.toThrow(denied);
      }
    }
  });

  it("lets the asker find their own questions", async () => {
    await ask(mia);
    const [row] = await as(db, mia, `select is_mine from question_feed`);
    expect(row.is_mine).toBe(true);
  });

  it("shows a name only when the asker clearly says so", async () => {
    await ask(mia, null);
    await ask(tom, false);
    const rows = await as(db, aria, `select shown_name from question_feed order by shown_name`);
    expect(rows.map((r) => r.shown_name)).toEqual(["Tom L.", null]);
  });

  it("lets a named admin look up an asker, and logs it", async () => {
    const id = await ask(mia);
    const sql = `select * from reveal_question_author($1, $2)`;
    const [who] = await as(db, admin, sql, [id, "Wellbeing concern raised by a mentor"]);
    expect(who.email).toBe("mkim123@aucklanduni.ac.nz");
    const log = await as(db, exec, `select admin_name, question_id from author_lookups`);
    expect(log).toEqual([{ admin_name: "Admin A.", question_id: id }]);
  });

  it("refuses a lookup without a reason, or from anyone else", async () => {
    const id = await ask(mia);
    const sql = `select * from reveal_question_author($1, $2)`;
    await expect(as(db, admin, sql, [id, "nosy"])).rejects.toThrow();
    for (const user of [tom, aria, exec]) {
      await expect(as(db, user, sql, [id, "I would like to know"])).rejects.toThrow(
        "named admins only",
      );
    }
  });

  it("stops exec working around the lookup log", async () => {
    // Making yourself a named admin, or moving someone's row to your own email.
    await expect(as(db, exec, `update members set can_reveal = true`)).rejects.toThrow(denied);
    await expect(as(db, exec, `update members set email = 'x@aucklanduni.ac.nz'`)).rejects.toThrow(
      denied,
    );
    await expect(as(db, exec, `delete from author_lookups`)).rejects.toThrow(denied);
    const touched = await as(
      db,
      exec,
      `update members set active = false where display_name = 'Admin A.' returning id`,
    );
    expect(touched).toHaveLength(0);
  });
});

describe("whitelist", () => {
  const sees = async (user: string | null, method?: string) =>
    (await as(db, user, `select id from question_feed`, [], method)).length;

  beforeEach(() => ask(mia));

  it("shows nothing to people who aren't on the list", async () => {
    const stranger = await addAccount(db, "nope999@aucklanduni.ac.nz");
    expect(await sees(stranger)).toBe(0);
    await expect(ask(stranger)).rejects.toThrow("not a member");
    await expect(sees(null)).rejects.toThrow(denied);
  });

  it("cuts people off when they're made inactive", async () => {
    expect(await sees(tom)).toBe(1);
    await as(db, exec, `update members set active = false where display_name = 'Tom L.'`);
    expect(await sees(tom)).toBe(0);
  });

  it("ignores unconfirmed emails and password sessions", async () => {
    await db.query(
      `insert into members (email, full_name, display_name, role) values ('new123@aucklanduni.ac.nz', 'N', 'N', 'mentee')`,
    );
    expect(await sees(await addAccount(db, "new123@aucklanduni.ac.nz", false))).toBe(0);
    expect(await sees(tom, "password")).toBe(0);
  });

  it("lets people see only their own row, and exec see everyone", async () => {
    expect(await as(db, mia, `select id from members`)).toHaveLength(1);
    expect(await as(db, exec, `select id from members`)).toHaveLength(6);
  });

  it("lets only exec add people", async () => {
    const sql = `insert into members (email, full_name, display_name, role) values ('add111@aucklanduni.ac.nz', 'A B', 'A B.', 'mentee')`;
    await expect(as(db, aria, sql)).rejects.toThrow(/row-level security/);
    await as(db, exec, sql);
    await expect(
      as(
        db,
        exec,
        `insert into members (email, full_name, display_name, role) values ('a@gmail.com', 'A', 'A', 'mentee')`,
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it("blocks sign-ups that aren't on the list", async () => {
    const hook = async (email: string) => {
      const event = JSON.stringify({ user: { email } });
      const { rows } = await db.query<{ r: { error?: unknown } }>(
        `select only_whitelisted_signups($1::jsonb) as r`,
        [event],
      );
      return rows[0].r.error === undefined;
    };
    expect(await hook("MKIM123@aucklanduni.ac.nz")).toBe(true);
    expect(await hook("nope999@aucklanduni.ac.nz")).toBe(false);
  });
});

describe("claims and answers", () => {
  const claim = async (user: string, id: string) =>
    (await as<{ ok: boolean }>(db, user, `select claim_question($1) as ok`, [id]))[0].ok;

  it("gives a claim to one mentor at a time, for 48 hours", async () => {
    const id = await ask(mia);
    expect(await claim(aria, id)).toBe(true);
    expect(await claim(james, id)).toBe(false);
    await db.query(`update questions set claimed_at = now() - interval '49 hours'`);
    const [row] = await as(db, mia, `select is_claimed from question_feed`);
    expect(row.is_claimed).toBe(false);
    expect(await claim(james, id)).toBe(true);
  });

  it("only lets you release your own claim", async () => {
    const id = await ask(mia);
    await claim(aria, id);
    const release = `select release_claim($1) as ok`;
    expect((await as(db, james, release, [id]))[0].ok).toBe(false);
    expect((await as(db, aria, release, [id]))[0].ok).toBe(true);
  });

  it("lets mentors answer but not mentees", async () => {
    const id = await ask(mia);
    const answer = `select answer_question($1, 'Draw boxes and arrows.')`;
    await expect(as(db, tom, answer, [id])).rejects.toThrow("mentors only");
    await expect(claim(tom, id)).rejects.toThrow("mentors only");
    await as(db, aria, answer, [id]);
    expect(await as(db, mia, `select shown_name, body from answers`)).toEqual([
      { shown_name: "Aria T.", body: "Draw boxes and arrows." },
    ]);
    expect(await claim(james, id)).toBe(false);
  });

  it("counts each person's me too once", async () => {
    const id = await ask(mia);
    const toggle = `select toggle_me_too($1) as on`;
    expect((await as(db, tom, toggle, [id]))[0].on).toBe(true);
    await as(db, aria, toggle, [id]);
    expect((await as(db, tom, toggle, [id]))[0].on).toBe(false);
    const [row] = await as(db, tom, `select me_too_count, i_said_me_too from question_feed`);
    expect(row).toEqual({ me_too_count: 1, i_said_me_too: false });
  });
});

describe("pairs, events and Discord", () => {
  it("shows each side of a pair the other's name, and nobody else", async () => {
    await db.query(`insert into pairs (mentor_id, mentee_id)
      select a.id, b.id from members a, members b where a.display_name = 'Aria T.' and b.display_name = 'Mia K.'`);
    const partner = async (u: string) =>
      (await as(db, u, `select partner_name from my_pairs`)).map((r) => r.partner_name);
    expect(await partner(mia)).toEqual(["Aria T."]);
    expect(await partner(aria)).toEqual(["Mia K."]);
    expect(await partner(tom)).toEqual([]);
    expect(await as(db, tom, `select * from pairs`)).toEqual([]);
  });

  it("lets only exec create events, and people RSVP only for themselves", async () => {
    const add = `insert into events (title, starts_at) values ('Mentor mixer', now()) returning id`;
    await expect(as(db, aria, add)).rejects.toThrow(/row-level security/);
    const [event] = await as<{ id: string }>(db, exec, add);
    const rsvp = (name: string) =>
      as(db, mia, `insert into event_rsvps (event_id, member_id) select $1, $2`, [event.id, name]);
    const { rows } = await db.query<{ id: string }>(
      `select id from members where display_name in ('Mia K.', 'Tom L.') order by display_name`,
    );
    await rsvp(rows[0].id);
    await expect(rsvp(rows[1].id)).rejects.toThrow(/row-level security/);
  });

  it("takes the Discord ID from the linked account, not from the browser", async () => {
    await expect(as(db, mia, `update members set discord_id = '1'`)).rejects.toThrow(denied);
    await db.query(`insert into auth.identities values ($1, 'discord', '555')`, [mia]);
    await as(db, mia, `select sync_discord()`);
    const [row] = await as(db, mia, `select discord_id from members`);
    expect(row.discord_id).toBe("555");
  });
});
