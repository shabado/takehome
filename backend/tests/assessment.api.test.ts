import request from 'supertest';

import { createApp } from '../src/app';
import { InMemoryEnrollmentRepository } from '../src/repositories/enrollmentRepository';
import { AssessmentState, EnrollmentStatus, type CourseEnrollment } from '../src/types';

function makeEnrollment(overrides: Partial<CourseEnrollment> = {}): CourseEnrollment {
  return {
    courseId: 'course-default',
    title: 'Default Course',
    learnerId: 1,
    lessons: [
      { id: 'l1', title: 'Lesson 1', completed: true },
      { id: 'l2', title: 'Lesson 2', completed: false },
    ],
    lastActivityAt: new Date().toISOString(),
    status: EnrollmentStatus.InProgress,
    ...overrides,
  };
}

describe('GET /api/learners/:learnerId/progress — assessments', () => {
  const app = createApp({
    enrollmentRepository: new InMemoryEnrollmentRepository([
      makeEnrollment({ courseId: 'no-assessment' }),
      makeEnrollment({
        courseId: 'pending',
        assessment: { passMark: 80, maxAttempts: 3, attemptsTaken: 0, highestMark: null },
      }),
      makeEnrollment({
        courseId: 'retake',
        assessment: { passMark: 80, maxAttempts: 3, attemptsTaken: 1, highestMark: 72 },
      }),
      makeEnrollment({
        courseId: 'out-of-attempts',
        assessment: { passMark: 80, maxAttempts: 2, attemptsTaken: 2, highestMark: 60 },
      }),
      makeEnrollment({
        courseId: 'passed',
        assessment: { passMark: 80, maxAttempts: null, attemptsTaken: 2, highestMark: 85 },
      }),
    ]),
  });

  async function getCourse(courseId: string) {
    const res = await request(app).get('/api/learners/1/progress');
    expect(res.status).toBe(200);
    return res.body.courses.find((c: { courseId: string }) => c.courseId === courseId);
  }

  it('omits the assessment field for courses without an assessment', async () => {
    const course = await getCourse('no-assessment');
    expect(course).toBeDefined();
    expect(course).not.toHaveProperty('assessment');
  });

  it.each([
    ['pending', AssessmentState.Pending, 3, null],
    ['retake', AssessmentState.RetakeAvailable, 2, 72],
    ['out-of-attempts', AssessmentState.OutOfAttempts, 0, 60],
    ['passed', AssessmentState.Passed, null, 85],
  ])(
    'returns %s assessment state with pass mark and highest mark',
    async (courseId, state, attemptsRemaining, highestMark) => {
      const course = await getCourse(courseId);
      expect(course.assessment).toEqual({ state, attemptsRemaining, passMark: 80, highestMark });
    },
  );
});
