/** Enrollment status in seed data — not necessarily what the API returns. */
export const EnrollmentStatus = {
  NotStarted: 'not_started',
  InProgress: 'in_progress',
  Completed: 'completed',
} as const;

/** 'not_started' | 'in_progress' | 'completed' — plain string literals still assign. */
export type EnrollmentStatus = (typeof EnrollmentStatus)[keyof typeof EnrollmentStatus];

export interface Lesson {
  id: string;
  title: string;
  completed: boolean;
}

/** Raw enrollment record used by the in-memory store. */
export interface CourseEnrollment {
  courseId: string;
  title: string;
  learnerId: number;
  lessons: Lesson[];
  /** ISO-8601 timestamp of last learner activity on this course */
  lastActivityAt: string;
  status: EnrollmentStatus;
}

/** API response shape for a single in-progress course. */
export interface CourseProgress {
  courseId: string;
  title: string;
  completionPercentage: number;
  lastActivityAt: string;
  status: typeof EnrollmentStatus.InProgress;
  /** Set when last activity is older than the stale threshold (see progressService). */
  isStale?: boolean;
}

export interface LearnerProgressResponse {
  learnerId: number;
  courses: CourseProgress[];
}
