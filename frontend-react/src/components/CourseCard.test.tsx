import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CourseProgress } from '../types';
import { CourseCard } from './CourseCard';

// A fixed "now", so elapsed-time labels don't depend on when the tests run.
const NOW = new Date('2026-12-12T12:00:00.000Z');
const HOUR_MS = 60 * 60 * 1000;
const hoursBeforeNow = (hours: number) => new Date(NOW.getTime() - hours * HOUR_MS).toISOString();
const LAST_ACTIVITY = hoursBeforeNow(54 * 24);

function renderCard(overrides: Partial<CourseProgress> = {}) {
  const course: CourseProgress = {
    courseId: 'course-1',
    title: 'Annual Compliance Refresh',
    completionPercentage: 50,
    lastActivityAt: LAST_ACTIVITY,
    status: 'in_progress',
    ...overrides,
  };
  // CourseCard renders an <li>, so give it a list parent like the real page does.
  return render(
    <ul>
      <CourseCard course={course} />
    </ul>,
  );
}

describe('CourseCard', () => {
  beforeEach(() => {
    // Only fake Date: faking timers too would stall Testing Library's async helpers.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the title, completion percentage and last activity', () => {
    renderCard();

    expect(screen.getByRole('heading', { name: 'Annual Compliance Refresh' })).toBeInTheDocument();
    expect(screen.getByText('50% complete')).toBeInTheDocument();
    expect(screen.getByText('54 days ago')).toBeInTheDocument();
  });

  // Elapsed 24h periods, rounded down: "1 day ago" means 24–48 hours, never "yesterday".
  it.each([
    [2, 'Within the last 24 hours'],
    [23.99, 'Within the last 24 hours'],
    [24, '1 day ago'],
    [47.99, '1 day ago'],
    [48, '2 days ago'],
    [-1, 'Within the last 24 hours'], // device clock behind the server
  ])('labels activity %s hours ago as "%s"', (hours, label) => {
    renderCard({ lastActivityAt: hoursBeforeNow(hours) });

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('shows the raw value if last activity is not a valid date', () => {
    renderCard({ lastActivityAt: 'not-a-date' });

    expect(screen.getByText('not-a-date')).toBeInTheDocument();
  });

  it('shows the stale badge only when isStale is true', () => {
    const { unmount } = renderCard({ isStale: true });
    expect(screen.getByText('No activity in 30+ days')).toBeInTheDocument();
    unmount();

    renderCard({ isStale: false });
    expect(screen.queryByText('No activity in 30+ days')).not.toBeInTheDocument();
  });

  it('omits the assessment row when the course has no assessment', () => {
    renderCard();

    expect(screen.queryByText('Assessment')).not.toBeInTheDocument();
  });

  it('shows the assessment row when the course has one', () => {
    renderCard({
      assessment: { state: 'pending', attemptsRemaining: 3, passMark: 80, highestMark: null },
    });

    expect(screen.getByText('Assessment')).toBeInTheDocument();
    expect(screen.getByText('Not started')).toBeInTheDocument();
  });
});
