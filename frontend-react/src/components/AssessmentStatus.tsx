import { AssessmentState, type AssessmentProgress } from '../types';

export function AssessmentStatus({ assessment }: { assessment: AssessmentProgress }) {
  const { label, detail } = describe(assessment);

  return (
    <>
      <span className={`assessment-status assessment-status--${assessment.state}`}>{label}</span>
      <span className="assessment-detail">{detail}</span>
    </>
  );
}

function describe({ state, attemptsRemaining, passMark, highestMark }: AssessmentProgress) {
  const attempts =
    attemptsRemaining === null
      ? 'unlimited attempts'
      : `${attemptsRemaining} ${attemptsRemaining === 1 ? 'attempt' : 'attempts'} left`;

  switch (state) {
    case AssessmentState.Pending:
      return { label: 'Not started', detail: `Pass mark ${passMark} · ${attempts}` };
    case AssessmentState.RetakeAvailable:
      return {
        label: `Retake available — ${attempts}`,
        detail: `Best score ${highestMark} · Pass mark ${passMark}`,
      };
    case AssessmentState.OutOfAttempts:
      return {
        label: 'No attempts left',
        detail: `Best score ${highestMark} · Pass mark ${passMark}`,
      };
    case AssessmentState.Passed:
      return { label: 'Passed', detail: `Best score ${highestMark} · Pass mark ${passMark}` };
    default: {
      // Compile time: errors here if a known state has no case above.
      const unhandled: never = state;
      // Runtime: the API may send a state this build doesn't know yet, so degrade, don't crash.
      console.warn(`Unknown assessment state: ${String(unhandled)}`);
      return { label: 'Status unavailable', detail: `Pass mark ${passMark}` };
    }
  }
}
