# Learner Progress MVP

A "my progress" view: a learner's in-progress courses with completion, last activity, a stale
flag, and assessment/retake state. Express + TypeScript API, React frontend.

- Product decisions, cuts and assumptions: [PRODUCT.md](./PRODUCT.md)
- How AI was used: [AI_USAGE.md](./AI_USAGE.md)

## Run it

Requires **Node.js 20+** (frontend tests need **22.12+**). Ports **3001** and **5173** free.
Run each command from the repo root.

```bash
# terminal 1: API on http://localhost:3001
cd backend && npm install && npm run dev
```

```bash
# terminal 2: UI on http://localhost:5173
cd frontend-react && npm install && npm run dev
```

Open http://localhost:5173.

## Try it

Use **Viewing as (demo)** to switch learners:

| Learner | Shows |
|---------|-------|
| 1 | Three courses: assessment not started, no assessment, retake available + stale |
| 2 | Assessment out of attempts |
| 3 | Empty state: nothing in progress |
| 999 | Error state: learner not found |

**Analytics:** each successful list load logs a `course_progress_viewed` JSON line in the API
terminal (terminal 1).

## Tests

```bash
cd backend && npm test
```

```bash
cd frontend-react && npm test
```

CI (`.github/workflows/ci.yml`) runs both suites, the backend typecheck and the frontend build
on every push.

## API

`GET /api/learners/:learnerId/progress`: see [backend/README.md](./backend/README.md).

## Known limitations

See [What I intentionally cut](./PRODUCT.md#what-i-intentionally-cut) and
[What I'd build next](./PRODUCT.md#what-id-build-next) in PRODUCT.md.
