// Demo only: stands in for "who is signed in". In production the learner comes from the session.
const DEMO_LEARNERS = [
  { id: 1, label: 'Learner 1 — courses in progress' },
  { id: 2, label: 'Learner 2 — out of assessment attempts' },
  { id: 3, label: 'Learner 3 — nothing in progress' },
  { id: 999, label: 'Learner 999 — does not exist' },
];

export function LearnerPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (learnerId: number) => void;
}) {
  return (
    <label className="learner-picker">
      Viewing as (demo)
      <select value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {DEMO_LEARNERS.map((learner) => (
          <option key={learner.id} value={learner.id}>
            {learner.label}
          </option>
        ))}
      </select>
    </label>
  );
}
