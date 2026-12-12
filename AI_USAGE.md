# AI Usage

<!-- DRAFT written by Claude from the session history. Rewrite in your own voice, check every
     claim, and fill in the ownership statement yourself before submitting. -->

## Tools used

- **Claude Code** (desktop app), used throughout for discussion, scaffolding, tests and implementation.

I used it as a pair: talking through design and trade-offs first, then either writing the code
myself or asking it to make a specific, scoped change that I reviewed.

## What AI helped with

| Area | How AI was used | My involvement |
|------|-----------------|----------------|
| Requirements | Ran `npm test`, summarised the failing tests and spec into requirements | Decided scope and what to defer (database, auth, the excluded spec rules) |
| Repository layer | Scaffolded the `EnrollmentRepository` interface, constructor injection via `createApp(deps)`, and the repository unit tests | Asked for the abstraction; implemented `learnerExists` and the find/sort logic; named the method; wrote the comment on the `learnerExists` shortcut |
| Dates | Explained why string comparison of ISO dates breaks (offsets, precision) and wrote a test proving it | Chose `getTime()` comparison and to defer Postgres/`timestamptz` as a documented decision |
| Validation | Added the strict `/^\d+$/` learner ID check and malformed-ID tests | Asked for it after questioning `Number()` parsing |
| Extra business rule | Implemented `deriveAssessmentProgress`, types and unit/API tests | Came up with the assessment/retake rule; chose the response fields and states (see below) |
| Analytics | Implemented the `Analytics` interface, console/no-op implementations and tests | Chose backend, fire-and-forget, async `track` with the catch at the call site, and a single `learnerId` property |
| Frontend | Implemented loading/error/empty states, `CourseCard`, `AssessmentStatus`, `LearnerPicker`, and the Vitest + Testing Library tests | Set the structure and steps; chose the `<dl>` layout, the picker, and how last activity is shown |
| Tooling | `tsconfig.build.json` (fixing `npm start`), GitHub Actions CI, commit history clean-up | Decided what to keep (see below) |

## What I rejected or rewrote

- **"Completed means passed."** The AI wrote a comment assuming this and returned no assessment for
  passed courses. We don't know what "complete" means in this domain, so I had it add an explicit
  `passed` state and leave the definition as an open question.
- **Hiding assessment details.** The first version hid the pass mark and best score. I wanted them
  returned because they're useful to the learner, but returned only the derived `attemptsRemaining`
  rather than raw `maxAttempts`/`attemptsTaken`.
- **Business rule ideas.** The first suggestions were the spec's own examples presented as new ideas.
  I pushed back and chose my own rule.
- **Over-engineered analytics.** The first version had a client, a wrapper class, an events array and a
  flush helper. I cut it to one interface. When that simplification quietly removed the error
  safety I'd asked for, I made `track` return `Promise<void>` and put the `.catch` at the call site.
  I also dropped an unused `type: 'analytics'` tag and trimmed the event to just `learnerId`.
- **Unrequested UI changes.** When tidying the course cards, the AI added things we hadn't agreed
  (a hover tooltip, "today"/"yesterday" wording). The calendar wording was wrong near midnight because
  it was counting elapsed 24-hour periods. I removed the tooltip and kept elapsed-time wording
  ("1 day ago", "Within the last 24 hours"), tested across time zones.
- **Exhaustive `never` checks.** The AI's first version of the frontend assessment `switch` had no
  default case. I requested an additional `never` check plus a neutral fallback, so an unknown state 
  from a newer API degrades instead of crashing the page.
- **Incorrect suggestions:** Fastify schema validation for an Express app, and a claim that a session
  time zone keeps `now()` consistent. Both were wrong and corrected.

## What I'd do differently without AI

I'd have written fewer tests and spent longer on React specifics I'm less familiar with,
the design decisions would be the same, but the frontend in particular would be thinner and would
have taken signficantly longer.

## Ownership statement

I fully understand everything within the `backend` folder and am comfortable making changes here. I understand the 
abstractions and injections, and why they are where they are.

My experience is heavily backend focused, with FE changes generally driven through Backend-for-frontend services, 
Contentful and a component library. While I chose the structure, I relied heavily on AI to create the components and their CSS. 
I'm confident in the logic such as the learner picker re-fetching, and the assessment switch, and in changing existing components.
Building a new component from scratch would be slower for me without AI; I'd use the existing ones as a pattern.
