import { EnrollmentStatus, type CourseEnrollment } from '../types';
import { InMemoryEnrollmentRepository } from './enrollmentRepository';

function makeEnrollment(overrides: Partial<CourseEnrollment> = {}): CourseEnrollment {
  return {
    courseId: 'course-default',
    title: 'Default Course',
    learnerId: 1,
    lessons: [{ id: 'l1', title: 'Lesson 1', completed: false }],
    lastActivityAt: '2026-12-01T12:00:00.000Z',
    status: EnrollmentStatus.InProgress,
    ...overrides,
  };
}

const courseIds = (enrollments: CourseEnrollment[]) => enrollments.map((e) => e.courseId);

describe('InMemoryEnrollmentRepository', () => {
  describe('learnerExists', () => {
    it('returns true for a learner with enrollments', async () => {
      const repo = new InMemoryEnrollmentRepository([makeEnrollment({ learnerId: 1 })]);

      await expect(repo.learnerExists(1)).resolves.toBe(true);
    });

    it('returns false for an unknown learner', async () => {
      const repo = new InMemoryEnrollmentRepository([makeEnrollment({ learnerId: 1 })]);

      await expect(repo.learnerExists(999)).resolves.toBe(false);
    });

    it('returns true for a learner whose only enrollments are completed or not started', async () => {
      const repo = new InMemoryEnrollmentRepository([
        makeEnrollment({ learnerId: 3, status: EnrollmentStatus.Completed }),
        makeEnrollment({ learnerId: 3, status: EnrollmentStatus.NotStarted }),
      ]);

      await expect(repo.learnerExists(3)).resolves.toBe(true);
    });

    it('defaults to seed data when no data is injected', async () => {
      const repo = new InMemoryEnrollmentRepository();

      await expect(repo.learnerExists(1)).resolves.toBe(true);
      await expect(repo.learnerExists(999)).resolves.toBe(false);
    });
  });

  describe('findByLearnerAndStatusOrderByLastActivityDesc', () => {
    const mixedStatuses = [
      makeEnrollment({ courseId: 'not-started', status: EnrollmentStatus.NotStarted }),
      makeEnrollment({ courseId: 'in-progress', status: EnrollmentStatus.InProgress }),
      makeEnrollment({ courseId: 'completed', status: EnrollmentStatus.Completed }),
    ];

    it.each([
      [EnrollmentStatus.NotStarted, 'not-started'],
      [EnrollmentStatus.InProgress, 'in-progress'],
      [EnrollmentStatus.Completed, 'completed'],
    ])('returns only enrollments with status %s', async (status, expectedCourseId) => {
      const repo = new InMemoryEnrollmentRepository(mixedStatuses);

      const result = await repo.findByLearnerAndStatusOrderByLastActivityDesc(1, status);

      expect(courseIds(result)).toEqual([expectedCourseId]);
    });

    it("excludes other learners' enrollments", async () => {
      const repo = new InMemoryEnrollmentRepository([
        makeEnrollment({ courseId: 'mine', learnerId: 1 }),
        makeEnrollment({ courseId: 'theirs', learnerId: 2 }),
      ]);

      const result = await repo.findByLearnerAndStatusOrderByLastActivityDesc(
        1,
        EnrollmentStatus.InProgress,
      );

      expect(courseIds(result)).toEqual(['mine']);
    });

    it('orders by lastActivityAt, newest first', async () => {
      const repo = new InMemoryEnrollmentRepository([
        makeEnrollment({ courseId: 'middle', lastActivityAt: '2026-11-15T12:00:00.000Z' }),
        makeEnrollment({ courseId: 'oldest', lastActivityAt: '2026-10-01T12:00:00.000Z' }),
        makeEnrollment({ courseId: 'newest', lastActivityAt: '2026-12-10T12:00:00.000Z' }),
      ]);

      const result = await repo.findByLearnerAndStatusOrderByLastActivityDesc(
        1,
        EnrollmentStatus.InProgress,
      );

      expect(courseIds(result)).toEqual(['newest', 'middle', 'oldest']);
    });

    it('orders correctly when timestamps differ in offset or precision', async () => {
      const repo = new InMemoryEnrollmentRepository([
        makeEnrollment({ courseId: 'plus-two', lastActivityAt: '2026-12-10T14:00:00+02:00' }), // 12:00:00Z
        makeEnrollment({ courseId: 'no-millis', lastActivityAt: '2026-12-10T13:00:00Z' }), // 13:00:00Z
        makeEnrollment({ courseId: 'with-millis', lastActivityAt: '2026-12-10T13:00:00.500Z' }), // 13:00:00.5Z
      ]);

      const result = await repo.findByLearnerAndStatusOrderByLastActivityDesc(
        1,
        EnrollmentStatus.InProgress,
      );

      expect(courseIds(result)).toEqual(['with-millis', 'no-millis', 'plus-two']);
    });

    it('returns an empty array when the learner has no enrollments with that status', async () => {
      const repo = new InMemoryEnrollmentRepository([
        makeEnrollment({ status: EnrollmentStatus.Completed }),
      ]);

      const result = await repo.findByLearnerAndStatusOrderByLastActivityDesc(
        1,
        EnrollmentStatus.InProgress,
      );

      expect(result).toEqual([]);
    });

    it('returns an empty array for an unknown learner', async () => {
      const repo = new InMemoryEnrollmentRepository([makeEnrollment({ learnerId: 1 })]);

      const result = await repo.findByLearnerAndStatusOrderByLastActivityDesc(
        999,
        EnrollmentStatus.InProgress,
      );

      expect(result).toEqual([]);
    });

    it('does not mutate the injected data', async () => {
      const data = [
        makeEnrollment({ courseId: 'older', lastActivityAt: '2026-10-01T12:00:00.000Z' }),
        makeEnrollment({ courseId: 'newer', lastActivityAt: '2026-12-01T12:00:00.000Z' }),
      ];
      const originalOrder = courseIds(data);
      const repo = new InMemoryEnrollmentRepository(data);

      await repo.findByLearnerAndStatusOrderByLastActivityDesc(1, EnrollmentStatus.InProgress);

      expect(courseIds(data)).toEqual(originalOrder);
    });
  });
});
