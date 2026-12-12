import request from 'supertest';

import { createApp } from '../src/app';

describe('GET /api/learners/:learnerId/progress — analytics', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('tracks course_progress_viewed on a successful response', async () => {
    const track = jest.fn().mockResolvedValue(undefined);
    const app = createApp({ analytics: { track } });

    const res = await request(app).get('/api/learners/1/progress');

    expect(res.status).toBe(200);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith({
      name: 'course_progress_viewed',
      properties: { learnerId: 1 },
    });
  });

  it.each([
    ['invalid learner id', 'abc', 400],
    ['unknown learner', '999', 404],
  ])('does not track on error (%s)', async (_label, id, status) => {
    const track = jest.fn().mockResolvedValue(undefined);
    const app = createApp({ analytics: { track } });

    const res = await request(app).get(`/api/learners/${id}/progress`);

    expect(res.status).toBe(status);
    expect(track).not.toHaveBeenCalled();
  });

  it('still responds normally and logs when analytics fails', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const track = jest.fn().mockRejectedValue(new Error('analytics down'));
    const app = createApp({ analytics: { track } });

    const res = await request(app).get('/api/learners/1/progress');
    await new Promise((resolve) => setImmediate(resolve)); // let the .catch run

    expect(res.status).toBe(200);
    expect(res.body.courses).toHaveLength(3);
    expect(errorSpy).toHaveBeenCalledWith('Analytics event failed', expect.any(Error));
  });
});
