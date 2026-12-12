import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AssessmentProgress, AssessmentState } from '../types';
import { AssessmentStatus } from './AssessmentStatus';

function renderStatus(overrides: Partial<AssessmentProgress>) {
  const assessment: AssessmentProgress = {
    state: 'pending',
    attemptsRemaining: 3,
    passMark: 80,
    highestMark: null,
    ...overrides,
  };
  return render(<AssessmentStatus assessment={assessment} />);
}

describe('AssessmentStatus', () => {
  it.each<[string, Partial<AssessmentProgress>, string, string]>([
    ['pending', { state: 'pending' }, 'Not started', 'Pass mark 80 · 3 attempts left'],
    [
      'retake available',
      { state: 'retake_available', attemptsRemaining: 2, highestMark: 65 },
      'Retake available — 2 attempts left',
      'Best score 65 · Pass mark 80',
    ],
    [
      'out of attempts',
      { state: 'out_of_attempts', attemptsRemaining: 0, highestMark: 60 },
      'No attempts left',
      'Best score 60 · Pass mark 80',
    ],
    [
      'passed',
      { state: 'passed', highestMark: 85 },
      'Passed',
      'Best score 85 · Pass mark 80',
    ],
  ])('shows %s', (_name, overrides, label, detail) => {
    renderStatus(overrides);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText(detail)).toBeInTheDocument();
  });

  it('says "unlimited attempts" when attemptsRemaining is null', () => {
    renderStatus({ state: 'retake_available', attemptsRemaining: null, highestMark: 65 });

    expect(screen.getByText('Retake available — unlimited attempts')).toBeInTheDocument();
  });

  it('uses the singular for one attempt', () => {
    renderStatus({ state: 'pending', attemptsRemaining: 1 });

    expect(screen.getByText('Pass mark 80 · 1 attempt left')).toBeInTheDocument();
  });

  it('falls back to a neutral label for a state this build does not know', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Simulates the API sending a newer state than the frontend's types allow.
    renderStatus({ state: 'expired' as AssessmentState });

    expect(screen.getByText('Status unavailable')).toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith('Unknown assessment state: expired');
  });
});
