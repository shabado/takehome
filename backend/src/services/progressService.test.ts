import { AssessmentState, type Assessment } from '../types';
import { deriveAssessmentProgress } from './progressService';

function makeAssessment(overrides: Partial<Assessment> = {}): Assessment {
  return {
    passMark: 80,
    maxAttempts: 3,
    attemptsTaken: 0,
    highestMark: null,
    ...overrides,
  };
}

describe('deriveAssessmentProgress', () => {
  describe('pending', () => {
    it('is pending when not yet attempted', () => {
      expect(deriveAssessmentProgress(makeAssessment())).toEqual({
        state: AssessmentState.Pending,
        attemptsRemaining: 3,
        passMark: 80,
        highestMark: null,
      });
    });

    it('reports null attempts remaining when attempts are unlimited', () => {
      expect(deriveAssessmentProgress(makeAssessment({ maxAttempts: null }))).toEqual({
        state: AssessmentState.Pending,
        attemptsRemaining: null,
        passMark: 80,
        highestMark: null,
      });
    });

    it('is pending (not passed) with a pass mark of 0 and no attempts', () => {
      // Guards the explicit null check: in JS, null >= 0 is true.
      expect(deriveAssessmentProgress(makeAssessment({ passMark: 0 })).state).toBe(
        AssessmentState.Pending,
      );
    });
  });

  describe('retake available', () => {
    it('is retake_available after a failed attempt with attempts left', () => {
      expect(
        deriveAssessmentProgress(makeAssessment({ attemptsTaken: 1, highestMark: 72 })),
      ).toEqual({
        state: AssessmentState.RetakeAvailable,
        attemptsRemaining: 2,
        passMark: 80,
        highestMark: 72,
      });
    });

    it('is retake_available with unlimited attempts, however many taken', () => {
      expect(
        deriveAssessmentProgress(
          makeAssessment({ maxAttempts: null, attemptsTaken: 10, highestMark: 60 }),
        ),
      ).toEqual({
        state: AssessmentState.RetakeAvailable,
        attemptsRemaining: null,
        passMark: 80,
        highestMark: 60,
      });
    });
  });

  describe('out of attempts', () => {
    it('is out_of_attempts when every attempt is used without passing', () => {
      expect(
        deriveAssessmentProgress(makeAssessment({ attemptsTaken: 3, highestMark: 79 })),
      ).toEqual({
        state: AssessmentState.OutOfAttempts,
        attemptsRemaining: 0,
        passMark: 80,
        highestMark: 79,
      });
    });

    it('never reports negative attempts remaining when attempts exceed the max', () => {
      expect(
        deriveAssessmentProgress(makeAssessment({ attemptsTaken: 4, highestMark: 50 })),
      ).toEqual({
        state: AssessmentState.OutOfAttempts,
        attemptsRemaining: 0,
        passMark: 80,
        highestMark: 50,
      });
    });
  });

  describe('passed', () => {
    it('is passed when the highest mark equals the pass mark', () => {
      expect(
        deriveAssessmentProgress(makeAssessment({ attemptsTaken: 1, highestMark: 80 })).state,
      ).toBe(AssessmentState.Passed);
    });

    it('is passed (not out_of_attempts) when passing on the final attempt', () => {
      expect(
        deriveAssessmentProgress(makeAssessment({ attemptsTaken: 3, highestMark: 90 })),
      ).toEqual({
        state: AssessmentState.Passed,
        attemptsRemaining: 0,
        passMark: 80,
        highestMark: 90,
      });
    });
  });
});
