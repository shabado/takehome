import { enrollments as seedEnrollments } from '../data/seed';
import type { CourseEnrollment } from '../types';

/**
 * Data access for enrollments — the swap point for a real database.
 *
 * Responsibility split:
 * - Repository: gathers data (anything that would be a WHERE / ORDER BY in SQL).
 * - Service: applies business rules (completion %, stale flag, extra rule).
 *
 * Async so a Postgres (or other) implementation can drop in without changing callers.
 */
export interface EnrollmentRepository {
  learnerExists(learnerId: number): Promise<boolean>;
  /** In-progress enrollments for a learner, most recent activity first. */
  findInProgressByLearnerOrderByLastActivityDesc(learnerId: number): Promise<CourseEnrollment[]>;
}

/** In-memory implementation backed by seed data (or injected data in tests). */
export class InMemoryEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly data: CourseEnrollment[] = seedEnrollments) {}

  async learnerExists(learnerId: number): Promise<boolean> {
    // TODO: return whether any enrollment exists for learnerId
    throw new Error('TODO: implement learnerExists');
  }

  async findInProgressByLearnerOrderByLastActivityDesc(learnerId: number): Promise<CourseEnrollment[]> {
    // TODO: filter by learnerId + status 'in_progress', sort by lastActivityAt descending
    throw new Error('TODO: implement findInProgressByLearnerOrderByLastActivityDesc');
  }
}
