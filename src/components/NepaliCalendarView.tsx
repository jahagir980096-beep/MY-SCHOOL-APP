import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Sun,
  WifiOff,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import type {
  HamroPatroCalendarPayload,
  NepaliCalendarDay,
} from '../lib/hamroPatroParser';
import {
  buildOfflineFallbackCalendar,
  getCachedCalendarPayload,
  loadCalendarSyncSettings,
  saveCalendarSyncSettings,
  syncNepaliCalendarFromHamroPatro,
} from '../lib/nepaliCalendarSync';
import { NEPALI_WEEKDAYS, toNepaliDigits } from '../lib/nepalDateUtils';

const AD_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface NepaliCalendarViewProps {
  initialPayload?: HamroPatroCalendarPayload | null;
  onCalendarUpdated?: (payload: HamroPatroCalendarPayload) => void;
}

export const NepaliCalendarView: React.FC<NepaliCalendarViewProps> = ({
  initialPayload,
  onCalendarUpdated,
}) => {
  const { studyLanguage } = useSchool() as { studyLanguage?: string };
  const isEn = studyLanguage === 'english';

  const [payload, setPayload] = useState<HamroPatroCalendarPayload>(
    () => initialPayload || getCachedCalendarPayload() || buildOfflineFallbackCalendar()
  );
  const [selectedDay, setSelectedDay] = useState<NepaliCalendarDay | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [autoSync, setAutoSync] = useState(() => loadCalendarSyncSettings().autoSync);

  const loadMonth = useCallback(
    async (yearBs?: number, monthBs?: number, forceRefresh = false) => {
      setSyncing(true);
      const next = await syncNepaliCalendarFromHamroPatro({
        yearBs,
        monthBs,
        forceRefresh,
      });
      setPayload(next);
      const todayCell =
        next.month.days.find((d) => d.inMonth && d.isToday) ||
        next.month.days.find((d) => d.inMonth) ||
        null;
      setSelectedDay(todayCell);
      if (!yearBs && !monthBs) {
        onCalendarUpdated?.(next);
      }
      setSyncing(false);
    },
    [onCalendarUpdated]
  );

  useEffect(() => {
    void loadMonth(undefined, undefined, false);
  }, [loadMonth]);

  const handleToggleAutoSync = () => {
    const nextVal = !autoSync;
    setAutoSync(nextVal);
    const cur = loadCalendarSyncSettings();
    saveCalendarSyncSettings({ ...cur, autoSync: nextVal });
  };

  const monthHolidays = useMemo(
    () =>
      payload.month.days.filter(
        (d) => d.inMonth && (d.isPublicHoliday || d.isSaturday)
      ),
    [payload.month.days]
  );

  const activeDay = useMemo(
    () =>
      selectedDay ||
      payload.month.days.find((d) => d.inMonth && d.isToday) ||
      payload.month.days.find((d) => d.inMonth) ||
      null,
    [selectedDay, payload.month.days]
  );

  const todayHolidayList = payload.today.events.filter((e) => e.isHoliday);
  const lastSyncFormatted = payload.fetchedAt
    ? new Date(payload.fetchedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="mx-auto max-w-[1360px] space-y-5 pb-8">
      {/* Today Hero Status + Auto-Sync Controls */}
      <section className="rounded-3xl border border-sky-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${
                payload.today.isSchoolHoliday
                  ? 'bg-gradient-to-br from-rose-500 to-orange-500'
                  : 'bg-gradient-to-br from-emerald-600 to-teal-700'
              }`}
            >
              <CalendarCheck2 className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
                  {payload.today.bsFormatted || `${payload.month.monthNameNp} ${payload.month.yearBsNp}`}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-extrabold ${
                    payload.today.isSchoolHoliday
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                  }`}
                >
                  {payload.today.isSchoolHoliday
                    ? todayHolidayList.length > 0
                      ? `आज सार्वजनिक बिदा: ${todayHolidayList.map((h) => h.titleNp).join(' / ')}`
                      : isEn
                        ? 'Today: Weekly Holiday (Saturday)'
                        : 'आज साप्ताहिक बिदा (शनिवार)'
                    : isEn
                      ? 'Today: Regular School Day'
                      : 'आज अध्ययन दिन (विद्यालय खुला)'}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                {payload.today.adFormatted}
                {payload.today.weekdayNp ? ` · ${payload.today.weekdayNp}` : ''}
                {payload.today.tithiShort ? ` · तिथि: ${payload.today.tithiShort}` : ''}
                {payload.today.events.length > 0
                  ? ` · ${payload.today.events.map((e) => e.titleNp).join(', ')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAutoSync}
              className={`min-h-[44px] whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                autoSync
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {autoSync
                ? 'Auto-Update (Hamro Patro): ON'
                : 'Auto-Update: OFF'}
            </button>

            <button
              type="button"
              disabled={syncing}
              onClick={() =>
                void loadMonth(payload.month.yearBs, payload.month.monthBs, true)
              }
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {isEn ? 'Sync Now' : 'अहिले अपडेट गर्नुहोस्'}
            </button>

            <a
              href="https://www.hamropatro.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Hamro Patro
            </a>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium">
            {payload.source === 'hamropatro-live' ? (
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-amber-600" />
            )}
            {payload.source === 'hamropatro-live'
              ? `Live Synced from Hamro Patro (${lastSyncFormatted})`
              : 'Offline Cache Active — Live update resumes automatically online'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              सार्वजनिक बिदा / शनिवार
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 dark:text-sky-300">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
              आज (Today)
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Main 7-Column BS Month Calendar Grid */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {payload.month.monthNameNp} {payload.month.yearBsNp} · {payload.month.monthNameEn}{' '}
                {payload.month.yearBs}
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!payload.month.prev || syncing}
                onClick={() =>
                  payload.month.prev &&
                  void loadMonth(payload.month.prev.yearBs, payload.month.prev.monthBs)
                }
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                अघिल्लो
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={() => void loadMonth(undefined, undefined, false)}
                className="min-h-[42px] rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-1.5 text-xs font-extrabold text-sky-800 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
              >
                आज (Today)
              </button>
              <button
                type="button"
                disabled={!payload.month.next || syncing}
                onClick={() =>
                  payload.month.next &&
                  void loadMonth(payload.month.next.yearBs, payload.month.next.monthBs)
                }
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                अर्को
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 pb-2 text-center">
            {NEPALI_WEEKDAYS.map((wd, idx) => (
              <div
                key={wd}
                className={`rounded-xl py-2 text-xs font-extrabold ${
                  idx === 6
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <span className="hidden sm:inline">{wd}</span>
                <span className="sm:hidden">{wd.slice(0, 3)}</span>
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {payload.month.days.map((day, idx) => {
              const selected =
                activeDay &&
                activeDay.yearBs === day.yearBs &&
                activeDay.monthBs === day.monthBs &&
                activeDay.dayBs === day.dayBs;
              const isHol = day.isPublicHoliday || day.isSaturday;
              const primaryEvt = day.events.find((e) => e.isHoliday) || day.events[0];

              return (
                <button
                  key={`${day.yearBs}-${day.monthBs}-${day.dayBs}-${idx}`}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`flex min-h-[82px] flex-col justify-between rounded-2xl border p-2 text-left transition ${
                    !day.inMonth
                      ? 'border-slate-100 bg-slate-50/40 opacity-45 dark:border-slate-800/60 dark:bg-slate-900/40'
                      : day.isToday
                        ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-500/35 dark:border-sky-400 dark:bg-sky-950/55'
                        : selected
                          ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/40 dark:border-teal-400 dark:bg-teal-950/40'
                          : isHol
                            ? 'border-rose-200 bg-rose-50/75 hover:bg-rose-100/70 dark:border-rose-900/70 dark:bg-rose-950/30'
                            : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-1">
                    <span
                      className={`text-base font-extrabold leading-none sm:text-lg ${
                        isHol
                          ? 'text-rose-700 dark:text-rose-300'
                          : day.isToday
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {day.dayBsNp}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      {day.dayAd}
                    </span>
                  </div>

                  <div className="mt-1 space-y-0.5">
                    {day.tithiShort && (
                      <p className="truncate text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        {day.tithiShort}
                      </p>
                    )}
                    {primaryEvt && (
                      <p
                        className={`truncate text-[10px] font-extrabold ${
                          primaryEvt.isHoliday
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-teal-700 dark:text-teal-300'
                        }`}
                      >
                        {primaryEvt.titleNp}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Side: Selected Day Details + This Month's Holidays + Upcoming Nepal Holidays */}
        <div className="space-y-4 xl:col-span-4">
          {activeDay && (
            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  छानिएको दिनको विवरण
                </span>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                    activeDay.isSchoolHoliday
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                  }`}
                >
                  {activeDay.isSchoolHoliday ? 'बिदा (Holiday)' : 'अध्ययन दिन (Open)'}
                </span>
              </div>

              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                {activeDay.dayBsNp} {payload.month.monthNameNp} {toNepaliDigits(activeDay.yearBs)}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
                {activeDay.dayAd} {AD_SHORT[(activeDay.monthAd - 1 + 12) % 12]} {activeDay.yearAd}{' '}
                · {NEPALI_WEEKDAYS[activeDay.dayOfWeek]}
                {activeDay.tithiShort ? ` · ${activeDay.tithiShort}` : ''}
              </p>

              <div className="mt-3 space-y-2">
                {activeDay.events.length > 0 ? (
                  activeDay.events.map((ev, i) => (
                    <div
                      key={`${ev.titleNp}-${i}`}
                      className={`flex items-start gap-2 rounded-xl border p-2.5 ${
                        ev.isHoliday
                          ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100'
                          : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="text-xs font-extrabold">{ev.titleNp}</p>
                        <p className="text-[11px] opacity-80">
                          {ev.titleEn} {ev.isHoliday ? '· सार्वजनिक बिदा' : ''}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Sun className="h-4 w-4 shrink-0" />
                    {activeDay.isSaturday
                      ? 'शनिवार — नियमित साप्ताहिक बिदा'
                      : 'यस दिन कुनै विशेष सार्वजनिक बिदा छैन।'}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* This Month Holidays */}
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
              यो महिनाका बिदाहरू ({payload.month.monthNameNp})
            </h3>
            <div className="mt-3 max-h-[220px] space-y-2 overflow-y-auto pr-1">
              {monthHolidays.map((h) => {
                const holEvents = h.events.filter((e) => e.isHoliday);
                return (
                  <button
                    key={`${h.yearBs}-${h.monthBs}-${h.dayBs}`}
                    type="button"
                    onClick={() => setSelectedDay(h)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3 py-2 text-left transition hover:bg-rose-100/70 dark:border-rose-900/60 dark:bg-rose-950/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-rose-900 dark:text-rose-200">
                        {h.dayBsNp} {payload.month.monthNameNp} ({NEPALI_WEEKDAYS[h.dayOfWeek]})
                      </p>
                      <p className="truncate text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        {holEvents.length > 0
                          ? holEvents.map((e) => e.titleNp).join(', ')
                          : 'शनिवार साप्ताहिक बिदा'}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {h.dayAd} {AD_SHORT[(h.monthAd - 1 + 12) % 12]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Upcoming Official Public Holidays from Hamro Patro */}
          {payload.upcomingHolidays.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600" />
                <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  आगामी सार्वजनिक बिदाहरू (Hamro Patro)
                </h3>
              </div>
              <div className="mt-3 max-h-[260px] space-y-2 overflow-y-auto pr-1">
                {payload.upcomingHolidays.map((uh, idx) => (
                  <div
                    key={`${uh.yearBs}-${uh.monthBs}-${uh.dayBs}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-rose-700 dark:text-rose-300">
                        {uh.dayBsNp} {uh.monthNameNp} {toNepaliDigits(uh.yearBs)} ({uh.weekdayNp})
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {uh.adLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
                      {uh.titleNp}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
