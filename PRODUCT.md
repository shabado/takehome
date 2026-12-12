# Product Notes

## User problem

Learners enrolled in several courses lose track of where they left off, so courses stall part-way
through. This MVP tests whether a dedicated "my progress" view (what's in progress, how far along,
when they last touched it) brings learners back, before investing in a full platform feature.

## MVP scope

- API: `GET /api/learners/:learnerId/progress` returns the learner's in-progress courses, newest
  activity first, with completion %, last activity, a 30-day stale flag and assessment state
- Validation: 400 for malformed learner IDs (strict digits only), 404 for unknown learners
- UI: course list with loading, error and empty states; demo learner picker
- Analytics: `course_progress_viewed` event on each successful list load
- Tests: backend unit + API tests; frontend component + page tests; CI on push

## Extra business rule

**Assessment and retake state.**

- **What it does:** a course can have an assessment (`passMark`, `maxAttempts`, `attemptsTaken`,
  `highestMark`). The API derives a state, `pending`, `retake_available`, `out_of_attempts` or
  `passed`, plus `attemptsRemaining`, and returns the pass mark and best score. Raw attempt counts
  aren't exposed: the derived value is what the UI needs.
- **Why it matters:** a learner who failed an assessment may not know they can retake it, or what
  score they need, so the list tells them their next step ("Retake available, 2 attempts left").
  For an admin, `out_of_attempts` identifies learners who are stuck and can't progress without
  intervention. Combined with the stale flag, it highlights the strongest re-engagement case: a
  failed assessment, retakes left, and no recent activity (the compliance course for learner 1).
- **How it's tested:** unit tests for every state and edge (unlimited attempts, pass mark 0,
  passing on the final attempt, attempts over the max); API tests per state; frontend tests per label.
- **Demo:** learner 1 (pending, retake available + stale), learner 2 (out of attempts).

## Analytics

**Event:** `course_progress_viewed` with `{ learnerId }`, logged as one JSON line to the API's
stdout through a replaceable `Analytics` interface.

I chose to have analytics in the back end, firing after a successful response. There is an argument
this would be better placed in the front end, although in an ideal world we would have both:

- **Back-end analytics** don't tell us what the user actually saw, only that the request was successful.
  - The response could fail to render, the user could close the tab before it loads, or the request
    could come from something other than a person looking at the page (a retry, a prefetch, a script).
  - It can't see interactions at all: which course a learner clicked, whether they scrolled, how long
    they stayed. Those only happen in the browser.
  - On the plus side, it's reliable and trusted: it runs on our server, can't be blocked or
    tampered with, and only counts requests that actually succeeded.
- **Front-end analytics** can be blocked by ad blockers.
  - Ad blockers and privacy tools commonly block known analytics scripts and endpoints, so some
    events never arrive and the data under-counts, in ways that vary by audience.
  - Events can also be lost if the user leaves the page before they're sent, and they come from the
    client, so they can be faked.
  - On the plus side, it's the only place that knows what the user actually saw and did: the list
    rendered, a course was clicked, a retake was started.

In an ideal world we'd use both: the back end for reliable counts of successful loads, and the front
end for what the learner actually saw and did (for example a `course_selected` event).

I chose the back end as it's my more familiar area.

**How it behaves:** the event only fires after the response is sent, so errors (400/404) are never
counted. `track` is async and fire-and-forget: it isn't awaited, and failures are caught and logged
at the call site, so analytics can never break or slow the response.

## What I intentionally cut

| Cut | Why |
|-----|-----|
| Real auth / identity from a token | Optional in the spec. The picker stands in for the signed-in session so every state is demoable; in production identity comes from a verified token or session, not the URL |
| Database (Postgres) | In-memory seed behind an async repository interface, so a database can be swapped in without touching the service. Adding one properly means handling time zones (`timestamptz`), which isn't worth it in the time box |
| Lesson-level assessments | Assumed course-level to keep the rule small; see Assumptions |
| Frontend `course_selected` event | The cards aren't clickable yet, so there's nothing to track. The success metric doesn't need it: `course_progress_viewed` says who saw the page, and resumption comes from existing course activity data. A click event would add a diagnostic (did they act from this page?) once cards link to the course |
| Accessibility review | I'm not familiar enough with accessibility to do this properly in the time available. The UI uses basic semantic HTML (a labelled select, lists, status/alert roles), but it hasn't been tested with a screen reader or checked against WCAG |
| Docker | Originally I planned to use Docker for the app, but once I removed Postgres from my spec the gain from this was relatively minor |
| Feature flag | The spec suggests this is a new page, so I decided not to put my `assessment` section behind a flag, but if it was an existing page this would be worthwhile |

## Success metric

- Metric: 7-day course resumption rate after viewing progress
- learners with a course_progress_viewed event who record lesson activity on an in-progress course within 7 days, 
  compared against a control group without the view
- What "good" looks like in the first 30 days: Users who view the `In Progress` screen have a measurable uplift
  in re-engaging with courses in progress.

## Design approach

I chose to abstract both analytics and the data layer, with async calls to mirror the real world
and to allow them to be replaced if needed:

- **Data:** the service depends on an `EnrollmentRepository` interface with async methods. Today it's
  backed by the in-memory seed; a database-backed version could be passed in without changing the
  service or routes.
- **Analytics:** the route depends on an `Analytics` interface whose `track` returns a promise.
  Today it logs to the console (and is a no-op in tests); a real analytics client could be passed in
  the same way.

Both are wired up in one place (`createApp`), and tests pass in their own implementations.

## Assumptions

| Topic | Choice | Reasoning |
|-------|--------|-----------|
| Persistence | In-memory seed behind an async `EnrollmentRepository` | Keeps the slice small; the async interface means a real database is a drop-in change |
| Auth | Demo learner picker; no real auth | A plain identity header is forgeable. Real auth means a verified token or session (or a trusted gateway). The check goes before the lookup: no identity → 401, wrong learner → 403 |
| Learner existence | Derived from enrollments (`learnerExists`) | A shortcut to return 404 for unknown learners. Properly, a learner/identity service owns existence; if a learner can authenticate, they exist, even with no enrollments |
| Completion % | Lessons completed / total, rounded | Starter/tests formula |
| Assessments | Course-level, optional per course | In reality assessments could be lesson-level, or both. Lesson-level would mean a quiz lesson is only complete when passed and the course state rolls up from its assessments. Which applies depends on how customers author courses, and would shape the final solution |
| What "complete" means | Not decided: `passed` is a separate state | We don't know whether completing a course requires passing its assessment, so the API reports both independently |
| Analytics | Backend, after a successful response; fire-and-forget; JSON to stdout via a replaceable `Analytics` interface | See [Analytics](#analytics). The event carries only `learnerId`, which keeps privacy simple |
| Time zones | UTC in the API; UI shows elapsed time ("N days ago") | Elapsed 24-hour periods don't depend on the viewer's time zone. Calendar words like "yesterday" would need the viewer's local midnight, so they're avoided |
| API extras | `isStale` and `assessment` fields | `isStale` is required by the tests; `assessment` carries the extra rule and is omitted for courses without one |
| Contracts | Frontend types copied by hand from the backend | Fine for one repo; in a wider app I'd use a shared package or generate types from OpenAPI, and validate at the fetch boundary, since API enums should be treated as open (the UI already falls back on an unknown assessment state) |

## What I'd build next

- Real identity: a "my progress" endpoint driven by the token, with 401/403 checks. The existing /learners/:id route would then
  serve admin and manager views of other learners' courses, behind role-based permissions.
- A way on interacting with the courses in the list, and `course_selected` analytics to enable tracking on the metric mentioned
  above, possibly a "Course Details" page with links to restart, retake assessments etc.
- Add feature flag functionality so we can check how different versions of the page drive engagement.
- Persistence in Postgres, Docker.
