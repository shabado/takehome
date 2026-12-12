export interface AnalyticsEvent {
  name: string;
  properties: Record<string, unknown>;
}

/** Async so throws become rejections; callers fire-and-forget with a .catch. */
export interface Analytics {
  track(event: AnalyticsEvent): Promise<void>;
}

export class ConsoleAnalytics implements Analytics {
  async track(event: AnalyticsEvent): Promise<void> {
    console.log(JSON.stringify({ ...event, timestamp: new Date().toISOString() }));
  }
}

/** Default for createApp() so tests stay quiet. */
export class NoopAnalytics implements Analytics {
  async track(): Promise<void> {}
}
