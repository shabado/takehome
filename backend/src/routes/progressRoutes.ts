import { Router, type Request, type Response, type NextFunction } from 'express';
import type { Analytics } from '../analytics/analytics';
import { ValidationError } from '../errors';
import type { ProgressService } from '../services/progressService';
import type { LearnerProgressResponse } from '../types';

/** Builds the progress router around injected dependencies (wired in `createApp()`). */
export function createProgressRouter(service: ProgressService, analytics: Analytics): Router {
  const router = Router();

  router.get(
    '/learners/:learnerId/progress',
    // Express 4 does not forward rejected promises to the error handler, so the
    // try/catch → next(error) below must stay now that the handler is async.
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const learnerId = parseLearnerId(req.params.learnerId);

        // Fictional trust boundary: req.authenticatedLearnerId (set by the
        // stand-in middleware in app.ts) is what a real check would compare
        // against `learnerId` before returning data — this starter does not
        // enforce it on purpose. e.g.:
        //   if (req.authenticatedLearnerId !== undefined && req.authenticatedLearnerId !== learnerId) {
        //     throw new ForbiddenError(`Learner ${req.authenticatedLearnerId} cannot access learner ${learnerId}'s progress`);
        //   }

        const courses = await service.getInProgressCourses(learnerId);
        const body: LearnerProgressResponse = { learnerId, courses };
        res.json(body);

        // Only reached on success: errors jump to catch → next(error).
        // Fire-and-forget: not awaited, and failures are logged, never thrown.
        void analytics
          .track({
            name: 'course_progress_viewed',
            properties: { learnerId },
          })
          .catch((error: unknown) => console.error('Analytics event failed', error));
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}

function parseLearnerId(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined) {
    throw new ValidationError('Invalid learner ID: missing');
  }
  // Digits only: Number() alone accepts '1e2' (100), '0x10' (16) and ' 1' (1).
  if (!/^\d+$/.test(value)) {
    throw new ValidationError(`Invalid learner ID: ${value}`);
  }
  const learnerId = Number(value);
  // isSafeInteger also rejects IDs too large to represent exactly.
  if (!Number.isSafeInteger(learnerId) || learnerId <= 0) {
    throw new ValidationError(`Invalid learner ID: ${value}`);
  }
  return learnerId;
}
