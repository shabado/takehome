import type { CourseProgress } from '../types';
import { AssessmentStatus } from './AssessmentStatus';

export function CourseCard({ course }: { course: CourseProgress }) {
  return (
    <li className="course">
      <div className="course-header">
        <h2>{course.title}</h2>
        {/* 30 mirrors the backend's STALE_DAYS; the backend decides isStale. */}
        {course.isStale ? <span className="badge">No activity in 30+ days</span> : null}
      </div>
      <dl className="course-details">
        <dt>Progress</dt>
        <dd>{course.completionPercentage}% complete</dd>

        <dt>Last activity</dt>
        <dd>{formatLastActivity(course.lastActivityAt)}</dd>

        {course.assessment ? (
          <>
            <dt>Assessment</dt>
            <dd>
              <AssessmentStatus assessment={course.assessment} />
            </dd>
          </>
        ) : null}
      </dl>
    </li>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;
// 'always' gives "1 day ago" rather than "yesterday": we count elapsed 24h periods, and calendar
// words like "yesterday" would need the viewer's local midnight to be correct. UI copy is English.
const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

/** Elapsed time: "Within the last 24 hours", "1 day ago", "54 days ago". Raw value if invalid. */
function formatLastActivity(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) {
    return isoDate;
  }
  const daysAgo = Math.floor((Date.now() - timestamp) / DAY_MS);
  // <= 0 also covers a device clock behind the server (activity appears to be in the future).
  if (daysAgo <= 0) {
    return 'Within the last 24 hours';
  }
  return relativeTime.format(-daysAgo, 'day');
}
