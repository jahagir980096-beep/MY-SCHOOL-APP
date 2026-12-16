// Nepal Bikram Sambat (BS) <-> Gregorian (AD) Date Utility, NPT Timezone & NPR Currency Formatting

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'] as const;

export const BS_MONTHS_NE = [
  'बैशाख',
  'जेठ',
  'असार',
  'साउन',
  'भदौ',
  'असोज',
  'कार्तिक',
  'मंसिर',
  'पुस',
  'माघ',
  'फागुन',
  'चैत',
] as const;

export const BS_MONTHS_EN = [
  'Baisakh',
  'Jestha',
  'Asar',
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
] as const;

export const NEPALI_WEEKDAYS = [
  'आइतबार',
  'सोमबार',
  'मङ्गलबार',
  'बुधबार',
  'बिहीबार',
  'शुक्रबार',
  'शनिबार',
] as const;

// Official BS month lengths from 2078 BS (2021-04-14 AD) through 2088 BS
const BS_CALENDAR_MONTH_DAYS: Record<number, readonly number[]> = {
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
  2085: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2087: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
  2088: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
};

// Anchor: 2078-01-01 BS == 2021-04-14 AD
const ANCHOR_AD_UTC = Date.UTC(2021, 3, 14);

export function toNepaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)] ?? d);
}

export function formatNpr(amount: number, lang: 'ne' | 'en' = 'ne'): string {
  const rounded = Math.round(amount);
  if (lang === 'ne') {
    return `रू ${toNepaliDigits(rounded)}`;
  }
  return `NPR ${rounded}`;
}

export interface NepalDateSnapshot {
  bsYear: number;
  bsMonthIndex: number; // 0-11
  bsDay: number;
  bsFormattedNe: string;
  bsFormattedEn: string;
  adFormatted: string;
  weekdayNe: string;
  nptTimeFormatted: string;
}

export function getNepalDateSnapshot(now = new Date()): NepalDateSnapshot {
  // Compute date/time strictly in Asia/Kathmandu (UTC+5:45)
  const nptMillis = now.getTime() + (5 * 60 + 45) * 60 * 1000;
  const nptDate = new Date(nptMillis);
  const adYear = nptDate.getUTCFullYear();
  const adMonth = nptDate.getUTCMonth();
  const adDay = nptDate.getUTCDate();
  const weekday = nptDate.getUTCDay();
  const hh = nptDate.getUTCHours();
  const mm = String(nptDate.getUTCMinutes()).padStart(2, '0');
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 || 12;

  const currentAdUtc = Date.UTC(adYear, adMonth, adDay);
  let diffDays = Math.floor((currentAdUtc - ANCHOR_AD_UTC) / 86_400_000);

  let bsYear = 2078;
  let bsMonthIndex = 0;
  let bsDay = 1;

  if (diffDays >= 0) {
    outer: for (let y = 2078; y <= 2088; y++) {
      const months = BS_CALENDAR_MONTH_DAYS[y];
      for (let m = 0; m < 12; m++) {
        const daysInMonth = months[m];
        if (diffDays < daysInMonth) {
          bsYear = y;
          bsMonthIndex = m;
          bsDay = diffDays + 1;
          break outer;
        }
        diffDays -= daysInMonth;
      }
      bsYear = y + 1;
    }
  } else {
    // Fallback offset for dates before 2021
    bsYear = adYear + 57;
    bsMonthIndex = (adMonth + 8) % 12;
    bsDay = Math.min(29, adDay);
  }

  const adMonthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const bsMonthNe = BS_MONTHS_NE[bsMonthIndex] || 'बैशाख';
  const bsMonthEn = BS_MONTHS_EN[bsMonthIndex] || 'Baisakh';
  const weekdayNe = NEPALI_WEEKDAYS[weekday] || 'आइतबार';

  return {
    bsYear,
    bsMonthIndex,
    bsDay,
    bsFormattedNe: `${toNepaliDigits(bsYear)} ${bsMonthNe} ${toNepaliDigits(bsDay)} (${weekdayNe})`,
    bsFormattedEn: `${bsDay} ${bsMonthEn} ${bsYear} BS`,
    adFormatted: `${adDay} ${adMonthNames[adMonth]} ${adYear} AD`,
    weekdayNe,
    nptTimeFormatted: `${h12}:${mm} ${ampm} NPT`,
  };
}
