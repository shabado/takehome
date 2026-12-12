import { useEffect, useState } from 'react';
import { CourseCard } from './components/CourseCard';
import { LearnerPicker } from './components/LearnerPicker';
import type { LearnerProgressResponse } from './types';

type RequestState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: LearnerProgressResponse };

export function App() {
  const [learnerId, setLearnerId] = useState(1);
  const [state, setState] = useState<RequestState>({ status: 'loading' });

  // Re-runs whenever learnerId changes.
  useEffect(() => {
    // Abort the previous request on change, so a slow old response can't overwrite the new one.
    const controller = new AbortController();
    setState({ status: 'loading' });

    void fetchLearnerProgress(learnerId, controller.signal)
      .then((data) => setState({ status: 'success', data }))
      .catch((error: Error) => {
        if (!controller.signal.aborted) {
          setState({ status: 'error', message: error.message });
        }
      });

    return () => controller.abort();
  }, [learnerId]);

  return (
    <main className="page">
      <p className="eyebrow">Docebo · pilot</p>
      <h1>My progress</h1>
      <LearnerPicker value={learnerId} onChange={setLearnerId} />
      <p className="lede">In-progress courses for learner {learnerId}.</p>
      {renderContent(state)}
    </main>
  );
}

function renderContent(state: RequestState) {
  if (state.status === 'loading') {
    return <p role="status">Loading your courses…</p>;
  }

  if (state.status === 'error') {
    return <p role="alert">{state.message}</p>;
  }

  const { courses } = state.data;

  if (courses.length === 0) {
    return <p>You have no courses in progress.</p>;
  }

  return (
    <ul className="course-list">
      {courses.map((course) => (
        <CourseCard key={course.courseId} course={course} />
      ))}
    </ul>
  );
}

/** Throws an Error with a user-facing message on network failure or a non-2xx response. */
async function fetchLearnerProgress(
  learnerId: number,
  signal?: AbortSignal,
): Promise<LearnerProgressResponse> {
  const res = await fetch(`/api/learners/${learnerId}/progress`, { signal }).catch(() => {
    throw new Error('Could not reach the server. Please try again.');
  });
  // fetch only rejects on network failure: a 404/500 still resolves, so check res.ok.
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.error ?? 'Something went wrong. Please try again.');
  }
  return body as LearnerProgressResponse;
}
