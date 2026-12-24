import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JinglePlaybackLedger,
  getLocalDateParts,
  isAudioLeaderForLocation,
  playScheduledJingleOnce,
  resolveJingleTimezone,
  shouldTriggerScheduledJingle,
  type AudioElementLike,
  type JingleCoordinatorLike,
  type StorageLike,
} from '../../src/lib/scheduledJingle.ts';
import type { Location } from '../../src/types/schema.ts';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
}

const makeLocation = (overrides?: Partial<Location>): Pick<Location, 'id' | 'timezone' | 'audioConfig'> => ({
  id: 'UVIUuAjrFTzlsWc5U8P8',
  timezone: 'America/New_York',
  audioConfig: {
    isPlaying: false,
    volume: 50,
    loop: false,
    excludedScreenIds: [],
    audioLeaderScreenId: 'WPx1b651oTiBDzfuMUxs',
    scheduledJingle: {
      enabled: true,
      mediaUrl: 'https://firebasestorage.googleapis.com/v0/b/accelrestaurant-d2c1f/o/organizations%2F9fhJER815h1IwTxPoY7j%2Faudio%2Fjingles%2Fbubba-n-franks.mp3?alt=media&token=abc',
      storagePath: 'organizations/9fhJER815h1IwTxPoY7j/audio/jingles/bubba-n-franks.mp3',
      trackName: 'Bubba-N-Franks Jingle',
      timeOfDay: '11:00',
      timezone: 'America/New_York',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      volume: 80,
    },
  },
  ...overrides,
});

test('DST-safe IANA timezone matching for 11:00 AM Eastern (EST vs EDT)', () => {
  // Winter (EST = UTC-5): Dec 24, 2026 16:00 UTC === 11:00 AM EST
  const winterUtc = new Date('2026-12-24T16:00:00Z');
  const winterParts = getLocalDateParts(winterUtc, 'America/New_York');
  assert.equal(winterParts.dateKey, '2026-12-24');
  assert.equal(winterParts.hour, 11);
  assert.equal(winterParts.minute, 0);

  // Spring forward day (EDT = UTC-4): Mar 8, 2026 15:00 UTC === 11:00 AM EDT
  const springForwardUtc = new Date('2026-03-08T15:00:00Z');
  const springParts = getLocalDateParts(springForwardUtc, 'America/New_York');
  assert.equal(springParts.dateKey, '2026-03-08');
  assert.equal(springParts.hour, 11);
  assert.equal(springParts.minute, 0);

  // Fall back day (EST = UTC-5): Nov 1, 2026 16:00 UTC === 11:00 AM EST
  const fallBackUtc = new Date('2026-11-01T16:00:00Z');
  const fallParts = getLocalDateParts(fallBackUtc, 'America/New_York');
  assert.equal(fallParts.dateKey, '2026-11-01');
  assert.equal(fallParts.hour, 11);
  assert.equal(fallParts.minute, 0);

  // Pacific timezone (PST = UTC-8): Dec 24, 2026 19:00 UTC === 11:00 AM PST
  const pacificUtc = new Date('2026-12-24T19:00:00Z');
  const pacificParts = getLocalDateParts(pacificUtc, 'America/Los_Angeles');
  assert.equal(pacificParts.hour, 11);
  assert.equal(pacificParts.minute, 0);
});

test('Trigger window fires at 11:00-11:01 local time and skips 10:59 or 11:02+', () => {
  const location = makeLocation();
  const ledger = new JinglePlaybackLedger(new MemoryStorage());

  const at1059 = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T15:59:59Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger,
  });
  assert.equal(at1059.shouldPlay, false);
  if (!at1059.shouldPlay) assert.equal(at1059.reason, 'outside_trigger_window');

  const at1100 = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T16:00:00Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger,
  });
  assert.equal(at1100.shouldPlay, true);

  const at1101 = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T16:01:55Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger,
  });
  assert.equal(at1101.shouldPlay, true);

  const at1102 = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T16:02:00Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger,
  });
  assert.equal(at1102.shouldPlay, false);
  if (!at1102.shouldPlay) assert.equal(at1102.reason, 'outside_trigger_window');
});

test('Single Audio Leader per location: only designated leader plays, all other TVs stay silent', () => {
  const location = makeLocation();
  const now = new Date('2026-12-24T16:00:05Z');

  assert.equal(isAudioLeaderForLocation('WPx1b651oTiBDzfuMUxs', location), true);
  assert.equal(isAudioLeaderForLocation('FS1GDmMVKxxNvGKqH5t3', location), false);
  assert.equal(isAudioLeaderForLocation('dWfdfn1ZZ4vjHqydyLQc', location), false);

  const leaderDecision = shouldTriggerScheduledJingle({
    now,
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger: new JinglePlaybackLedger(new MemoryStorage()),
  });
  assert.equal(leaderDecision.shouldPlay, true);

  for (const nonLeaderId of ['FS1GDmMVKxxNvGKqH5t3', 'dWfdfn1ZZ4vjHqydyLQc', '5gwNfV9aBE0AQRhsKQCg']) {
    const decision = shouldTriggerScheduledJingle({
      now,
      screenId: nonLeaderId,
      location,
      ledger: new JinglePlaybackLedger(new MemoryStorage()),
    });
    assert.equal(decision.shouldPlay, false);
    if (!decision.shouldPlay) assert.equal(decision.reason, 'not_audio_leader');
  }
});

test('Once-per-day idempotency persists across ticks and simulated browser reloads, then resets next day', () => {
  const location = makeLocation();
  const storage = new MemoryStorage();
  const ledgerSession1 = new JinglePlaybackLedger(storage);

  const first = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T16:00:02Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger: ledgerSession1,
  });
  assert.equal(first.shouldPlay, true);
  if (first.shouldPlay) {
    ledgerSession1.markPlayed(first.runKey, new Date('2026-12-24T16:00:02Z'));
  }

  // Same session 10 seconds later: must not replay
  const secondTick = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T16:00:12Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger: ledgerSession1,
  });
  assert.equal(secondTick.shouldPlay, false);
  if (!secondTick.shouldPlay) assert.equal(secondTick.reason, 'already_played_today');

  // Simulated browser reload (fresh ledger backed by same localStorage)
  const ledgerAfterReload = new JinglePlaybackLedger(storage);
  const afterReload = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T16:01:00Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger: ledgerAfterReload,
  });
  assert.equal(afterReload.shouldPlay, false);
  if (!afterReload.shouldPlay) assert.equal(afterReload.reason, 'already_played_today');

  // Next day at 11:00 AM EST: fires cleanly again
  const nextDay = shouldTriggerScheduledJingle({
    now: new Date('2026-12-25T16:00:03Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger: ledgerAfterReload,
  });
  assert.equal(nextDay.shouldPlay, true);
});

test('Strictly opt-in default-off isolation for locations without config or disabled', () => {
  const now = new Date('2026-12-24T16:00:00Z');
  const ledger = new JinglePlaybackLedger(new MemoryStorage());

  const unconfigured = shouldTriggerScheduledJingle({
    now,
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location: { id: 'loc-other', timezone: 'America/New_York' },
    ledger,
  });
  assert.equal(unconfigured.shouldPlay, false);
  if (!unconfigured.shouldPlay) assert.equal(unconfigured.reason, 'disabled');

  const disabled = shouldTriggerScheduledJingle({
    now,
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location: makeLocation({
      audioConfig: {
        ...makeLocation().audioConfig!,
        scheduledJingle: {
          ...makeLocation().audioConfig!.scheduledJingle!,
          enabled: false,
        },
      },
    }),
    ledger,
  });
  assert.equal(disabled.shouldPlay, false);
  if (!disabled.shouldPlay) assert.equal(disabled.reason, 'disabled');

  // Invalid timezone falls back safely without throwing
  assert.equal(resolveJingleTimezone({ timezone: 'Invalid/Zone' }, 'America/Chicago'), 'America/Chicago');
});

test('Day-of-week filter skips unscheduled days', () => {
  // 2026-12-24 is Thursday (day 4)
  const location = makeLocation({
    audioConfig: {
      ...makeLocation().audioConfig!,
      scheduledJingle: {
        ...makeLocation().audioConfig!.scheduledJingle!,
        daysOfWeek: [1, 2, 3], // Mon-Wed only
      },
    },
  });
  const decision = shouldTriggerScheduledJingle({
    now: new Date('2026-12-24T16:00:00Z'),
    screenId: 'WPx1b651oTiBDzfuMUxs',
    location,
    ledger: new JinglePlaybackLedger(new MemoryStorage()),
  });
  assert.equal(decision.shouldPlay, false);
  if (!decision.shouldPlay) assert.equal(decision.reason, 'day_not_scheduled');
});

test('playScheduledJingleOnce enforces loop=false, ducks background, and cleans up on ended', async () => {
  const listeners = new Map<string, () => void>();
  let unregistered = false;
  let registeredPriority = 0;
  let registeredDuck = false;

  const fakeAudio: AudioElementLike = {
    src: '',
    loop: true, // intentionally start true to verify it is forced false
    preload: '',
    volume: 1,
    muted: false,
    currentTime: 0,
    play: async () => undefined,
    pause: () => undefined,
    addEventListener: (type, listener) => {
      listeners.set(type, listener);
    },
    removeEventListener: (type) => {
      listeners.delete(type);
    },
  };

  const coordinator: JingleCoordinatorLike = {
    registerSource: (source) => {
      registeredPriority = source.priority;
      registeredDuck = source.duckBackground;
      source.applyAllowed(true);
      source.applyGain(0.8);
      return () => {
        unregistered = true;
      };
    },
  };

  const statuses: string[] = [];
  const result = await playScheduledJingleOnce({
    sourceId: 'jingle:test',
    url: 'https://example.com/jingle.mp3',
    volume: 80,
    coordinator,
    createAudio: () => fakeAudio,
    onStatusChange: (status) => statuses.push(status),
  });

  assert.equal(fakeAudio.loop, false);
  assert.equal(registeredPriority, 100);
  assert.equal(registeredDuck, true);
  assert.equal(result.status, 'playing');
  assert.equal(unregistered, false);

  // Simulate track ending naturally
  listeners.get('ended')?.();
  assert.equal(unregistered, true);
  assert.deepEqual(statuses, ['playing', 'completed']);
});

test('playScheduledJingleOnce handles NotAllowedError (autoplay block) gracefully without throwing', async () => {
  let unregistered = false;
  const fakeAudio: AudioElementLike = {
    src: '',
    loop: false,
    preload: '',
    volume: 1,
    muted: false,
    currentTime: 0,
    play: async () => {
      const err = new Error('play() failed because the user did not interact with the document first');
      err.name = 'NotAllowedError';
      throw err;
    },
    pause: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };

  const coordinator: JingleCoordinatorLike = {
    registerSource: () => () => {
      unregistered = true;
    },
  };

  const statuses: string[] = [];
  const result = await playScheduledJingleOnce({
    sourceId: 'jingle:autoplay-blocked',
    url: 'https://example.com/jingle.mp3',
    volume: 80,
    coordinator,
    createAudio: () => fakeAudio,
    onStatusChange: (status) => statuses.push(status),
  });

  assert.equal(result.status, 'autoplay_blocked');
  assert.equal(unregistered, true);
  assert.deepEqual(statuses, ['playing', 'autoplay_blocked']);
});
