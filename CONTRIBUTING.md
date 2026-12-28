# Contributing

Anyone in SESA can help, and first pull requests are welcome.

1. Pick an open issue that nobody has, and assign it to yourself. If you can't, comment and we'll assign you. Ones labelled `good first issue` are small. [docs/phase-1.md](docs/phase-1.md) shows how it all fits together.
2. Get the site running with the steps in the [README](README.md).
3. Make a branch, e.g. `me-too-button`.
4. Before you push, run:

   ```bash
   npm run format
   npm run lint
   npm run typecheck
   npm test
   ```

5. Open a pull request. Say what changed, write `Closes #12` with your issue number, and add a screenshot if it's visual. Jack reviews everything before it merges.

If you haven't touched something in two weeks, it goes back on the list. No hard feelings.

## Changing the database

- Add a new file with `npx supabase migration new <name>`. Never edit one that's already merged.
- New tables are closed to everyone until you open them. Turn on row level security, then `grant` only what's needed and add a policy. The first migration has examples.
- Add a test in `tests/` for who can and can't use it.

## Protecting anonymity

These will hold up a pull request:

- Showing, returning or logging anything that links a question to the person who asked it. That includes Discord messages and error logs.
- Using the service role key anywhere except server code that has no other option.
- Real names, UPIs or emails in the repo, including in tests and screenshots.
