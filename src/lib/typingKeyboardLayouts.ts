export type HandSide = 'left' | 'right';

export type FingerId =
  | 'left_pinky'
  | 'left_ring'
  | 'left_middle'
  | 'left_index'
  | 'right_index'
  | 'right_middle'
  | 'right_ring'
  | 'right_pinky'
  | 'right_thumb';

export interface FingerGuideMeta {
  id: FingerId;
  hand: HandSide;
  nameNe: string;
  nameEn: string;
  shortNe: string;
  shortEn: string;
  keyBgClass: string;
  keyBorderClass: string;
  badgeClass: string;
}

export const FINGER_GUIDES: Record<FingerId, FingerGuideMeta> = {
  left_pinky: {
    id: 'left_pinky',
    hand: 'left',
    nameNe: 'बायाँ हात — कान्छी औँला',
    nameEn: 'Left Hand — Pinky Finger',
    shortNe: 'बायाँ कान्छी',
    shortEn: 'L Pinky',
    keyBgClass: 'bg-amber-100/90 text-slate-900',
    keyBorderClass: 'border-amber-300',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  left_ring: {
    id: 'left_ring',
    hand: 'left',
    nameNe: 'बायाँ हात — साहिँली औँला',
    nameEn: 'Left Hand — Ring Finger',
    shortNe: 'बायाँ साहिँली',
    shortEn: 'L Ring',
    keyBgClass: 'bg-orange-100/90 text-slate-900',
    keyBorderClass: 'border-orange-300',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
  },
  left_middle: {
    id: 'left_middle',
    hand: 'left',
    nameNe: 'बायाँ हात — माझी औँला',
    nameEn: 'Left Hand — Middle Finger',
    shortNe: 'बायाँ माझी',
    shortEn: 'L Middle',
    keyBgClass: 'bg-emerald-100/90 text-slate-900',
    keyBorderClass: 'border-emerald-300',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  left_index: {
    id: 'left_index',
    hand: 'left',
    nameNe: 'बायाँ हात — चोरी औँला',
    nameEn: 'Left Hand — Index Finger',
    shortNe: 'बायाँ चोरी',
    shortEn: 'L Index',
    keyBgClass: 'bg-yellow-100/95 text-slate-900',
    keyBorderClass: 'border-yellow-400',
    badgeClass: 'bg-yellow-100 text-yellow-900 border-yellow-400',
  },
  right_index: {
    id: 'right_index',
    hand: 'right',
    nameNe: 'दायाँ हात — चोरी औँला',
    nameEn: 'Right Hand — Index Finger',
    shortNe: 'दायाँ चोरी',
    shortEn: 'R Index',
    keyBgClass: 'bg-rose-100/90 text-slate-900',
    keyBorderClass: 'border-rose-300',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  right_middle: {
    id: 'right_middle',
    hand: 'right',
    nameNe: 'दायाँ हात — माझी औँला',
    nameEn: 'Right Hand — Middle Finger',
    shortNe: 'दायाँ माझी',
    shortEn: 'R Middle',
    keyBgClass: 'bg-violet-100/90 text-slate-900',
    keyBorderClass: 'border-violet-300',
    badgeClass: 'bg-violet-100 text-violet-900 border-violet-300',
  },
  right_ring: {
    id: 'right_ring',
    hand: 'right',
    nameNe: 'दायाँ हात — साहिँली औँला',
    nameEn: 'Right Hand — Ring Finger',
    shortNe: 'दायाँ साहिँली',
    shortEn: 'R Ring',
    keyBgClass: 'bg-orange-200/80 text-slate-900',
    keyBorderClass: 'border-orange-400',
    badgeClass: 'bg-orange-200 text-orange-950 border-orange-400',
  },
  right_pinky: {
    id: 'right_pinky',
    hand: 'right',
    nameNe: 'दायाँ हात — कान्छी औँला',
    nameEn: 'Right Hand — Pinky Finger',
    shortNe: 'दायाँ कान्छी',
    shortEn: 'R Pinky',
    keyBgClass: 'bg-stone-200/90 text-slate-900',
    keyBorderClass: 'border-stone-400',
    badgeClass: 'bg-stone-200 text-stone-900 border-stone-400',
  },
  right_thumb: {
    id: 'right_thumb',
    hand: 'right',
    nameNe: 'दायाँ हात — बुढी औँला (Spacebar)',
    nameEn: 'Right Hand — Thumb (Spacebar)',
    shortNe: 'दायाँ बुढी औँला',
    shortEn: 'R Thumb',
    keyBgClass: 'bg-amber-800/85 text-white',
    keyBorderClass: 'border-amber-900',
    badgeClass: 'bg-amber-800 text-white border-amber-900',
  },
};

export interface PhysicalKeyDef {
  /** Standard KeyboardEvent.code (e.g. 'KeyA', 'Digit1', 'Space') */
  code: string;
  /** Physical QWERTY base character */
  enNormal: string;
  /** Physical QWERTY shifted character */
  enShift: string;
  /** Authentic Nepali Traditional base character */
  neNormal: string;
  /** Authentic Nepali Traditional shifted character */
  neShift: string;
  /** Finger zone matching the Nepali & English touch-typing chart */
  finger: FingerId;
  /** Special action key if non-character */
  action?: 'backspace' | 'tab' | 'caps' | 'enter' | 'shift_left' | 'shift_right' | 'space';
  /** Relative width flex weight */
  widthClass?: string;
  /** True for F and J home-row tactile bumps */
  isHomeBump?: boolean;
  /** Physical key legend shown in corner during Nepali mode */
  physicalLabel: string;
}

export const KEYBOARD_ROWS: PhysicalKeyDef[][] = [
  // Row 1: Number Row
  [
    { code: 'Backquote', enNormal: '`', enShift: '~', neNormal: 'ञ', neShift: 'ञ्', finger: 'left_pinky', physicalLabel: '`' },
    { code: 'Digit1', enNormal: '1', enShift: '!', neNormal: 'ज्ञ', neShift: '१', finger: 'left_pinky', physicalLabel: '1' },
    { code: 'Digit2', enNormal: '2', enShift: '@', neNormal: 'द', neShift: '२', finger: 'left_ring', physicalLabel: '2' },
    { code: 'Digit3', enNormal: '3', enShift: '#', neNormal: 'घ', neShift: '३', finger: 'left_middle', physicalLabel: '3' },
    { code: 'Digit4', enNormal: '4', enShift: '$', neNormal: 'द्ध', neShift: '४', finger: 'left_index', physicalLabel: '4' },
    { code: 'Digit5', enNormal: '5', enShift: '%', neNormal: 'छ', neShift: '५', finger: 'left_index', physicalLabel: '5' },
    { code: 'Digit6', enNormal: '6', enShift: '^', neNormal: 'ट', neShift: '६', finger: 'right_index', physicalLabel: '6' },
    { code: 'Digit7', enNormal: '7', enShift: '&', neNormal: 'ठ', neShift: '७', finger: 'right_index', physicalLabel: '7' },
    { code: 'Digit8', enNormal: '8', enShift: '*', neNormal: 'ड', neShift: '८', finger: 'right_middle', physicalLabel: '8' },
    { code: 'Digit9', enNormal: '9', enShift: '(', neNormal: 'ढ', neShift: '९', finger: 'right_ring', physicalLabel: '9' },
    { code: 'Digit0', enNormal: '0', enShift: ')', neNormal: 'ण', neShift: '०', finger: 'right_pinky', physicalLabel: '0' },
    { code: 'Minus', enNormal: '-', enShift: '_', neNormal: '(', neShift: ')', finger: 'right_pinky', physicalLabel: '-' },
    { code: 'Equal', enNormal: '=', enShift: '+', neNormal: '.', neShift: '+', finger: 'right_pinky', physicalLabel: '=' },
    { code: 'Backslash', enNormal: '\\', enShift: '|', neNormal: '्', neShift: '्र', finger: 'right_pinky', physicalLabel: '\\' },
    { code: 'Backspace', enNormal: '⌫', enShift: '⌫', neNormal: '⌫', neShift: '⌫', finger: 'right_pinky', action: 'backspace', widthClass: 'min-w-[54px] sm:min-w-[68px]', physicalLabel: 'Bksp' },
  ],
  // Row 2: Top Row (QWERTY)
  [
    { code: 'Tab', enNormal: 'Tab', enShift: 'Tab', neNormal: 'Tab', neShift: 'Tab', finger: 'left_pinky', action: 'tab', widthClass: 'min-w-[46px] sm:min-w-[56px]', physicalLabel: 'Tab' },
    { code: 'KeyQ', enNormal: 'q', enShift: 'Q', neNormal: 'त्र', neShift: 'त्त', finger: 'left_pinky', physicalLabel: 'Q' },
    { code: 'KeyW', enNormal: 'w', enShift: 'W', neNormal: 'ध', neShift: 'ध्', finger: 'left_ring', physicalLabel: 'W' },
    { code: 'KeyE', enNormal: 'e', enShift: 'E', neNormal: 'भ', neShift: 'भ्', finger: 'left_middle', physicalLabel: 'E' },
    { code: 'KeyR', enNormal: 'r', enShift: 'R', neNormal: 'च', neShift: 'च्', finger: 'left_index', physicalLabel: 'R' },
    { code: 'KeyT', enNormal: 't', enShift: 'T', neNormal: 'त', neShift: 'त्', finger: 'left_index', physicalLabel: 'T' },
    { code: 'KeyY', enNormal: 'y', enShift: 'Y', neNormal: 'थ', neShift: 'थ्', finger: 'right_index', physicalLabel: 'Y' },
    { code: 'KeyU', enNormal: 'u', enShift: 'U', neNormal: 'ग', neShift: 'ग्', finger: 'right_index', physicalLabel: 'U' },
    { code: 'KeyI', enNormal: 'i', enShift: 'I', neNormal: 'ष', neShift: 'क्ष', finger: 'right_middle', physicalLabel: 'I' },
    { code: 'KeyO', enNormal: 'o', enShift: 'O', neNormal: 'य', neShift: 'इ', finger: 'right_ring', physicalLabel: 'O' },
    { code: 'KeyP', enNormal: 'p', enShift: 'P', neNormal: 'उ', neShift: 'ए', finger: 'right_pinky', physicalLabel: 'P' },
    { code: 'BracketLeft', enNormal: '[', enShift: '{', neNormal: 'ृ', neShift: 'र्', finger: 'right_pinky', physicalLabel: '[' },
    { code: 'BracketRight', enNormal: ']', enShift: '}', neNormal: 'े', neShift: 'ै', finger: 'right_pinky', physicalLabel: ']' },
  ],
  // Row 3: Home Row (ASDFGHJKL)
  [
    { code: 'CapsLock', enNormal: 'Caps', enShift: 'Caps', neNormal: 'Caps', neShift: 'Caps', finger: 'left_pinky', action: 'caps', widthClass: 'min-w-[54px] sm:min-w-[68px]', physicalLabel: 'Caps' },
    { code: 'KeyA', enNormal: 'a', enShift: 'A', neNormal: 'ब', neShift: 'ब्', finger: 'left_pinky', physicalLabel: 'A' },
    { code: 'KeyS', enNormal: 's', enShift: 'S', neNormal: 'क', neShift: 'क्', finger: 'left_ring', physicalLabel: 'S' },
    { code: 'KeyD', enNormal: 'd', enShift: 'D', neNormal: 'म', neShift: 'म्', finger: 'left_middle', physicalLabel: 'D' },
    { code: 'KeyF', enNormal: 'f', enShift: 'F', neNormal: 'ा', neShift: 'ँ', finger: 'left_index', isHomeBump: true, physicalLabel: 'F' },
    { code: 'KeyG', enNormal: 'g', enShift: 'G', neNormal: 'न', neShift: 'न्', finger: 'left_index', physicalLabel: 'G' },
    { code: 'KeyH', enNormal: 'h', enShift: 'H', neNormal: 'ज', neShift: 'ज्', finger: 'right_index', physicalLabel: 'H' },
    { code: 'KeyJ', enNormal: 'j', enShift: 'J', neNormal: 'व', neShift: 'व्', finger: 'right_index', isHomeBump: true, physicalLabel: 'J' },
    { code: 'KeyK', enNormal: 'k', enShift: 'K', neNormal: 'प', neShift: 'प्', finger: 'right_middle', physicalLabel: 'K' },
    { code: 'KeyL', enNormal: 'l', enShift: 'L', neNormal: 'ि', neShift: 'ी', finger: 'right_ring', physicalLabel: 'L' },
    { code: 'Semicolon', enNormal: ';', enShift: ':', neNormal: 'स', neShift: 'स्', finger: 'right_pinky', physicalLabel: ';' },
    { code: 'Quote', enNormal: "'", enShift: '"', neNormal: 'ु', neShift: 'ू', finger: 'right_pinky', physicalLabel: "'" },
    { code: 'Enter', enNormal: 'Enter', enShift: 'Enter', neNormal: 'Enter', neShift: 'Enter', finger: 'right_pinky', action: 'enter', widthClass: 'min-w-[54px] sm:min-w-[72px]', physicalLabel: 'Enter' },
  ],
  // Row 4: Bottom Row (ZXCVBNM)
  [
    { code: 'ShiftLeft', enNormal: 'Shift', enShift: 'Shift', neNormal: 'Shift', neShift: 'Shift', finger: 'left_pinky', action: 'shift_left', widthClass: 'min-w-[60px] sm:min-w-[78px]', physicalLabel: 'Shift' },
    { code: 'KeyZ', enNormal: 'z', enShift: 'Z', neNormal: 'श', neShift: 'श्', finger: 'left_pinky', physicalLabel: 'Z' },
    { code: 'KeyX', enNormal: 'x', enShift: 'X', neNormal: 'ह', neShift: 'ह्', finger: 'left_ring', physicalLabel: 'X' },
    { code: 'KeyC', enNormal: 'c', enShift: 'C', neNormal: 'अ', neShift: 'ऋ', finger: 'left_middle', physicalLabel: 'C' },
    { code: 'KeyV', enNormal: 'v', enShift: 'V', neNormal: 'ख', neShift: 'ख्', finger: 'left_index', physicalLabel: 'V' },
    { code: 'KeyB', enNormal: 'b', enShift: 'B', neNormal: 'द', neShift: 'द्य', finger: 'left_index', physicalLabel: 'B' },
    { code: 'KeyN', enNormal: 'n', enShift: 'N', neNormal: 'ल', neShift: 'ल्', finger: 'right_index', physicalLabel: 'N' },
    { code: 'KeyM', enNormal: 'm', enShift: 'M', neNormal: 'ं', neShift: 'ः', finger: 'right_index', physicalLabel: 'M' },
    { code: 'Comma', enNormal: ',', enShift: '<', neNormal: ',', neShift: '?', finger: 'right_middle', physicalLabel: ',' },
    { code: 'Period', enNormal: '.', enShift: '>', neNormal: '।', neShift: 'श्र', finger: 'right_ring', physicalLabel: '.' },
    { code: 'Slash', enNormal: '/', enShift: '?', neNormal: 'र', neShift: 'रु', finger: 'right_pinky', physicalLabel: '/' },
    { code: 'ShiftRight', enNormal: 'Shift', enShift: 'Shift', neNormal: 'Shift', neShift: 'Shift', finger: 'right_pinky', action: 'shift_right', widthClass: 'min-w-[60px] sm:min-w-[78px]', physicalLabel: 'Shift' },
  ],
  // Row 5: Spacebar Row
  [
    { code: 'Space', enNormal: ' ', enShift: ' ', neNormal: ' ', neShift: ' ', finger: 'right_thumb', action: 'space', widthClass: 'w-full max-w-[360px]', physicalLabel: 'Space' },
  ],
];

/** Extra Nepali Unicode characters / combined vowels (Preeti Alt / Vowel combos) */
export interface ExtraNepaliKey {
  char: string;
  hintNe: string;
  hintEn: string;
  finger: FingerId;
}

export const EXTRA_NEPALI_KEYS: ExtraNepaliKey[] = [
  { char: 'आ', hintNe: 'C + F (अ + ा)', hintEn: 'C + F (अ + ा)', finger: 'left_middle' },
  { char: 'ई', hintNe: 'Shift+O + Shift+[', hintEn: 'Shift+O + Shift+[', finger: 'right_ring' },
  { char: 'ऊ', hintNe: 'P + Shift+\'', hintEn: 'P + Shift+\'', finger: 'right_pinky' },
  { char: 'ऐ', hintNe: 'Shift+P + ]', hintEn: 'Shift+P + ]', finger: 'right_pinky' },
  { char: 'ओ', hintNe: 'C + F + ]', hintEn: 'C + F + ]', finger: 'left_middle' },
  { char: 'औ', hintNe: 'C + F + Shift+]', hintEn: 'C + F + Shift+]', finger: 'left_middle' },
  { char: 'ो', hintNe: 'F + ] (ा + े)', hintEn: 'F + ] (ा + े)', finger: 'left_index' },
  { char: 'ौ', hintNe: 'F + Shift+] (ा + ै)', hintEn: 'F + Shift+] (ा + ै)', finger: 'left_index' },
  { char: 'ङ', hintNe: 'Alt+0170 / टच', hintEn: 'Alt+0170 / Tap', finger: 'right_index' },
  { char: 'झ', hintNe: 'Alt+0137 / टच', hintEn: 'Alt+0137 / Tap', finger: 'left_index' },
  { char: 'फ', hintNe: 'Alt+0136 / टच', hintEn: 'Alt+0136 / Tap', finger: 'right_middle' },
  { char: 'ॐ', hintNe: 'Alt+0231 / टच', hintEn: 'Alt+0231 / Tap', finger: 'left_pinky' },
];

export const ALL_PHYSICAL_KEYS: PhysicalKeyDef[] = KEYBOARD_ROWS.flat();

const CODE_MAP = new Map<string, PhysicalKeyDef>(
  ALL_PHYSICAL_KEYS.map((k) => [k.code, k])
);

export function getKeyDefByCode(code: string): PhysicalKeyDef | undefined {
  return CODE_MAP.get(code);
}

/**
 * Resolve what text a physical key produces in Nepali Traditional or English QWERTY mode.
 */
export function resolveKeyOutput(
  keyDef: PhysicalKeyDef,
  lang: 'en' | 'ne',
  shiftActive: boolean,
  capsLockActive: boolean
): string {
  if (keyDef.action === 'space') return ' ';
  if (keyDef.action) return '';

  if (lang === 'en') {
    const isLetter = /^[a-z]$/.test(keyDef.enNormal);
    if (isLetter) {
      const upper = shiftActive !== capsLockActive;
      return upper ? keyDef.enShift : keyDef.enNormal;
    }
    return shiftActive ? keyDef.enShift : keyDef.enNormal;
  }

  return shiftActive ? keyDef.neShift : keyDef.neNormal;
}

/**
 * Smart Unicode vowel composition for Nepali Traditional keystrokes
 * so typing `अ` + `ा` produces `आ`, `ा` + `े` produces `ो`, `ए` + `े` produces `ऐ`, etc.
 */
export function appendNepaliWithComposition(current: string, addition: string): string {
  if (!addition) return current;
  if (!current) return addition;

  const last = current.slice(-1);
  const rest = current.slice(0, -1);

  if (last === 'अ' && addition === 'ा') return `${rest}आ`;
  if (last === 'आ' && addition === 'े') return `${rest}ओ`;
  if (last === 'आ' && addition === 'ै') return `${rest}औ`;
  if (last === 'ए' && addition === 'े') return `${rest}ऐ`;
  if (last === 'इ' && addition === 'र्') return `${rest}ई`;
  if (last === 'उ' && addition === 'ू') return `${rest}ऊ`;
  if (last === 'ा' && addition === 'े') return `${rest}ो`;
  if (last === 'ा' && addition === 'ै') return `${rest}ौ`;

  return current + addition;
}

export interface NextKeyHint {
  targetChar: string;
  keyDef: PhysicalKeyDef | null;
  extraKey: ExtraNepaliKey | null;
  needsShift: boolean;
  finger: FingerGuideMeta;
  instructionNe: string;
  instructionEn: string;
}

/**
 * Find the exact key, Shift requirement, and Finger Guidance for the next expected character.
 */
export function getNextKeyHint(
  targetText: string,
  cursorIndex: number,
  lang: 'en' | 'ne'
): NextKeyHint | null {
  if (cursorIndex >= targetText.length) return null;

  // For Nepali conjunct outputs on a single key (e.g. 'क्ष', 'त्र', 'ज्ञ', 'श्र', 'द्ध', 'द्य', 'रु', 'क्त', 'क्', 'म्', ...)
  if (lang === 'ne') {
    const slice3 = targetText.slice(cursorIndex, cursorIndex + 3);
    const slice2 = targetText.slice(cursorIndex, cursorIndex + 2);
    const slice1 = targetText[cursorIndex];

    for (const candidate of [slice3, slice2, slice1]) {
      if (!candidate) continue;
      for (const k of ALL_PHYSICAL_KEYS) {
        if (k.action && k.action !== 'space') continue;
        if (k.neNormal === candidate) {
          const finger = FINGER_GUIDES[k.finger];
          const label = k.action === 'space' ? 'Spacebar' : `${k.physicalLabel} (${k.neNormal})`;
          return {
            targetChar: candidate,
            keyDef: k,
            extraKey: null,
            needsShift: false,
            finger,
            instructionNe:
              k.action === 'space'
                ? 'Spacebar थिच्नुहोस् — दायाँ हातको बुढी औँला'
                : `Key [${label}] थिच्नुहोस् — ${finger.nameNe}`,
            instructionEn:
              k.action === 'space'
                ? 'Press Spacebar — Right Hand Thumb'
                : `Press [${label}] — ${finger.nameEn}`,
          };
        }
        if (k.neShift === candidate && k.neShift !== k.neNormal) {
          const finger = FINGER_GUIDES[k.finger];
          return {
            targetChar: candidate,
            keyDef: k,
            extraKey: null,
            needsShift: true,
            finger,
            instructionNe: `Shift + [${k.physicalLabel}] (${k.neShift}) थिच्नुहोस् — ${finger.nameNe}`,
            instructionEn: `Press Shift + [${k.physicalLabel}] (${k.neShift}) — ${finger.nameEn}`,
          };
        }
      }
    }

    const extra = EXTRA_NEPALI_KEYS.find((item) => item.char === slice1);
    if (extra) {
      const finger = FINGER_GUIDES[extra.finger];
      return {
        targetChar: slice1,
        keyDef: null,
        extraKey: extra,
        needsShift: false,
        finger,
        instructionNe: `[${extra.char}] थिच्नुहोस् (${extra.hintNe}) — ${finger.nameNe}`,
        instructionEn: `Tap [${extra.char}] (${extra.hintEn}) — ${finger.nameEn}`,
      };
    }

    return {
      targetChar: slice1,
      keyDef: null,
      extraKey: null,
      needsShift: false,
      finger: FINGER_GUIDES.right_index,
      instructionNe: `अक्षर "${slice1}" टाइप गर्नुहोस्`,
      instructionEn: `Type character "${slice1}"`,
    };
  }

  // English QWERTY lookup
  const ch = targetText[cursorIndex];
  for (const k of ALL_PHYSICAL_KEYS) {
    if (k.action && k.action !== 'space') continue;
    if (k.enNormal === ch) {
      const finger = FINGER_GUIDES[k.finger];
      const label = k.action === 'space' ? 'Spacebar' : k.enNormal;
      return {
        targetChar: ch,
        keyDef: k,
        extraKey: null,
        needsShift: false,
        finger,
        instructionNe:
          k.action === 'space'
            ? 'Spacebar थिच्नुहोस् — दायाँ हातको बुढी औँला'
            : `Key [${label}] थिच्नुहोस् — ${finger.nameNe}`,
        instructionEn:
          k.action === 'space'
            ? 'Press Spacebar — Right Hand Thumb'
            : `Press [${label}] — ${finger.nameEn}`,
      };
    }
    if (k.enShift === ch && k.enShift !== k.enNormal) {
      const finger = FINGER_GUIDES[k.finger];
      return {
        targetChar: ch,
        keyDef: k,
        extraKey: null,
        needsShift: true,
        finger,
        instructionNe: `Shift + [${k.physicalLabel}] (${ch}) थिच्नुहोस् — ${finger.nameNe}`,
        instructionEn: `Press Shift + [${k.physicalLabel}] (${ch}) — ${finger.nameEn}`,
      };
    }
  }

  return {
    targetChar: ch,
    keyDef: null,
    extraKey: null,
    needsShift: false,
    finger: FINGER_GUIDES.right_index,
    instructionNe: `अक्षर "${ch}" टाइप गर्नुहोस्`,
    instructionEn: `Type character "${ch}"`,
  };
}

export type TypingPracticeMode = 'home_row' | 'alphabet' | 'words' | 'paragraph' | 'speed_test';

export const TYPING_EXERCISES: Record<'en' | 'ne', Record<TypingPracticeMode, string[]>> = {
  en: {
    home_row: [
      'asdf jkl; asdf jkl; fjdk slaj fjdk slaj',
      'dad sad lad ask fall flask glass half glad',
      'a sad lad had a glass flask; dad asks all',
    ],
    alphabet: [
      'a b c d e f g h i j k l m n o p q r s t u v w x y z',
      'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z',
      'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz',
      '0 1 2 3 4 5 6 7 8 9 ! @ # $ % & * ( ) - + = , . ? /',
    ],
    words: [
      'computer monitor keyboard mouse printer scanner speaker',
      'My Smart School helps students learn English and Nepali daily.',
      'Practice Home Row keys A S D F and J K L ; for fast typing!',
    ],
    paragraph: [
      'A computer is an electronic machine that accepts data as input, processes it inside the CPU, and shows useful results on the monitor. Good typing speed and accuracy save time in school work.',
      'The Internet connects millions of computers around the world. Students use web browsers and search engines to learn new topics, send emails politely, and practice safe online habits every day.',
    ],
    speed_test: [
      'The quick brown fox jumps over the lazy dog 1234567890. My Smart School students practice touch typing with all ten fingers every single day to build high speed and clean accuracy.',
      'Computers help us read digital books, draw pictures, solve math problems, and write neat homework. Keep your fingers on ASDF and JKL; and look at the screen while typing.',
    ],
  },
  ne: {
    home_row: [
      'ब क म न ज व प स ब क म न ज व प स',
      'कम मन जन वन बल पल कल नल जल सल',
      'कमन पवन सफल भवन नमन जतन रतन कमल',
    ],
    alphabet: [
      'क ख ग घ च छ ज ट ठ ड ढ ण त थ द ध न',
      'प ब भ म य र ल व श ष स ह क्ष त्र ज्ञ',
      '१ २ ३ ४ ५ ६ ७ ८ ९ ० अ आ इ ई उ ऊ ए ऐ ओ औ',
    ],
    words: [
      'कलम किताब विद्यालय घर पानी घाम नेपाल हिमाल',
      'मेरो विद्यालय सुन्दर छ। हामी कम्प्युटर सिक्छौँ।',
      'नियमित अभ्यासले नेपाली टाइपिङ छिटो र शुद्ध हुन्छ।',
    ],
    paragraph: [
      'कम्प्युटर एक आधुनिक यन्त्र हो। यसले किबोर्ड र माउसबाट जानकारी लिन्छ, सीपीयूमा प्रशोधन गर्छ र मोनिटरमा नतिजा देखाउँछ।',
      'नियमित टाइपिङ अभ्यासले नेपाली र अङ्ग्रेजी दुवै भाषामा छिटो र शुद्ध लेख्ने सीप बढाउँछ। आजैदेखि सही औँला राखेर अभ्यास सुरु गरौँ।',
    ],
    speed_test: [
      'नेपाल सुन्दर हिमाली देश हो। हामी विद्यालयमा नेपाली, अङ्ग्रेजी, गणित, विज्ञान र कम्प्युटर पढ्छौँ। सही औँला राखेर अभ्यास गर्दा टाइपिङ गति र शुद्धता दुवै छिटो बढ्छ।',
      'किबोर्डमा बायाँ हातका औँला ब क म न र दायाँ हातका औँला ज व प स मा राख्नुहोस्। स्पेसबार सधैँ दायाँ हातको बुढी औँलाले मात्र थिच्नुहोस्।',
    ],
  },
};
