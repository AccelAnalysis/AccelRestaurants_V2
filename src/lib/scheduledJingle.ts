import type { Location, ScheduledJingleConfig } from '../types/schema';

export const DEFAULT_JINGLE_TRIGGER_WINDOW_MINUTES = 2;
export const JINGLE_LEDGER_STORAGE_PREFIX = 'accelrestaurants.scheduledJingle.played.';
const JINGLE_LEDGER_RETENTION_DAYS = 7;

export const DEFAULT_SCHEDULED_JINGLE_CONFIG: ScheduledJingleConfig = {
  enabled: false,
  mediaUrl: '',
  storagePath: '',
  trackName: '',
  timeOfDay: '11:00',
  timezone: '',
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  volume: 80,
};

export interface LocalDateParts {
  dateKey: string; // YYYY-MM-DD in target IANA timezone
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  hour: number; // 0 - 23
  minute: number; // 0 - 59
  second: number; // 0 - 59
  minuteOfDay: number; // 0 - 1439
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length: number;
  key(index: number): string | null;
}

export interface ScheduledJingleDiagnostics {
  locationId: string;
  screenId: string;
  isLeader: boolean;
  enabled: boolean;
  lastRunKey?: string;
  lastTriggeredAt?: string;
  lastStatus: 'idle' | 'playing' | 'completed' | 'autoplay_blocked' | 'error';
  lastError?: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const clampPercent = (value: number | undefined, fallback: number): number => {
  const numeric = Number.isFinite(value) ? Number(value) : fallback;
  return Math.max(0, Math.min(100, numeric));
};

export const normalizeScheduledJingleConfig = (
  config?: Partial<ScheduledJingleConfig> | null
): ScheduledJingleConfig => {
  const rawDays = Array.isArray(config?.daysOfWeek)
    ? config.daysOfWeek.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6)
    : [];

  return {
    enabled: Boolean(config?.enabled),
    mediaUrl: typeof config?.mediaUrl === 'string' ? config.mediaUrl.trim() : '',
    storagePath: typeof config?.storagePath === 'string' ? config.storagePath.trim() : '',
    trackName: typeof config?.trackName === 'string' ? config.trackName.trim() : '',
    timeOfDay: typeof config?.timeOfDay === 'string' && parseTimeOfDay(config.timeOfDay)
      ? config.timeOfDay.trim()
      : DEFAULT_SCHEDULED_JINGLE_CONFIG.timeOfDay,
    timezone: typeof config?.timezone === 'string' ? config.timezone.trim() : '',
    daysOfWeek: rawDays.length > 0 ? Array.from(new Set(rawDays)).sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6],
    volume: clampPercent(config?.volume, DEFAULT_SCHEDULED_JINGLE_CONFIG.volume),
  };
};

export const isValidIanaTimezone = (timeZone: string | undefined | null): timeZone is string => {
  if (!timeZone || typeof timeZone !== 'string' || !timeZone.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timeZone.trim() }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
};

export const resolveJingleTimezone = (
  jingle?: Pick<ScheduledJingleConfig, 'timezone'> | null,
  locationTimezone?: string | null
): string => {
  if (isValidIanaTimezone(jingle?.timezone)) return jingle.timezone.trim();
  if (isValidIanaTimezone(locationTimezone)) return locationTimezone.trim();
  return 'America/New_York';
};

export const parseTimeOfDay = (
  timeOfDay: string | undefined | null
): { hour: number; minute: number; minuteOfDay: number } | null => {
  if (!timeOfDay || typeof timeOfDay !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeOfDay.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return { hour, minute, minuteOfDay: hour * 60 + minute };
};

export const isValidMediaUrl = (url: string | undefined | null): boolean => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Extracts DST-safe local date/time components for a specific IANA timezone.
 */
export const getLocalDateParts = (now: Date, timeZone: string): LocalDateParts => {
  const safeTimeZone = isValidIanaTimezone(timeZone) ? timeZone : 'UTC';
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: safeTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(now);
  const lookup = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find(part => part.type === type)?.value ?? '';

  const year = lookup('year');
  const month = lookup('month');
  const day = lookup('day');
  const weekday = lookup('weekday');
  const rawHour = Number(lookup('hour'));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(lookup('minute'));
  const second = Number(lookup('second'));

  return {
    dateKey: `${year}-${month}-${day}`,
    dayOfWeek: WEEKDAY_MAP[weekday] ?? now.getUTCDay(),
    hour,
    minute,
    second,
    minuteOfDay: hour * 60 + minute,
  };
};

/**
 * Enforces strictly one Audio Leader screen per location.
 * Returns true only when the location has explicitly designated this exact screenId.
 */
export const isAudioLeaderForLocation = (
  screenId: string | undefined | null,
  location: Pick<Location, 'id' | 'audioConfig'> | null | undefined
): boolean => {
  const leaderId = location?.audioConfig?.audioLeaderScreenId;
  if (!screenId || !leaderId || typeof leaderId !== 'string') return false;
  return leaderId.trim() === screenId.trim();
};

const shortHash = (input: string): string => {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
};

export const buildJingleRunKey = (params: {
  locationId: string;
  screenId: string;
  dateKey: string;
  timeOfDay: string;
  mediaUrl: string;
}): string => {
  return [
    params.locationId,
    params.screenId,
    params.dateKey,
    params.timeOfDay,
    shortHash(params.mediaUrl),
  ].join('|');
};

/**
 * Once-per-day idempotency ledger backed by in-memory Set + optional Storage (localStorage).
 * Safe against restricted/unavailable storage in kiosk browsers.
 */
export class JinglePlaybackLedger {
  private memoryKeys = new Set<string>();
  private storage: StorageLike | null;

  constructor(storage?: StorageLike | null) {
    if (storage !== undefined) {
      this.storage = storage;
    } else if (typeof window !== 'undefined') {
      try {
        this.storage = window.localStorage;
      } catch {
        this.storage = null;
      }
    } else {
      this.storage = null;
    }
  }

  hasPlayed(runKey: string): boolean {
    if (this.memoryKeys.has(runKey)) return true;
    if (!this.storage) return false;
    try {
      const value = this.storage.getItem(`${JINGLE_LEDGER_STORAGE_PREFIX}${runKey}`);
      if (value !== null) {
        this.memoryKeys.add(runKey);
        return true;
      }
    } catch {
      // Storage unavailable; fall back to in-memory ledger
    }
    return false;
  }

  markPlayed(runKey: string, now = new Date()): void {
    this.memoryKeys.add(runKey);
    if (!this.storage) return;
    try {
      this.storage.setItem(`${JINGLE_LEDGER_STORAGE_PREFIX}${runKey}`, String(now.getTime()));
      this.pruneOldEntries(now.getTime());
    } catch {
      // Storage unavailable or quota exceeded; in-memory ledger still prevents same-session replay
    }
  }

  private pruneOldEntries(nowMs: number): void {
    if (!this.storage) return;
    const cutoffMs = nowMs - JINGLE_LEDGER_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const keysToRemove: string[] = [];
    for (let i = 0; i < this.storage.length; i += 1) {
      const key = this.storage.key(i);
      if (!key || !key.startsWith(JINGLE_LEDGER_STORAGE_PREFIX)) continue;
      const storedAt = Number(this.storage.getItem(key));
      if (Number.isFinite(storedAt) && storedAt < cutoffMs) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => this.storage?.removeItem(key));
  }
}

export type JingleTriggerDecision =
  | {
      shouldPlay: true;
      runKey: string;
      dateKey: string;
      timeZone: string;
      jingle: ScheduledJingleConfig;
    }
  | {
      shouldPlay: false;
      reason:
        | 'no_location'
        | 'disabled'
        | 'not_audio_leader'
        | 'invalid_media_url'
        | 'invalid_time'
        | 'day_not_scheduled'
        | 'outside_trigger_window'
        | 'already_played_today';
    };

export const shouldTriggerScheduledJingle = (input: {
  now: Date;
  screenId: string;
  location: Pick<Location, 'id' | 'timezone' | 'audioConfig'> | null | undefined;
  ledger: JinglePlaybackLedger;
  triggerWindowMinutes?: number;
}): JingleTriggerDecision => {
  const { now, screenId, location, ledger } = input;
  const triggerWindowMinutes = Math.max(1, input.triggerWindowMinutes ?? DEFAULT_JINGLE_TRIGGER_WINDOW_MINUTES);

  if (!location) return { shouldPlay: false, reason: 'no_location' };

  const rawJingle = location.audioConfig?.scheduledJingle;
  if (!rawJingle?.enabled) return { shouldPlay: false, reason: 'disabled' };

  if (!isAudioLeaderForLocation(screenId, location)) {
    return { shouldPlay: false, reason: 'not_audio_leader' };
  }

  const jingle = normalizeScheduledJingleConfig(rawJingle);
  if (!isValidMediaUrl(jingle.mediaUrl)) {
    return { shouldPlay: false, reason: 'invalid_media_url' };
  }

  const targetTime = parseTimeOfDay(rawJingle.timeOfDay);
  if (!targetTime) {
    return { shouldPlay: false, reason: 'invalid_time' };
  }

  const timeZone = resolveJingleTimezone(jingle, location.timezone);
  const local = getLocalDateParts(now, timeZone);

  if (!jingle.daysOfWeek.includes(local.dayOfWeek)) {
    return { shouldPlay: false, reason: 'day_not_scheduled' };
  }

  const deltaMinutes = local.minuteOfDay - targetTime.minuteOfDay;
  if (deltaMinutes < 0 || deltaMinutes >= triggerWindowMinutes) {
    return { shouldPlay: false, reason: 'outside_trigger_window' };
  }

  const runKey = buildJingleRunKey({
    locationId: location.id,
    screenId,
    dateKey: local.dateKey,
    timeOfDay: jingle.timeOfDay,
    mediaUrl: jingle.mediaUrl,
  });

  if (ledger.hasPlayed(runKey)) {
    return { shouldPlay: false, reason: 'already_played_today' };
  }

  return {
    shouldPlay: true,
    runKey,
    dateKey: local.dateKey,
    timeZone,
    jingle,
  };
};

export interface AudioElementLike {
  src: string;
  loop: boolean;
  preload: string;
  volume: number;
  muted: boolean;
  currentTime: number;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: 'ended' | 'error', listener: () => void, options?: { once?: boolean }): void;
  removeEventListener(type: 'ended' | 'error', listener: () => void): void;
}

export interface JingleCoordinatorLike {
  registerSource(source: {
    id: string;
    kind: 'background' | 'audio' | 'video';
    priority: number;
    volume: number;
    duckBackground: boolean;
    wantsPlayback: boolean;
    applyGain: (gain: number) => void;
    applyAllowed: (allowed: boolean) => void;
  }): () => void;
}

/**
 * Executes a single-play (loop = false) scheduled jingle with coordinator ducking
 * and crash-proof autoplay/media error handling.
 */
export const playScheduledJingleOnce = async (params: {
  sourceId: string;
  url: string;
  volume: number;
  coordinator: JingleCoordinatorLike;
  createAudio?: () => AudioElementLike;
  onStatusChange?: (status: ScheduledJingleDiagnostics['lastStatus'], errorMessage?: string) => void;
}): Promise<{ cleanup: () => void; status: ScheduledJingleDiagnostics['lastStatus'] }> => {
  const { sourceId, url, volume, coordinator, onStatusChange } = params;
  const media: AudioElementLike = params.createAudio
    ? params.createAudio()
    : new Audio();

  media.preload = 'auto';
  media.loop = false; // Strictly single-play
  media.src = url;

  let cleanedUp = false;
  let unregister: (() => void) | null = null;

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    media.removeEventListener('ended', handleEnded);
    media.removeEventListener('error', handleError);
    try {
      media.pause();
    } catch {
      // Ignore pause errors during teardown
    }
    media.src = '';
    if (unregister) {
      unregister();
      unregister = null;
    }
  };

  const handleEnded = () => {
    onStatusChange?.('completed');
    cleanup();
  };

  const handleError = () => {
    onStatusChange?.('error', 'Scheduled jingle audio failed to load or decode');
    cleanup();
  };

  media.addEventListener('ended', handleEnded, { once: true });
  media.addEventListener('error', handleError, { once: true });

  unregister = coordinator.registerSource({
    id: sourceId,
    kind: 'audio',
    priority: 100,
    volume,
    duckBackground: true,
    wantsPlayback: true,
    applyGain: (gain: number) => {
      media.volume = Math.max(0, Math.min(1, gain));
    },
    applyAllowed: (allowed: boolean) => {
      media.muted = !allowed;
    },
  });

  try {
    onStatusChange?.('playing');
    await media.play();
    return { cleanup, status: 'playing' };
  } catch (error) {
    const errName = error instanceof Error ? error.name : '';
    const errMsg = error instanceof Error ? error.message : String(error);
    const status: ScheduledJingleDiagnostics['lastStatus'] =
      errName === 'NotAllowedError' ? 'autoplay_blocked' : 'error';
    onStatusChange?.(status, errMsg || 'Playback rejected');
    cleanup();
    return { cleanup, status };
  }
};
