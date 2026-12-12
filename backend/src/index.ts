import { ConsoleAnalytics } from './analytics/analytics';
import { createApp } from './app';

const PORT = Number(process.env.PORT) || 3001;

// Real dependencies are created here (process lifetime), then passed into
// createApp. e.g. with Postgres:
//   const pool = new Pool({ connectionString: process.env.DATABASE_URL });
//   const app = createApp({ enrollmentRepository: new PgEnrollmentRepository(pool) });
// Defaults to the in-memory seed repository.
const app = createApp({ analytics: new ConsoleAnalytics() });

app.listen(PORT, () => {
  console.log(`Learner progress API listening on http://localhost:${PORT}`);
  console.log(`Try: GET http://localhost:${PORT}/api/learners/1/progress`);
});
