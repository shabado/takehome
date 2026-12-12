import { ConsoleAnalytics, type AnalyticsEvent } from './analytics';

const event: AnalyticsEvent = { name: 'test_event', properties: { learnerId: 1 } };

describe('ConsoleAnalytics', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('logs the event as one structured JSON line', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});

    await new ConsoleAnalytics().track(event);

    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.parse(log.mock.calls[0][0])).toEqual({
      name: 'test_event',
      properties: { learnerId: 1 },
      timestamp: expect.any(String),
    });
  });
});
