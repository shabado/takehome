import { NotFoundError } from '../errors';
import type { EnrollmentRepository } from '../repositories/enrollmentRepository';
import { EnrollmentStatus, type CourseEnrollment, type CourseProgress } from '../types';

/** Days without activity before a course is considered stale (business rule hint). */
export const STALE_DAYS = 30;

/**
 * Progress service. Dependencies are passed in (constructor injection via a
 * factory) — wired up in `createApp()` in `src/app.ts`.
 *
 * Data gathering (filter to in_progress, sort by lastActivityAt desc) lives in the
 * repository — see `src/repositories/enrollmentRepository.ts`.
 *
 * This service applies business rules:
 * - 404 via NotFoundError when the learner does not exist
 * - Compute completionPercentage (0–100, rounded)
 * - Map lastActivityAt through to the response
 * - TODO: set isStale when last activity is older than STALE_DAYS
 * - TODO: extra business rule
 */
export function createProgressService(repo: EnrollmentRepository) {
  return {
    /** In-progress courses for a learner, most recent activity first. */
    async getInProgressCourses(learnerId: number): Promise<CourseProgress[]> {
      if (!(await repo.learnerExists(learnerId))) {
        throw new NotFoundError(`Learner ${learnerId} not found`);
      }

      const enrollments = await repo.findByLearnerAndStatusOrderByLastActivityDesc(
        learnerId,
        EnrollmentStatus.InProgress,
      );

      return enrollments.map(toCourseProgress);
    },
  };
}

export type ProgressService = ReturnType<typeof createProgressService>;

export function computeCompletionPercentage(enrollment: CourseEnrollment): number {
  if (enrollment.lessons.length === 0) {
    return 0;
  }
  const completed = enrollment.lessons.filter((lesson) => lesson.completed).length;
  return Math.round((completed / enrollment.lessons.length) * 100);
}

export function isEnrollmentStale(lastActivityAt: string, now: Date = new Date()): boolean {
  const lastActivity = new Date(lastActivityAt);
  const diffMs = now.getTime() - lastActivity.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > STALE_DAYS;
}

/** Maps a raw enrollment to the API response shape. */
function toCourseProgress(enrollment: CourseEnrollment): CourseProgress {
  return {
    courseId: enrollment.courseId,
    title: enrollment.title,
    completionPercentage: computeCompletionPercentage(enrollment),
    lastActivityAt: enrollment.lastActivityAt,
    status: EnrollmentStatus.InProgress,
    isStale: isEnrollmentStale(enrollment.lastActivityAt),
  };
}
