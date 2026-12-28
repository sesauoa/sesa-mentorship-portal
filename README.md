# SESA Mentorship Portal

A portal for the SESA mentorship programme at the University of Auckland. Mentees ask questions without their name attached, and any mentor can answer.

**Status:** Phase 1, in progress. Sign-in, the whitelist and posting questions work. See [what's left](docs/phase-1.md).

Want to help? Read the [contributing guide](CONTRIBUTING.md).

## Run it on your machine

You need [Node 22+](https://nodejs.org) and [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running).

```bash
npm install
npx supabase start          # first run downloads a lot, give it a few minutes
cp .env.example .env.local  # then paste in the publishable key it printed
npm run dev
```

Open http://localhost:3000 and sign in as one of the made-up people:

| Username             | Who they are                                   |
| -------------------- | ---------------------------------------------- |
| `mentee1`, `mentee2` | Mentees                                        |
| `mentor1`, `mentor2` | Mentors                                        |
| `exec1`              | Exec: manages the list and events              |
| `admin1`             | Exec who can also look up who asked a question |

No real emails are sent. Your code shows up at http://localhost:54324.

`npm run db:reset` wipes your local database and loads the made-up data again.

### Discord sign-in

You only need this if you're working on Discord features. Make your own test app at https://discord.com/developers, add `http://127.0.0.1:54321/auth/v1/callback` as a redirect, and put its ID and secret in `supabase/.env`:

```
SUPABASE_AUTH_EXTERNAL_DISCORD_CLIENT_ID=
SUPABASE_AUTH_EXTERNAL_DISCORD_SECRET=
```

Then set `auth.external.discord.enabled` to `true` in `supabase/config.jsonc`, restart Supabase, and don't commit that change.

## How it fits together

- **Next.js** for the site, **Supabase** for the database and sign-in, **Vercel** for hosting.
- `src/app/(portal)` has the pages you see once you're signed in. `ask` is the most complete one, so copy how it works.
- `supabase/migrations` is the database, including who is allowed to do what.
- `tests` checks those rules. They run without Docker.

## How anonymity works

The database enforces this, not the pages. A bug in a page can't show a name the database never gave it.

- Who asked a question is stored in its own table, `question_authors`. No signed-in user can read it, exec included.
- Named admins (`can_reveal`) can look up one asker at a time through `reveal_question_author`. It needs a reason, and it writes to a log that can't be edited from the portal.
- `can_reveal` can only be switched on from the Supabase dashboard.

**The limit:** anyone with access to the Supabase dashboard, or the service role key, can read everything without being logged. Keep that to as few people as possible.

## Put it online

1. Create a Supabase project, then run `npx supabase link` and `npx supabase db push`. This doesn't load the made-up people.
2. In the Supabase dashboard, under Authentication:
   - turn on the **Before User Created** hook and point it at `only_whitelisted_signups`
   - turn on **Confirm email** and **manual linking**
   - set the site URL and add `https://<your-site>/auth/callback` as a redirect
   - paste `supabase/templates/code.html` into the **Confirm signup** and **Magic link** emails
   - add Resend as the email sender
   - add the Discord app's ID and secret
3. Import the repo into Vercel and add the three variables from `.env.example`.
4. Add the first exec by hand in the Supabase table editor (`members`).
