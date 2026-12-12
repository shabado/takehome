export const AssessmentState = {
  Pending: 'pending',
  RetakeAvailable: 'retake_available',
  OutOfAttempts: 'out_of_attempts',
  Passed: 'passed',
} as const;
export type AssessmentState = (typeof AssessmentState)[keyof typeof AssessmentState];

export type AssessmentProgress = {
  state: AssessmentState;
  attemptsRemaining: number | null; // null for unlimited attempts
  passMark: number;
  highestMark: number | null; // null when not taken yet
};

export type CourseProgress = {
  courseId: string;
  title: string;
  completionPercentage: number;
  lastActivityAt: string;
  status: string;
  isStale?: boolean;
  assessment?: AssessmentProgress; // absent when the course has no assessment
};

export type LearnerProgressResponse = {
  learnerId: number;
  courses: CourseProgress[];
};
