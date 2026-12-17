export interface NepaliCalendarEvent {
  titleNp: string;
  titleEn: string;
  isHoliday: boolean;
}

export interface NepaliCalendarDay {
  yearBs: number;
  monthBs: number;
  dayBs: number;
  dayBsNp: string;
  yearAd: number;
  monthAd: number;
  dayAd: number;
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  inMonth: boolean;
  isToday: boolean;
  isSaturday: boolean;
  isPublicHoliday: boolean;
  isSchoolHoliday: boolean;
  tithiShort: string;
  events: NepaliCalendarEvent[];
}

export interface NepaliCalendarMonth {
  yearBs: number;
  monthBs: number;
  yearBsNp: string;
  monthNameNp: string;
  monthNameEn: string;
  daysInMonth: number;
  days: NepaliCalendarDay[];
  prev: { yearBs: number; monthBs: number } | null;
  next: { yearBs: number; monthBs: number } | null;
}

export interface NepaliUpcomingHoliday {
  yearBs: number;
  monthBs: number;
  dayBs: number;
  dayBsNp: string;
  monthNameNp: string;
  monthNameEn: string;
  titleNp: string;
  titleEn: string;
  weekdayNp: string;
  weekdayEn: string;
  adLabel: string;
}

export interface HamroPatroTodaySummary {
  yearBs: number;
  monthBs: number;
  dayBs: number;
  bsFormatted: string;
  adFormatted: string;
  weekdayNp: string;
  weekdayEn: string;
  tithiShort: string;
  isSaturday: boolean;
  isPublicHoliday: boolean;
  isSchoolHoliday: boolean;
  events: NepaliCalendarEvent[];
}

export interface HamroPatroCalendarPayload {
  source: 'hamropatro-live' | 'offline-fallback';
  sourceUrl: string;
  fetchedAt: number;
  today: HamroPatroTodaySummary;
  month: NepaliCalendarMonth;
  upcomingHolidays: NepaliUpcomingHoliday[];
}

interface RawHpEvent {
  titleNp?: string;
  titleEn?: string;
  isHoliday?: boolean;
}

interface RawHpDay {
  year_ad?: number;
  month_ad?: number;
  day_ad?: number;
  year_bs?: number;
  month_bs?: number;
  day_bs?: number;
  dayOfWeek?: number;
  inMonth?: boolean;
  dayBsNp?: string;
  isToday?: boolean;
  tithiShort?: string;
  patroEvent?: {
    items?: RawHpEvent[];
  };
}

interface RawHpMonth {
  yearBs?: number;
  monthBs?: number;
  yearBsNp?: string;
  monthNameNp?: string;
  monthNameEn?: string;
  daysInMonth?: number;
  days?: RawHpDay[];
  prev?: { yearBs?: number; monthBs?: number } | null;
  next?: { yearBs?: number; monthBs?: number } | null;
}

interface RawHpUpcomingHoliday {
  yearBs?: number;
  monthBs?: number;
  dayBs?: number;
  dayBsNp?: string;
  monthNameNp?: string;
  monthNameEn?: string;
  titleNp?: string;
  titleEn?: string;
  weekdayNp?: string;
  weekdayEn?: string;
  adLabel?: string;
}

interface RawHpBootstrap {
  today?: {
    year_bs?: number;
    month_bs?: number;
    date_bs?: number;
    bsFormatted?: string;
    adFormatted?: string;
    weekdayNp?: string;
    weekdayEn?: string;
    day?: number;
  };
  data?: {
    calendar?: {
      initialMonths?: RawHpMonth[];
      initialIndex?: number;
      todayDetail?: RawHpDay;
      upcomingHolidays?: RawHpUpcomingHoliday[];
    };
  };
}

function normalizeDay(raw: RawHpDay): NepaliCalendarDay {
  const events: NepaliCalendarEvent[] = Array.isArray(raw.patroEvent?.items)
    ? raw.patroEvent.items
        .filter((e) => Boolean(e && (e.titleNp || e.titleEn)))
        .map((e) => ({
          titleNp: String(e.titleNp || e.titleEn || '').trim(),
          titleEn: String(e.titleEn || e.titleNp || '').trim(),
          isHoliday: Boolean(e.isHoliday),
        }))
    : [];
  const dayOfWeek = Number(raw.dayOfWeek ?? 0);
  const isSaturday = dayOfWeek === 6;
  const isPublicHoliday = events.some((e) => e.isHoliday);

  return {
    yearBs: Number(raw.year_bs ?? 2083),
    monthBs: Number(raw.month_bs ?? 1),
    dayBs: Number(raw.day_bs ?? 1),
    dayBsNp: String(raw.dayBsNp || raw.day_bs || '1'),
    yearAd: Number(raw.year_ad ?? 2026),
    monthAd: Number(raw.month_ad ?? 1),
    dayAd: Number(raw.day_ad ?? 1),
    dayOfWeek,
    inMonth: Boolean(raw.inMonth),
    isToday: Boolean(raw.isToday),
    isSaturday,
    isPublicHoliday,
    isSchoolHoliday: isSaturday || isPublicHoliday,
    tithiShort: String(raw.tithiShort || '').trim(),
    events,
  };
}

export function parseHamroPatroHtml(
  html: string,
  sourceUrl: string,
  targetYearBs?: number,
  targetMonthBs?: number
): HamroPatroCalendarPayload {
  const match = html.match(/<script[^>]*id=["']hp-bootstrap["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!match || !match[1]) {
    throw new Error('Hamro Patro bootstrap payload not found.');
  }

  const parsed = JSON.parse(match[1]) as RawHpBootstrap;
  const cal = parsed.data?.calendar;
  const months = cal?.initialMonths || [];
  if (!Array.isArray(months) || months.length === 0) {
    throw new Error('Hamro Patro monthly grid data not found.');
  }

  const matchedMonth =
    (targetYearBs && targetMonthBs
      ? months.find((m) => m.yearBs === targetYearBs && m.monthBs === targetMonthBs)
      : undefined) ||
    months[cal?.initialIndex ?? 1] ||
    months[0];

  const todayDetailRaw = cal?.todayDetail || {};
  const normalizedTodayDay = normalizeDay(todayDetailRaw);
  const todayMeta = parsed.today || {};

  const month: NepaliCalendarMonth = {
    yearBs: Number(matchedMonth.yearBs ?? normalizedTodayDay.yearBs),
    monthBs: Number(matchedMonth.monthBs ?? normalizedTodayDay.monthBs),
    yearBsNp: String(matchedMonth.yearBsNp || matchedMonth.yearBs || ''),
    monthNameNp: String(matchedMonth.monthNameNp || ''),
    monthNameEn: String(matchedMonth.monthNameEn || ''),
    daysInMonth: Number(matchedMonth.daysInMonth ?? 30),
    days: Array.isArray(matchedMonth.days) ? matchedMonth.days.map(normalizeDay) : [],
    prev:
      matchedMonth.prev?.yearBs && matchedMonth.prev?.monthBs
        ? { yearBs: matchedMonth.prev.yearBs, monthBs: matchedMonth.prev.monthBs }
        : null,
    next:
      matchedMonth.next?.yearBs && matchedMonth.next?.monthBs
        ? { yearBs: matchedMonth.next.yearBs, monthBs: matchedMonth.next.monthBs }
        : null,
  };

  const upcomingHolidays: NepaliUpcomingHoliday[] = Array.isArray(cal?.upcomingHolidays)
    ? cal.upcomingHolidays.slice(0, 12).map((h) => ({
        yearBs: Number(h.yearBs ?? month.yearBs),
        monthBs: Number(h.monthBs ?? month.monthBs),
        dayBs: Number(h.dayBs ?? 1),
        dayBsNp: String(h.dayBsNp || h.dayBs || '1'),
        monthNameNp: String(h.monthNameNp || ''),
        monthNameEn: String(h.monthNameEn || ''),
        titleNp: String(h.titleNp || h.titleEn || ''),
        titleEn: String(h.titleEn || h.titleNp || ''),
        weekdayNp: String(h.weekdayNp || ''),
        weekdayEn: String(h.weekdayEn || ''),
        adLabel: String(h.adLabel || ''),
      }))
    : [];

  return {
    source: 'hamropatro-live',
    sourceUrl,
    fetchedAt: Date.now(),
    today: {
      yearBs: Number(todayMeta.year_bs ?? normalizedTodayDay.yearBs),
      monthBs: Number(todayMeta.month_bs ?? normalizedTodayDay.monthBs),
      dayBs: Number(todayMeta.date_bs ?? normalizedTodayDay.dayBs),
      bsFormatted: String(todayMeta.bsFormatted || ''),
      adFormatted: String(todayMeta.adFormatted || ''),
      weekdayNp: String(todayMeta.weekdayNp || ''),
      weekdayEn: String(todayMeta.weekdayEn || ''),
      tithiShort: normalizedTodayDay.tithiShort,
      isSaturday: normalizedTodayDay.isSaturday,
      isPublicHoliday: normalizedTodayDay.isPublicHoliday,
      isSchoolHoliday: normalizedTodayDay.isSchoolHoliday,
      events: normalizedTodayDay.events,
    },
    month,
    upcomingHolidays,
  };
}

export async function fetchHamroPatroCalendarFromUpstream(
  yearBs?: number,
  monthBs?: number
): Promise<HamroPatroCalendarPayload> {
  const hasTarget =
    typeof yearBs === 'number' &&
    Number.isInteger(yearBs) &&
    yearBs >= 2070 &&
    yearBs <= 2095 &&
    typeof monthBs === 'number' &&
    Number.isInteger(monthBs) &&
    monthBs >= 1 &&
    monthBs <= 12;

  const targetUrl = hasTarget
    ? `https://www.hamropatro.com/calendar/${yearBs}/${monthBs}`
    : 'https://www.hamropatro.com/calendar';

  const res = await fetch(targetUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; MySmartSchoolNepal/1.0)',
      Accept: 'text/html,application/xhtml+xml',
    },
  });
  if (!res.ok) {
    throw new Error(`Hamro Patro returned HTTP ${res.status}`);
  }
  const html = await res.text();
  return parseHamroPatroHtml(html, targetUrl, yearBs, monthBs);
}
