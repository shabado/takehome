import { enrollments as seedEnrollments } from '../data/seed';
import type { CourseEnrollment, EnrollmentStatus } from '../types';

/**
 * Data access for enrollments — the swap point for a real database.
 *
 * Repository: gathers data (anything that would be a WHERE / ORDER BY in SQL).
 * Async so a Postgres (or other) implementation can drop in without changing callers.
 */
export interface EnrollmentRepository {
  learnerExists(learnerId: number): Promise<boolean>;
  findByLearnerAndStatusOrderByLastActivityDesc(
    learnerId: number,
    status: EnrollmentStatus,
  ): Promise<CourseEnrollment[]>;
}

/** In-memory implementation backed by seed data (or injected data in tests). */
export class InMemoryEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly data: CourseEnrollment[] = seedEnrollments) {}

  /** Learner exists shouldn't exist here, assuming that a learner existing without any courses could well be a valid state
      However, it's unclear what this service would be the owner of (i.e. is learner creation handled by another service
      meaning that the existence of a learner would be external data?). A simple solution would be to have a separate learner repo
      assuming this service did have responsibility there, but have left this for now to keep the scope down,
      since current behaviour already satisfies the 404 the tests and spec require.
      Given the user story is : As a learner, I want to see my in-progress courses with completion status and last activity, so I can quickly pick up where I left off.
      we could probably just use the auth as we would know an authenticated user exists. Would mean changing the API as we'd want to remove the route param
  */
  async learnerExists(learnerId: number): Promise<boolean> {
    return this.data.some((enrollment) => enrollment.learnerId === learnerId);
  }

  // this func name is intentionally verbose,
  async findByLearnerAndStatusOrderByLastActivityDesc(
    learnerId: number,
    status: EnrollmentStatus,
  ): Promise<CourseEnrollment[]> {
    return this.data
      .filter((enrollments) => enrollments.learnerId === learnerId && enrollments.status === status)
      .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime());
  }
}
