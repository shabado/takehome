import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { LearnerProgressResponse } from './types';

const learner1: LearnerProgressResponse = {
  learnerId: 1,
  courses: [
    {
      courseId: 'course-leadership',
      title: 'Leadership Essentials',
      completionPercentage: 33,
      lastActivityAt: '2026-12-10T09:00:00.000Z',
      status: 'in_progress',
      isStale: false,
    },
  ],
};

const learner3: LearnerProgressResponse = { learnerId: 3, courses: [] };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Replaces fetch with a fake that answers by URL, like the real API would. */
function mockApi(responses: Record<string, () => Promise<Response>>) {
  const fetchMock = vi.fn((url: string) => {
    const respond = responses[url];
    return respond ? respond() : Promise.resolve(json({ error: 'Not found' }, 404));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('App', () => {
  it('shows a loading message, then the learner’s courses', async () => {
    mockApi({ '/api/learners/1/progress': async () => json(learner1) });

    render(<App />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading your courses');
    expect(await screen.findByRole('heading', { name: 'Leadership Essentials' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows the empty state when the learner has no in-progress courses', async () => {
    mockApi({ '/api/learners/1/progress': async () => json(learner3) });

    render(<App />);

    expect(await screen.findByText('You have no courses in progress.')).toBeInTheDocument();
  });

  it('shows the API’s error message for a non-2xx response', async () => {
    mockApi({
      '/api/learners/1/progress': async () => json({ error: 'Learner 1 not found' }, 404),
    });

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Learner 1 not found');
  });

  it('shows a generic message when the error response has no body', async () => {
    mockApi({
      '/api/learners/1/progress': async () => new Response('Bad Gateway', { status: 502 }),
    });

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again.',
    );
  });

  it('shows a connection message when the request fails outright', async () => {
    mockApi({ '/api/learners/1/progress': () => Promise.reject(new TypeError('Failed to fetch')) });

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not reach the server. Please try again.',
    );
  });

  it('fetches the selected learner when the picker changes', async () => {
    const fetchMock = mockApi({
      '/api/learners/1/progress': async () => json(learner1),
      '/api/learners/3/progress': async () => json(learner3),
    });

    render(<App />);
    await screen.findByRole('heading', { name: 'Leadership Essentials' });

    await userEvent.selectOptions(screen.getByLabelText('Viewing as (demo)'), '3');

    expect(await screen.findByText('You have no courses in progress.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith('/api/learners/3/progress', expect.anything());
    expect(screen.queryByText('Leadership Essentials')).not.toBeInTheDocument();
  });
});
