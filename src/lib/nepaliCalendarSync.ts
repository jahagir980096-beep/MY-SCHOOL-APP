import {
  BS_MONTHS_EN,
  BS_MONTHS_NE,
  getNepalDateSnapshot,
  toNepaliDigits,
} from './nepalDateUtils';
import type {
  HamroPatroCalendarPayload,
  NepaliCalendarDay,
} from './hamroPatroParser';

const CACHE_KEY_PREFIX = 'mss_hamropatro_month_v1_';
const SETTINGS_KEY = 'mss_hamropatro_settings_v1';

export interface NepaliCalendarSyncSettings {
  autoSync: boolean;
  lastSyncedAt: number;
}

const DEFAULT_SETTINGS: NepaliCalendarSyncSettings = {
  autoSync: true,
  lastSyncedAt: 0,
};

export function loadCalendarSyncSettings(): NepaliCalendarSyncSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<NepaliCalendarSyncSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveCalendarSyncSettings(next: NepaliCalendarSyncSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage limits
  }
}

export function getCachedCalendarPayload(
  yearBs?: number,
  monthBs?: number
): HamroPatroCalendarPayload | null {
  try {
    const snap = getNepalDateSnapshot();
    const y = yearBs || snap.bsYear;
    const m = monthBs || snap.bsMonthIndex + 1;
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${y}_${m}`);
    if (raw) return JSON.parse(raw) as HamroPatroCalendarPayload;
    // Fallback to latest cached current month if specific key isn't present
    const curRaw = localStorage.getItem(`${CACHE_KEY_PREFIX}current`);
    if (curRaw && !yearBs && !monthBs) {
      return JSON.parse(curRaw) as HamroPatroCalendarPayload;
    }
    return null;
  } catch {
    return null;
  }
}

function saveCachedCalendarPayload(payload: HamroPatroCalendarPayload): void {
  try {
    const key = `${CACHE_KEY_PREFIX}${payload.month.yearBs}_${payload.month.monthBs}`;
    const serialized = JSON.stringify(payload);
    localStorage.setItem(key, serialized);
    localStorage.setItem(`${CACHE_KEY_PREFIX}current`, serialized);
  } catch {
    // ignore storage limits
  }
}

/**
 * Generates an accurate zero-network offline BS month fallback if Hamro Patro cache doesn't exist yet.
 */
export function buildOfflineFallbackCalendar(
  yearBs?: number,
  monthBs?: number
): HamroPatroCalendarPayload {
  const snap = getNepalDateSnapshot();
  const y = yearBs || snap.bsYear;
  const m = monthBs || snap.bsMonthIndex + 1;
  const monthIdx = Math.max(0, Math.min(11, m - 1));
  const nowNpt = new Date(Date.now() + (5 * 60 + 45) * 60 * 1000);
  const dowToday = nowNpt.getUTCDay();
  const isTodayCurrentMonth = y === snap.bsYear && m === snap.bsMonthIndex + 1;

  // Approximate first weekday of this BS month using anchor day if current month
  const startDow = isTodayCurrentMonth
    ? ((dowToday - ((snap.bsDay - 1) % 7)) + 7) % 7
    : 0;

  const daysInMonth = 30;
  const days: NepaliCalendarDay[] = [];

  for (let i = 0; i < startDow; i++) {
    days.push({
      yearBs: y,
      monthBs: m === 1 ? 12 : m - 1,
      dayBs: 28 + i,
      dayBsNp: toNepaliDigits(28 + i),
      yearAd: nowNpt.getUTCFullYear(),
      monthAd: nowNpt.getUTCMonth() + 1,
      dayAd: nowNpt.getUTCDate(),
      dayOfWeek: i,
      inMonth: false,
      isToday: false,
      isSaturday: i === 6,
      isPublicHoliday: false,
      isSchoolHoliday: i === 6,
      tithiShort: '',
      events: [],
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dow = (startDow + d - 1) % 7;
    const isToday = isTodayCurrentMonth && d === snap.bsDay;
    const isSaturday = dow === 6;
    days.push({
      yearBs: y,
      monthBs: m,
      dayBs: d,
      dayBsNp: toNepaliDigits(d),
      yearAd: nowNpt.getUTCFullYear(),
      monthAd: nowNpt.getUTCMonth() + 1,
      dayAd: nowNpt.getUTCDate(),
      dayOfWeek: dow,
      inMonth: true,
      isToday,
      isSaturday,
      isPublicHoliday: false,
      isSchoolHoliday: isSaturday,
      tithiShort: '',
      events: [],
    });
  }

  const prev = m === 1 ? { yearBs: y - 1, monthBs: 12 } : { yearBs: y, monthBs: m - 1 };
  const next = m === 12 ? { yearBs: y + 1, monthBs: 1 } : { yearBs: y, monthBs: m + 1 };

  return {
    source: 'offline-fallback',
    sourceUrl: 'https://www.hamropatro.com/',
    fetchedAt: Date.now(),
    today: {
      yearBs: snap.bsYear,
      monthBs: snap.bsMonthIndex + 1,
      dayBs: snap.bsDay,
      bsFormatted: `${BS_MONTHS_NE[snap.bsMonthIndex]} ${toNepaliDigits(snap.bsDay)}, ${toNepaliDigits(snap.bsYear)}`,
      adFormatted: snap.adFormatted,
      weekdayNp: snap.weekdayNe,
      weekdayEn: '',
      tithiShort: '',
      isSaturday: dowToday === 6,
      isPublicHoliday: false,
      isSchoolHoliday: dowToday === 6,
      events: [],
    },
    month: {
      yearBs: y,
      monthBs: m,
      yearBsNp: toNepaliDigits(y),
      monthNameNp: BS_MONTHS_NE[monthIdx] || 'बैशाख',
      monthNameEn: BS_MONTHS_EN[monthIdx] || 'Baisakh',
      daysInMonth,
      days,
      prev,
      next,
    },
    upcomingHolidays: [],
  };
}

export async function syncNepaliCalendarFromHamroPatro(options?: {
  yearBs?: number;
  monthBs?: number;
  forceRefresh?: boolean;
}): Promise<HamroPatroCalendarPayload> {
  const yearBs = options?.yearBs;
  const monthBs = options?.monthBs;
  const force = Boolean(options?.forceRefresh);

  // Use recent cache (< 6 hours old) unless forceRefresh
  if (!force) {
    const cached = getCachedCalendarPayload(yearBs, monthBs);
    if (cached && cached.source === 'hamropatro-live') {
      const ageMs = Date.now() - cached.fetchedAt;
      if (ageMs < 6 * 60 * 60 * 1000) {
        return cached;
      }
    }
  }

  try {
    const params = new URLSearchParams();
    if (yearBs && monthBs) {
      params.set('year', String(yearBs));
      params.set('month', String(monthBs));
    }
    if (force) params.set('refresh', '1');
    const qs = params.toString();
    const res = await fetch(`/api/nepali-calendar${qs ? `?${qs}` : ''}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as HamroPatroCalendarPayload;
    if (!payload?.month?.days) throw new Error('Invalid Hamro Patro payload');

    saveCachedCalendarPayload(payload);
    const settings = loadCalendarSyncSettings();
    saveCalendarSyncSettings({ ...settings, lastSyncedAt: Date.now() });
    return payload;
  } catch {
    return getCachedCalendarPayload(yearBs, monthBs) || buildOfflineFallbackCalendar(yearBs, monthBs);
  }
}

export function getTodayHolidayHeadline(
  payload: HamroPatroCalendarPayload | null,
  lang: 'ne' | 'en' | 'ur' = 'ne'
): {
  isHoliday: boolean;
  label: string;
  subLabel: string;
} {
  if (!payload) {
    const snap = getNepalDateSnapshot();
    const isSat = snap.weekdayNe === 'शनिबार';
    return {
      isHoliday: isSat,
      label: isSat
        ? lang === 'en'
          ? 'Weekly Holiday (Saturday)'
          : 'आज शनिवार साप्ताहिक बिदा'
        : snap.bsFormattedNe,
      subLabel: snap.adFormatted,
    };
  }

  const today = payload.today;
  const holidayEvent = today.events.find((e) => e.isHoliday);
  const firstEvent = today.events[0];

  if (holidayEvent) {
    return {
      isHoliday: true,
      label:
        lang === 'en'
          ? `Holiday: ${holidayEvent.titleEn}`
          : `आज बिदा: ${holidayEvent.titleNp}`,
      subLabel: `${today.bsFormatted} · ${today.tithiShort}`,
    };
  }

  if (today.isSaturday) {
    return {
      isHoliday: true,
      label:
        lang === 'en'
          ? `Saturday Holiday · ${today.bsFormatted}`
          : `आज बिदा (शनिवार) · ${today.bsFormatted}`,
      subLabel: firstEvent ? firstEvent.titleNp : today.tithiShort,
    };
  }

  return {
    isHoliday: false,
    label:
      lang === 'en'
        ? `${today.bsFormatted}${today.tithiShort ? ` · ${today.tithiShort}` : ''}`
        : `${today.bsFormatted}${today.tithiShort ? ` · ${today.tithiShort}` : ''}${
            firstEvent ? ` · ${firstEvent.titleNp}` : ''
          }`,
    subLabel: today.adFormatted,
  };
}
