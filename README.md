<p align="center">
  <img src="client/public/icon.svg" width="96" alt="keepsake icon">
</p>

<h1 align="center">keepsake</h1>

<p align="center"><i>You've fixed this before. Here's how.</i></p>

---

## 1. About keepsake

Errors come back. The fix usually lives in one person's head or in an old chat thread, so the next person starts from zero.

keepsake is a web app that remembers the fix. I paste an error, an alert or a stack trace, and it tells me if the team has seen it before. If we have, I get the root cause and the steps that fixed it. If we haven't, I save it, and it's there for next time.

It's made for small teams of 2 to 20 people who handle production errors from more than one place. The AI reads the error and explains it. Plain code does the matching, so the same error always lands on the same incident.

## 2. Features

| You do this | You get this |
|---|---|
| Paste an error | A summary, likely causes and checks to run, plus any past incident that matches |
| Get an **exact match** | The last root cause and fix steps, and a warning if that fix didn't hold. One click logs it as another occurrence |
| Get a **similar** match | The words that matched and the last fix. Nothing is linked until you confirm |
| Get no match | A new incident with the fields filled in. You can change them before saving |
| Resolve an incident | It asks for the root cause and at least one fix step |
| See a fixed error again | It's marked **Recurred after fix**. Reopen it, and the old fix stays in the history |
| Write a postmortem | A draft made only from recorded facts, which you edit and save |
| Open the dashboard | Open and resolved counts, what recurs most, incidents per service, mean time to first fix |
| Send alerts in by webhook | They land as incidents or occurrences, the same as a pasted error |
| Split an occurrence out | It becomes its own incident, for when two different errors ended up together |

It also works on any screen size, lets you search and filter every incident, and masks passwords, tokens and keys before a log leaves the server. Everyone logs in with an email and a password. Each team has its own workspace and only sees its own incidents.

**What it doesn't do yet**

This is a demo for one team, not a secure store for production logs.

| Limit | What I'd do next |
|---|---|
| keepsake doesn't send email. There's no email check at signup, and a forgotten password is reset by the team owner | Email links for verify and reset |
| One account belongs to one team | Let one account join several teams |
| Meaning search uses a small local model and compares against the team's 500 most recent incidents. On my own set of 16 reworded errors, keywords found 14 and keywords plus meaning found 15. That set is small, so it shows the idea works, not how well | A bigger labelled set, and a vector index for teams with many incidents |
| Secrets are masked with regex and a check for long random strings, so an unusual one can still slip through | A tested secret scanner |
| A split error is told apart by its first 20 stack frames. Two bugs that share all of them still merge | Let people pick the frames that matter |
| The model needs a download of about 25 MB on first run, and its runtime adds about 290 MB to `node_modules`. It runs on one thread and uses about 80 MB of memory, about 12 ms per error | Turn it off with `EMBEDDINGS=off` |

## 3. Technologies used

keepsake is a MERN app: MongoDB, Express, React and Node.js.

| Part | What I used | Why |
|---|---|---|
| Database | MongoDB with Mongoose 9 | Incidents are nested documents: analysis, fixes, events |
| API | Node.js and Express 5 | Routes, then controllers, then services, then models |
| Frontend | React 18, Vite, React Router | Each page has its own URL |
| Styling | Tailwind CSS | No UI library. The two charts are drawn by hand |
| AI | Groq, through `groq-sdk` | Two jobs only: read an error, draft a postmortem |
| Meaning search | `@huggingface/transformers` with all-MiniLM-L6-v2 | Runs on the server, so no extra key and nothing leaves the machine |
| Validation | Zod | Checks request bodies and Groq's replies |
| Safety basics | helmet, cors, express-rate-limit | Safe headers, one allowed origin, limits on AI calls and login tries |
| Tests | Vitest, Supertest, mongodb-memory-server, React Testing Library | Real HTTP calls against a throwaway MongoDB, with Groq mocked |

The model name lives in `.env`, because Groq's list changes often. The default is `openai/gpt-oss-120b`. Groq limits tokens per minute, so long logs are shortened before they're sent. If the limit is hit, keepsake carries on without the AI part.

## 4. Architecture

![The path of an analyze request](docs/images/data-flow.png)

```
pasted log ──► redact secrets ──► normalize ──► fingerprint ──► exact match
                     │
                     └──► Groq ──► keywords ──► text search ──┬─► similar matches
                                  (or words from the error line)      │
                                  local model ──► meaning search ─────┘
```

Some parts worth a look:

- **The fingerprint decides, not the AI** ([fingerprint.js](server/src/utils/fingerprint.js)). It takes the error line and the top three stack frames, swaps ids, dates and addresses for placeholders, and hashes the result. The same error from another pod gives the same hash. Error codes are kept, so `E11000` and `E11001` stay different.
- **Secrets go first** ([redact.js](server/src/utils/redact.js)). Passwords, tokens, cloud and API keys, cookies, webhook URLs, signed links and login details in URLs are masked before anything is sent to Groq or stored. Long random strings are masked too when they sit next to words like key, token or secret.
- **Groq is allowed to fail** ([groq.js](server/src/services/groq.js)). Its reply has to pass a Zod schema. A bad reply gets one retry. After that, or on a timeout, the title and keywords come from the error line and you fill in the rest.
- **Two people can report the same new error at once** ([report.js](server/src/services/report.js)). A unique index lets only one incident through. The other report becomes an occurrence of it.
- **Webhooks use the same save path** ([hook.js](server/src/services/hook.js)). An alert becomes the same report as a pasted error. Groq is only called for an error keepsake hasn't seen. Each team has its own webhook token. A sender that signs its requests instead is checked against that signature.
- **Every query is scoped to a team** ([incident.js](server/src/services/incident.js)). The workspace id comes from the login token, never from the request. The same error in two teams makes two incidents.
- **Splitting teaches the matcher** ([split.js](server/src/services/split.js)). If the split error shares the first three frames with the old incident, keepsake remembers its deeper stack, so the next report of it goes to the new incident.
- **"Recurred" is worked out, not stored** ([recurred.js](server/src/services/recurred.js)). If the error was last seen after the latest fix, that fix didn't hold.

Nothing is saved while you analyze. You pick a path, and the server works out the fingerprint again when you save. It never trusts one sent by the browser.

![The report flow](docs/images/user-flow.png)

**The API**

| Method and path under `/api` | What it does |
|---|---|
| `GET /health` | Is the API up, and is the database connected |
| `POST /signup` | Makes an account. With an invite code it joins that team, without one it starts a new team |
| `POST /login` | Swaps an email and password for a token |
| `GET /me`, `PUT /me/password` | Who you are, and change your password |
| `GET /team` | Your team and its members |
| `POST /team/members/:id/reset`, `DELETE /team/members/:id` | Owner only. Give a member a one-time password, or remove them |
| `POST /team/invite`, `POST /team/hook-token`, `PUT /team/sentry` | Owner only. New invite code, new webhook token, client secret for signed alerts |
| `GET /stats` | Dashboard numbers. `days` can be any whole number from 1 to 90. The default is 14 |
| `POST /incidents/analyze` | Analysis and matches. Saves nothing |
| `POST /incidents` | Saves a new incident, or an occurrence if the fingerprint is known |
| `GET /incidents` | List with `status`, `service`, `severity`, `recurred`, `q` and `page` |
| `GET /incidents/:id` | One incident with its occurrences |
| `PATCH /incidents/:id` | Edit title, service or severity |
| `DELETE /incidents/:id` | Delete it and its occurrences |
| `POST /incidents/:id/occurrences` | Link an error to this incident |
| `PATCH /incidents/:id/resolve` | Record the root cause and fix steps |
| `PATCH /incidents/:id/reopen` | Open it again and keep the old fix |
| `POST /incidents/:id/postmortem` | Draft a postmortem. Saves nothing |
| `PUT /incidents/:id/postmortem` | Save the postmortem |
| `POST /incidents/:id/occurrences/:occurrence/split` | Move one occurrence into a new incident |
| `POST /hooks/:kind` | Takes an alert with the team's webhook token. `kind` is `generic`, `alertmanager` or `sentry` |
| `POST /hooks/sentry/:workspace` | Takes a `sentry` alert signed with the team's client secret |

Every call except `/health`, `/signup`, `/login` and the webhooks needs `Authorization: Bearer <token>`. A token lasts 7 days and stops working when the password changes.

## 5. Setup

You need Node.js 22.22.2 or newer, a MongoDB (local or a free Atlas cluster) and a [Groq API key](https://console.groq.com/keys).

```bash
git clone https://github.com/blabhardwaj/keepsake.git
cd keepsake
npm install
cp server/.env.example server/.env
```

Then fill in `server/.env`:

| Setting | Meaning |
|---|---|
| `MONGODB_URI` | Your Atlas link. Replace `YOUR_PASSWORD` and `YOUR_CLUSTER`. A local MongoDB is `mongodb://127.0.0.1:27017/keepsake` |
| `GROQ_API_KEY` | Your Groq key. With a wrong key the app still runs, without the AI parts |
| `GROQ_MODEL` | Any Groq model that supports JSON mode |
| `CLIENT_ORIGIN` | The one origin allowed to call the API |
| `PORT` | The API's port |
| `AI_RATE_LIMIT` | How many AI requests one person can make in a minute |
| `LOGIN_RATE_LIMIT` | How many signup, login and password tries one person can make in a minute. The default is 10 |
| `SESSION_SECRET` | Signs login tokens. Use 32 or more random characters. If it's empty, everyone is logged out when the server restarts |
| `FINGERPRINT_FRAMES` | How many stack frames the fingerprint reads, from 1 to 10. The default is 3. Changing it changes every new hash |
| `EMBEDDINGS` | `on` or `off` for meaning search. When it's on, incidents saved without it are filled in after the server starts |
| `CLIENT_DIST` | Optional. A folder with the built client. When it's set, the API serves the app too. The Docker image sets it |

## 6. Run it

```bash
npm run seed   # optional: adds five sample incidents
npm run dev
```

Open http://localhost:5173 and create an account. The first team made takes any incidents already in the database, including the seeded ones. To try it, paste [samples/mongodb-refused.txt](samples/mongodb-refused.txt) with a different IP address or request id. It should still find the same incident.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API on port 5000 and the app on port 5173 |
| `npm run seed` | Adds the sample incidents, only if the database is empty |
| `npm test` | Runs the server and client tests. The first run downloads a MongoDB binary |
| `npm run lint` | ESLint and Prettier |
| `npm run build` | Builds the client |

To send errors in without pasting, make a webhook token on the Team page and point a webhook at `/api/hooks/generic`, `/api/hooks/alertmanager` or `/api/hooks/sentry`. For a sender that signs its requests, use the signed URL on the Team page and save its client secret there. A known error only adds an occurrence and doesn't call Groq. Resolved alerts are skipped.

```bash
curl -X POST http://localhost:5000/api/hooks/generic \
  -H "Content-Type: application/json" \
  -H "X-Keepsake-Token: YOUR_WEBHOOK_TOKEN" \
  -d '{"log": "Error: payment gateway timed out after 30s", "environment": "staging"}'
```

**With Docker**

One image holds the API, the built app and the meaning search model, so nothing is downloaded when it starts. It's sized for a small VM like a Google Cloud e2-micro (1 GB of memory): the Node heap is capped at 256 MB and the container at 450 MB. Running, it uses about 50 MB, and about 170 MB once the model has loaded.

```bash
docker compose up -d --build
```

It reads `server/.env` and serves everything on port 5000. On a server, skip the build. Every push to `main` runs lint, tests and the build on GitHub, then builds the image and publishes it as `ghcr.io/blabhardwaj/keepsake`. The server only pulls it:

```bash
docker compose pull && docker compose up -d
```

On an e2-micro, use MongoDB Atlas. If you'd rather run MongoDB next to it, add `--profile localdb` and set `MONGODB_URI=mongodb://mongo:27017/keepsake`. MongoDB then gets a small cache, but both together are tight on 1 GB.

The bugs I hit while building it are in [docs/BUGLOG.md](docs/BUGLOG.md), with the cause and the fix for each one.

## 7. Screenshots

<p align="center"><img src="docs/images/dashboard.png" width="760" alt="The keepsake dashboard"></p>

<table>
  <tr>
    <td align="center"><img src="docs/images/report.png" width="380" alt="Reporting a MongoDB error. keepsake shows an exact match with the last recorded fix and the AI analysis"><br><sub>An exact match with the last fix</sub></td>
    <td align="center"><img src="docs/images/similar.png" width="380" alt="A new Redis error with a similar past incident found by keywords and by meaning"><br><sub>A similar match, by words and by meaning</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/incidents.png" width="380" alt="Incident list"><br><sub>All incidents</sub></td>
    <td align="center"><img src="docs/images/incident.png" width="380" alt="Incident that was fixed, came back, was reopened and fixed again"><br><sub>A fix that didn't hold, reopened and fixed again</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/split.png" width="380" alt="Incident page with an occurrence split out into its own incident"><br><sub>An occurrence split out</sub></td>
    <td align="center"><img src="docs/images/postmortem.png" width="380" alt="Postmortem editor with the saved postmortem"><br><sub>A saved postmortem</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/team.png" width="380" alt="Team page with members, invite code and webhook settings"><br><sub>The team page</sub></td>
    <td align="center"><img src="docs/images/login.png" width="380" alt="Login screen"><br><sub>Logging in</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/images/phone.png" width="170" alt="Incident page on a phone"><br><sub>On a phone</sub></td>
  </tr>
</table>

These use a sample team I made for this: four people and about 30 incidents over the last month. The sample data isn't in the repo. The two report screenshots are from real Groq runs. The exact match comes from the fingerprint, not the AI, and it warns that the last fix didn't hold. In the similar match, the purple tag is the meaning search.

## 8. AI development experience: how I used CodeZero

I used CodeZero in VS Code with Codex as the agent. I added the repo, and CodeZero indexed all 99 files. After that I gave it work in two ways. For quick questions I used the chat, like asking it to trace a feature from the page to the server. For bigger jobs I made a work item with a few tasks and pressed Run all. It worked through the tasks one at a time and recorded what `npm test` and `npm run lint` said before marking each one done. For anything with several steps it first wrote a plan and listed the commands it wanted to run, and I approved them.

What worked well:

- It read the code before writing anything. In Task 1 it found two things in the routes worth testing that I'd missed, and in Task 4 it noticed a retry test already existed, so I only asked for what was missing.
- It reproduced bugs with tests that failed first, so I could see the bug before the fix.
- Short tasks with one clear goal went better than long prompts. When the result wasn't enough, a narrower follow-up prompt fixed it.

What didn't go well:

- A typo in one of my prompts made it put tests in `server/test` instead of `server/tests` and change the test config to match. I moved them back by hand.
- Run all stopped twice because Prettier flagged files it had just written. It can only run the commands I approved, and the Prettier write command wasn't one of them, so I formatted the files myself and ran the task again.
- "Name all features" in the Functions view failed on Windows with `spawn EINVAL`. The chat still worked, so I traced the feature there instead.
- The graph for `groq.js` got its imports and dependents right but showed 0 symbols.
- It stopped for a planning step without asking me first, and only went on after I typed that it could plan. Once it also couldn't resume the earlier chat and started a fresh one.
- Early on, the agent read my private notes in the folder above the repo. I added settings to keep it inside the repo.

How the interface felt:

- Everything sits in one panel with five tabs: Git Tree, Chat, Functions, Tasks and Graph. I didn't have to leave VS Code.
- The Tasks panel was the clearest part. It shows the plan, the exact commands the plan allows and who approved them, so I always knew what the agent was allowed to run.
- The chat shows the time, tokens and tool count under every reply, so I could see what each reply cost. Its steps are folded into rows like "Ran 4 commands", but a folded command only shows `pwsh.exe -C…`, so I had to open each one to see what it actually ran.
- The Git Tree was easy to read. The branch, the unpushed commits and a Push button with a count were all in one place.
- The Graph in the Files view was hard to use. With about 77 files the labels overlap in the middle, so it's hard to follow one file's links.
- In Functions, the `spawn EINVAL` error showed as one small line of red text above the "Name all 15 features" button, with no hint about what to do next. The button stayed there, so it looked like it might still work.

I checked its work myself. I read the assertions, ran the app by hand for the Groq fallback and the Back fix, and in Task 2 I broke the fingerprint code on purpose to make sure the tests would catch it.

## 9. Tasks I used CodeZero for

### Task 1. Check the API

I asked CodeZero to check the API table against the Express routes and make a test checklist. All 13 routes matched. It found two things worth testing. Health still returns `200` when MongoDB is down, and stats takes any whole number from `1` to `90`. I'd only listed `14` and `90` in the README, so I updated the API table to say 1 to 90.

Proof: [20c53db](https://github.com/blabhardwaj/keepsake/commit/20c53db63820ccdf88539c197e2632528ccaeb4578ae32ec4c0a28910f4b95fc)

### Task 2. Test redaction and fingerprints

I asked CodeZero to read the redaction and fingerprint code and list what was worth testing before writing anything. It added 25 tests. The same error still gets the same hash when the timestamp, request ID, IP or pod changes. Different MongoDB and HTTP error codes give different hashes. The tests also check empty input and a 20,000-character line.

CodeZero's first run passed all 27 tests (25 unit tests + 2 old smoke tests), and lint was clean.

I reviewed the assertions. I found two missing cases and had CodeZero add them:

1. In redact.test.js, use one log line with both a password and a bearer token. Check that both are masked, the rest of the line stays intact, and redacting it again gives the same result.
2. In fingerprint.test.js, use the same error from two pods with different base names, like api and worker. Check that the generated suffixes are normalized, the base names are preserved, and the hashes differ.

Then I removed the pod suffix rule from `fingerprint.js` by hand to check that the tests would catch it. Six tests failed. I restored the file with Git, ran the tests again and all 29 passed.

Proof: [51a8df2](https://github.com/blabhardwaj/keepsake/commit/51a8df2697336de5e0c0eada0a81276283fc389340503b8ad74dec27e1ae5943)

### Task 3. Test the whole API

I turned the checklist from Task 1 into four tasks in CodeZero. They covered the system routes, analysis and reports, incident management, and recurrence and postmortems. I pressed Run all. CodeZero worked through the tasks one at a time with Codex and recorded the output of `npm test` and `npm run lint` before marking each task done.

The tests call the real Express routes with Supertest. They use a throwaway MongoDB and mock Groq. I wanted to check that analyzing a log saves nothing, that two people reporting the same new error at once get one incident with two occurrences, and that reopening an incident keeps the old fix. The tests also check that a draft postmortem stays out of the database until I save it.

CodeZero stopped on the third task because Prettier flagged two test files. I ran Prettier on both files myself and ran lint. Then I ran the third task again in CodeZero. Both checks passed, so I ran the last task on its own.

The suite went from 29 tests to 102. All 102 passed, and lint was clean.

Proof: [7ad0f51](https://github.com/blabhardwaj/keepsake/commit/7ad0f5158458f752720e6c1dc25ad703eb12df466df58baf180d1a32bca1297e)

### Task 4. Test what happens when Groq fails

I wanted to know what keepsake does when Groq is down or sends back something it can't use. I first tried the Functions view in CodeZero to follow the analyze feature, but naming the features failed on Windows with `spawn EINVAL`. So I asked in the chat instead. CodeZero traced analyze from the Report page to `groq.js` in 8 steps, with the file for each one. It also pointed out that `analyze.test.js` already had a test for the retry. I checked the trace against `groq.js` myself before going on.

So I asked only for the unit tests that were missing in `groq.test.js`:

1. An invalid reply, then a valid one. Groq is called twice and the result is used.
2. Two invalid replies. Groq is called twice and keepsake falls back.
3. A 429 from Groq. Groq is called once and keepsake falls back.

104 server tests and 1 client test passed, and lint was clean.
Then I checked it by hand. I started the app with a wrong Groq key and pasted the MongoDB sample. The server logged a 401 from Groq but still returned `200`. The page showed the yellow "AI analysis unavailable" banner and still found the exact match, with the warning that the last fix didn't hold.

Proof: [64aa61e](https://github.com/blabhardwaj/keepsake/commit/64aa61e57eb82a42b319f10fd219970fbdce4d72d3748c1d8cc5fc25bf5896d6)

### Task 5. Find and fix bugs

I asked CodeZero to look for bugs in four places: duplicate reports, search with odd characters, very long logs, and going back after saving. For each one I wanted the steps to reproduce it, what should happen, and the file it thought caused it. It reproduced five bugs through the API with a throwaway MongoDB and mock Groq, and through React Router tests.

Two were about very long logs. A line over 1,000 characters can merge two different errors into one incident, and redaction can push the error line past the 20,000 character limit. I logged them in the [bug log](docs/BUGLOG.md) and fixed them later. The hash now uses the whole line, and the cut keeps the end of the log.

I had CodeZero fix the other three, with a test for each that failed before the fix:

1. Back after saving opened a blank report form. Now it goes back to the list with its filters.
2. Pressing Back during a slow save pulled me into the incident once the save finished. Now it stays where I went.
3. Searching for `!!!` or `C++` listed every incident. Now a search with nothing left to search returns no results.

That meant `C++` found nothing, even when an incident had it in the title. I fixed that by hand for `C++` and had CodeZero confirm it with a test. A fix for one word wasn't enough, so I asked CodeZero to make it work for any term the search drops, like `C#`. It stopped for a planning step first. Run all then stopped again on Prettier, like in Task 3. Once the two files were formatted, all 110 tests passed and lint was clean. I also checked Back by hand in the browser.

Proof: [7f0005b](https://github.com/blabhardwaj/keepsake/commit/7f0005b63ce962e1e11e49c1045a85a1d87fa0a7dfc4c00114c199e6fd633f41)

---

<p align="center">Made by Nishant Bhardwaj</p>
