# Phase 1: what's done and what's left

Phase 1 is a small web portal plus a Discord bot. The aim is to have it ready for launch night, around 19 March 2027 (date to be confirmed).

## Done

- Sign in with a code sent to your UoA email, only if you're on the list
- Database for everything in Phase 1, with access rules and tests
- Ask a question, anonymously by default, and browse, filter and read questions
- Home page showing your mentor or mentee
- Link your Discord account (still to be tested against real Discord)

## Left

### Exec project: answering questions

The other half of the main feature, best shared between 2–4 people. It has to work before launch, so each ticket needs an owner by mid-February and should be merged by the end of February.

| Ticket                               | Size   | Where to start                                                                                                               |
| ------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Mentors answer a question            | Medium | `answer_question` is ready. Add a form to the question page for mentors.                                                     |
| Mentors claim and release a question | Medium | `claim_question` and `release_claim` are ready. Add the buttons to the question page. Claims already run out after 48 hours. |
| "Me too" button (good first issue)   | Small  | `toggle_me_too` is ready. Add the button to `question-row.tsx` and the question page.                                        |
| Flag a question for an admin         | Medium | The biggest one. Needs a new table with access rules and tests, plus a "Flag" button for mentors.                            |
| Look up who asked                    | Medium | A page for named admins using `reveal_question_author`, plus the log.                                                        |

Asking a question already works from start to finish, so copy how `src/app/(portal)/ask` does it.

### Discord bot

| Ticket                                  | Size   | Where to start                                                                                             |
| --------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| Bot skeleton                            | Medium | **Jack is doing this one.** Hosting, a test server and one working command. Everything below waits for it. |
| Ping new questions, with a Claim button | Medium | Never put the asker's details in a message.                                                                |
| Remind mentors after 24 hours           | Small  | Questions nobody has claimed or answered.                                                                  |
| Pair channels                           | Medium | Save the channel in `pairs.discord_channel_id`.                                                            |
| Fortnightly "Met up?"                   | Medium | Save replies in `check_ins`.                                                                               |

### Portal

| Ticket                                                | Size  | Where to start                                                                      |
| ----------------------------------------------------- | ----- | ----------------------------------------------------------------------------------- |
| Mobile menu (good first issue)                        | Small | The nav takes up about a third of a phone screen. See `nav.tsx`.                    |
| Error page and loading states (good first issue)      | Small | Add `error.tsx` and `loading.tsx` to `src/app/(portal)`.                            |
| Better empty states (good first issue)                | Small | For example, "My questions" when you haven't asked anything.                        |
| Suggest similar answered questions (good first issue) | Small | Show them while someone types a question.                                           |
| Events list with RSVP                                 | Small | The `events` and `event_rsvps` tables are ready. Build `/events`.                   |
| CSV whitelist import                                  | Small | An exec-only page that adds rows to `members`. Show what will change before saving. |
| Set up pairs                                          | Small | An exec-only page for the `pairs` table.                                            |
| Delete everyone's data at year end                    | Small | One script, tested, with clear steps in the README.                                 |

### Content, no coding needed

| Ticket                                 | Size  | Where to start                            |
| -------------------------------------- | ----- | ----------------------------------------- |
| Mentee and mentor guides               | Small | Replaces the text in `/guide`.            |
| FAQs                                   | Small | Replaces the text in `/faqs`.             |
| Write 10–15 real second-year questions | Small | So the board isn't empty on launch night. |
