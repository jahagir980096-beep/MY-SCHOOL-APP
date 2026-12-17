import React from 'react';

export type CdcStickerId =
  | 'varnamala_lotus'
  | 'sun_hill_nepal'
  | 'matra_book_pen'
  | 'rhyme_kukhuri'
  | 'alphabet_apple'
  | 'greetings_namaste'
  | 'counting_abacus'
  | 'shapes_geometry'
  | 'nepal_coins'
  | 'clock_time'
  | 'family_home'
  | 'hygiene_handwash'
  | 'plant_leaf_sun'
  | 'human_body_heart'
  | 'solar_system_earth'
  | 'water_cycle'
  | 'magnet_compass'
  | 'electric_circuit'
  | 'fractions_pie'
  | 'algebra_balance'
  | 'triangle_angles'
  | 'graph_chart'
  | 'nepal_map_regions'
  | 'mountain_everest'
  | 'flag_heritage'
  | 'democracy_vote'
  | 'grammar_parts'
  | 'story_library'
  | 'science_lab'
  | 'trigonometry_ladder';

interface StickerPalette {
  bg: string;
  accent: string;
  ring: string;
}

const STICKER_PALETTES: Record<CdcStickerId, StickerPalette> = {
  varnamala_lotus: { bg: '#FFF1F2', accent: '#E11D48', ring: '#FECDD3' },
  sun_hill_nepal: { bg: '#FEF9C3', accent: '#D97706', ring: '#FDE68A' },
  matra_book_pen: { bg: '#EFF6FF', accent: '#2563EB', ring: '#BFDBFE' },
  rhyme_kukhuri: { bg: '#FFF7ED', accent: '#EA580C', ring: '#FED7AA' },
  alphabet_apple: { bg: '#FEF2F2', accent: '#DC2626', ring: '#FECACA' },
  greetings_namaste: { bg: '#F0FDF4', accent: '#16A34A', ring: '#BBF7D0' },
  counting_abacus: { bg: '#FEF3C7', accent: '#B45309', ring: '#FDE68A' },
  shapes_geometry: { bg: '#EEF2FF', accent: '#4F46E5', ring: '#C7D2FE' },
  nepal_coins: { bg: '#ECFDF5', accent: '#059669', ring: '#A7F3D0' },
  clock_time: { bg: '#F0F9FF', accent: '#0284C7', ring: '#BAE6FD' },
  family_home: { bg: '#FFFBEB', accent: '#D97706', ring: '#FDE68A' },
  hygiene_handwash: { bg: '#ECFEFF', accent: '#0891B2', ring: '#A5F3FC' },
  plant_leaf_sun: { bg: '#F0FDF4', accent: '#15803D', ring: '#BBF7D0' },
  human_body_heart: { bg: '#FFF1F2', accent: '#BE123C', ring: '#FECDD3' },
  solar_system_earth: { bg: '#EFF6FF', accent: '#1D4ED8', ring: '#BFDBFE' },
  water_cycle: { bg: '#F0F9FF', accent: '#0369A1', ring: '#BAE6FD' },
  magnet_compass: { bg: '#FAF5FF', accent: '#7E22CE', ring: '#E9D5FF' },
  electric_circuit: { bg: '#FEFCE8', accent: '#CA8A04', ring: '#FEF08A' },
  fractions_pie: { bg: '#FFF7ED', accent: '#C2410C', ring: '#FED7AA' },
  algebra_balance: { bg: '#F5F3FF', accent: '#6D28D9', ring: '#DDD6FE' },
  triangle_angles: { bg: '#EEF2FF', accent: '#4338CA', ring: '#C7D2FE' },
  graph_chart: { bg: '#ECFDF5', accent: '#047857', ring: '#A7F3D0' },
  nepal_map_regions: { bg: '#FDF4FF', accent: '#A21CAF', ring: '#F5D0FE' },
  mountain_everest: { bg: '#F0F9FF', accent: '#0369A1', ring: '#BAE6FD' },
  flag_heritage: { bg: '#FFF1F2', accent: '#B91C1C', ring: '#FECDD3' },
  democracy_vote: { bg: '#EEF2FF', accent: '#3730A3', ring: '#C7D2FE' },
  grammar_parts: { bg: '#EFF6FF', accent: '#1D4ED8', ring: '#BFDBFE' },
  story_library: { bg: '#FFFBEB', accent: '#B45309', ring: '#FDE68A' },
  science_lab: { bg: '#ECFDF5', accent: '#059669', ring: '#A7F3D0' },
  trigonometry_ladder: { bg: '#F5F3FF', accent: '#5B21B6', ring: '#DDD6FE' },
};

const StickerArtwork: React.FC<{ stickerId: CdcStickerId }> = ({ stickerId }) => {
  switch (stickerId) {
    case 'varnamala_lotus':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <ellipse cx="40" cy="60" rx="26" ry="7" fill="#34D399" />
          <path d="M40 20 C32 32 30 46 40 54 C50 46 48 32 40 20 Z" fill="#FB7185" />
          <path d="M26 28 C22 40 28 52 38 54 C33 44 33 34 26 28 Z" fill="#F43F5E" />
          <path d="M54 28 C58 40 52 52 42 54 C47 44 47 34 54 28 Z" fill="#F43F5E" />
          <circle cx="40" cy="14" r="7" fill="#FDE047" />
          <text x="40" y="72" textAnchor="middle" fontSize="11" fontWeight="800" fill="#9F1239">क · ख · ग</text>
        </svg>
      );
    case 'sun_hill_nepal':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <circle cx="40" cy="24" r="11" fill="#F59E0B" />
          <path d="M40 7 V11 M40 37 V41 M23 24 H27 M53 24 H57 M28 12 L31 15 M49 33 L52 36 M52 12 L49 15 M31 33 L28 36" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M6 62 L28 36 L44 52 L58 32 L74 62 Z" fill="#16A34A" />
          <path d="M22 43 L28 36 L34 43 Z" fill="#FFFFFF" />
          <path d="M52 40 L58 32 L64 40 Z" fill="#FFFFFF" />
          <rect x="6" y="62" width="68" height="8" rx="3" fill="#0284C7" opacity="0.25" />
        </svg>
      );
    case 'matra_book_pen':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <rect x="14" y="18" width="24" height="44" rx="3" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
          <rect x="38" y="18" width="24" height="44" rx="3" fill="#EFF6FF" stroke="#2563EB" strokeWidth="2.5" />
          <line x1="20" y1="28" x2="32" y2="28" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="20" y1="36" x2="32" y2="36" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
          <text x="50" y="38" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1D4ED8">का कि</text>
          <path d="M54 54 L68 26 L73 29 L59 57 L53 60 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
        </svg>
      );
    case 'rhyme_kukhuri':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <ellipse cx="42" cy="48" rx="18" ry="14" fill="#FB923C" />
          <circle cx="28" cy="34" r="10" fill="#F97316" />
          <path d="M18 33 L12 36 L18 38 Z" fill="#FACC15" />
          <path d="M25 24 C25 19 30 19 31 23 C33 19 37 20 35 25 Z" fill="#DC2626" />
          <circle cx="25" cy="32" r="2" fill="#1E293B" />
          <path d="M58 43 Q69 32 66 47 Q72 44 63 54 Z" fill="#EA580C" />
          <path d="M36 62 V70 M46 62 V70" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
          <text x="56" y="22" fontSize="13" fontWeight="800" fill="#EA580C">♪</text>
        </svg>
      );
    case 'alphabet_apple':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <path d="M40 24 C24 22 18 36 22 51 C25 62 34 66 40 63 C46 66 55 62 58 51 C62 36 56 22 40 24 Z" fill="#EF4444" />
          <path d="M40 23 Q42 13 48 11" stroke="#78350F" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M43 17 Q54 11 56 20 Q47 23 43 17 Z" fill="#22C55E" />
          <text x="40" y="49" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">Aa</text>
        </svg>
      );
    case 'greetings_namaste':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <circle cx="40" cy="24" r="10" fill="#FDBA74" />
          <path d="M24 62 C24 45 56 45 56 62 Z" fill="#16A34A" />
          <path d="M37 38 L40 28 L43 38 L43 52 L37 52 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" />
          <circle cx="36" cy="23" r="1.4" fill="#1E293B" />
          <circle cx="44" cy="23" r="1.4" fill="#1E293B" />
          <path d="M37 28 Q40 31 43 28" stroke="#9A3412" strokeWidth="1.5" fill="none" />
          <text x="40" y="73" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#166534">NAMASTE</text>
        </svg>
      );
    case 'counting_abacus':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <rect x="14" y="16" width="52" height="48" rx="5" fill="none" stroke="#92400E" strokeWidth="4" />
          <line x1="16" y1="29" x2="64" y2="29" stroke="#B45309" strokeWidth="2" />
          <line x1="16" y1="41" x2="64" y2="41" stroke="#B45309" strokeWidth="2" />
          <line x1="16" y1="53" x2="64" y2="53" stroke="#B45309" strokeWidth="2" />
          <circle cx="25" cy="29" r="4.5" fill="#EF4444" />
          <circle cx="35" cy="29" r="4.5" fill="#EF4444" />
          <circle cx="25" cy="41" r="4.5" fill="#3B82F6" />
          <circle cx="35" cy="41" r="4.5" fill="#3B82F6" />
          <circle cx="45" cy="41" r="4.5" fill="#3B82F6" />
          <circle cx="53" cy="53" r="4.5" fill="#10B981" />
          <circle cx="25" cy="53" r="4.5" fill="#10B981" />
        </svg>
      );
    case 'shapes_geometry':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <polygon points="40,12 64,50 16,50" fill="#6366F1" opacity="0.88" />
          <circle cx="25" cy="56" r="13" fill="#F59E0B" opacity="0.92" />
          <rect x="44" y="42" width="22" height="22" rx="3" fill="#10B981" opacity="0.92" />
        </svg>
      );
    case 'nepal_coins':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <rect x="12" y="24" width="46" height="28" rx="4" fill="#A7F3D0" stroke="#059669" strokeWidth="2" />
          <text x="34" y="42" textAnchor="middle" fontSize="13" fontWeight="900" fill="#065F46">रू १०</text>
          <circle cx="56" cy="52" r="13" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          <text x="56" y="56" textAnchor="middle" fontSize="10" fontWeight="900" fill="#78350F">रू ५</text>
        </svg>
      );
    case 'clock_time':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <circle cx="40" cy="40" r="26" fill="#FFFFFF" stroke="#0284C7" strokeWidth="4" />
          <circle cx="40" cy="40" r="3" fill="#0369A1" />
          <line x1="40" y1="40" x2="40" y2="23" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="40" x2="53" y2="45" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          <text x="40" y="21" textAnchor="middle" fontSize="7" fontWeight="800" fill="#0369A1">12</text>
        </svg>
      );
    case 'family_home':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <polygon points="40,14 14,38 66,38" fill="#EA580C" />
          <rect x="20" y="38" width="40" height="28" rx="2" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <rect x="34" y="48" width="12" height="18" rx="1" fill="#92400E" />
          <rect x="24" y="44" width="7" height="7" fill="#38BDF8" />
          <rect x="49" y="44" width="7" height="7" fill="#38BDF8" />
        </svg>
      );
    case 'hygiene_handwash':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <path d="M40 16 C31 30 24 40 24 50 C24 59 31 66 40 66 C49 66 56 59 56 50 C56 40 49 30 40 16 Z" fill="#06B6D4" />
          <circle cx="34" cy="49" r="3" fill="#FFFFFF" opacity="0.7" />
          <circle cx="52" cy="25" r="5" fill="#A5F3FC" stroke="#0891B2" strokeWidth="1.5" />
          <circle cx="26" cy="28" r="4" fill="#A5F3FC" stroke="#0891B2" strokeWidth="1.5" />
        </svg>
      );
    case 'plant_leaf_sun':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <circle cx="60" cy="20" r="8" fill="#FACC15" />
          <line x1="40" y1="68" x2="40" y2="34" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
          <path d="M40 46 Q20 42 20 26 Q38 26 40 46 Z" fill="#22C55E" />
          <path d="M40 38 Q60 34 60 18 Q42 18 40 38 Z" fill="#16A34A" />
          <rect x="24" y="65" width="32" height="6" rx="3" fill="#78350F" />
        </svg>
      );
    case 'human_body_heart':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <path d="M40 63 C22 50 14 38 14 27 C14 19 20 14 27 14 C33 14 38 18 40 23 C42 18 47 14 53 14 C60 14 66 19 66 27 C66 38 58 50 40 63 Z" fill="#E11D48" />
          <polyline points="21,37 31,37 36,27 42,46 47,34 52,37 59,37" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'solar_system_earth':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <circle cx="40" cy="40" r="28" fill="none" stroke="#93C5FD" strokeWidth="1.8" strokeDasharray="3 3" />
          <circle cx="40" cy="40" r="13" fill="#2563EB" />
          <path d="M33 34 Q40 31 44 38 Q38 45 32 42 Z" fill="#22C55E" />
          <circle cx="66" cy="34" r="5" fill="#F59E0B" />
          <circle cx="15" cy="52" r="4" fill="#94A3B8" />
        </svg>
      );
    case 'water_cycle':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <path d="M25 32 C18 32 15 24 22 20 C24 14 36 13 40 19 C47 18 52 25 47 32 Z" fill="#60A5FA" />
          <line x1="25" y1="38" x2="23" y2="46" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="35" y1="38" x2="33" y2="46" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="45" y1="38" x2="43" y2="46" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M12 58 Q26 51 40 58 T68 58 V68 H12 Z" fill="#0EA5E9" />
          <path d="M59 48 V32 M59 32 L54 37 M59 32 L64 37" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'magnet_compass':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <path d="M24 22 V44 C24 55 56 55 56 44 V22" fill="none" stroke="#DC2626" strokeWidth="10" strokeLinecap="butt" />
          <path d="M40 52 C49 52 56 49 56 44 V22" fill="none" stroke="#2563EB" strokeWidth="10" />
          <rect x="19" y="16" width="10" height="7" fill="#E2E8F0" />
          <rect x="51" y="16" width="10" height="7" fill="#E2E8F0" />
          <text x="24" y="34" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF">N</text>
          <text x="56" y="34" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF">S</text>
        </svg>
      );
    case 'electric_circuit':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <rect x="16" y="22" width="48" height="38" rx="6" fill="none" stroke="#475569" strokeWidth="2.5" />
          <circle cx="40" cy="22" r="9" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
          <rect x="33" y="53" width="14" height="12" rx="2" fill="#0F172A" />
          <text x="40" y="62" textAnchor="middle" fontSize="8" fontWeight="800" fill="#FFFFFF">+ -</text>
        </svg>
      );
    case 'fractions_pie':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <circle cx="40" cy="40" r="24" fill="#FED7AA" stroke="#C2410C" strokeWidth="2.5" />
          <path d="M40 40 L40 16 A24 24 0 0 1 64 40 Z" fill="#EA580C" />
          <line x1="16" y1="40" x2="64" y2="40" stroke="#9A3412" strokeWidth="2" />
          <line x1="40" y1="16" x2="40" y2="64" stroke="#9A3412" strokeWidth="2" />
          <text x="52" y="33" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF">1/4</text>
        </svg>
      );
    case 'algebra_balance':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <line x1="40" y1="20" x2="40" y2="64" stroke="#4C1D95" strokeWidth="3.5" />
          <rect x="24" y="62" width="32" height="6" rx="3" fill="#4C1D95" />
          <line x1="16" y1="26" x2="64" y2="26" stroke="#6D28D9" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="22" cy="41" r="9" fill="#8B5CF6" />
          <text x="22" y="45" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">x</text>
          <rect x="50" y="33" width="17" height="16" rx="3" fill="#10B981" />
          <text x="58.5" y="45" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">5</text>
        </svg>
      );
    case 'triangle_angles':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <polygon points="16,60 64,60 16,18" fill="#E0E7FF" stroke="#4338CA" strokeWidth="3" strokeLinejoin="round" />
          <rect x="16" y="51" width="9" height="9" fill="none" stroke="#4338CA" strokeWidth="2" />
          <text x="35" y="51" fontSize="9" fontWeight="800" fill="#312E81">90°</text>
        </svg>
      );
    case 'graph_chart':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <line x1="14" y1="62" x2="66" y2="62" stroke="#334155" strokeWidth="2.5" />
          <line x1="14" y1="16" x2="14" y2="62" stroke="#334155" strokeWidth="2.5" />
          <rect x="22" y="42" width="10" height="20" rx="2" fill="#34D399" />
          <rect x="36" y="30" width="10" height="32" rx="2" fill="#10B981" />
          <rect x="50" y="20" width="10" height="42" rx="2" fill="#059669" />
        </svg>
      );
    case 'nepal_map_regions':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <path d="M10 34 L26 24 L46 32 L68 38 L66 54 L44 50 L24 48 Z" fill="#F0ABFC" stroke="#A21CAF" strokeWidth="2.5" />
          <line x1="20" y1="36" x2="65" y2="44" stroke="#86198F" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="40" y="66" textAnchor="middle" fontSize="9" fontWeight="800" fill="#86198F">हिमाल · पहाड · तराई</text>
        </svg>
      );
    case 'mountain_everest':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <polygon points="8,62 34,20 58,62" fill="#0284C7" />
          <polygon points="36,62 56,28 72,62" fill="#0369A1" />
          <polygon points="34,20 26,33 34,30 42,33" fill="#FFFFFF" />
          <polygon points="56,28 50,38 56,35 62,38" fill="#FFFFFF" />
          <text x="40" y="73" textAnchor="middle" fontSize="9" fontWeight="800" fill="#075985">8848.86 m</text>
        </svg>
      );
    case 'flag_heritage':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <line x1="24" y1="14" x2="24" y2="68" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <polygon points="26,16 56,34 36,34 58,52 26,52" fill="#DC143C" stroke="#003893" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="34" cy="29" r="3" fill="#FFFFFF" />
          <circle cx="35" cy="45" r="4" fill="#FFFFFF" />
        </svg>
      );
    case 'democracy_vote':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <rect x="18" y="34" width="44" height="30" rx="4" fill="#3730A3" />
          <rect x="28" y="38" width="24" height="4" rx="2" fill="#E0E7FF" />
          <rect x="31" y="16" width="18" height="22" rx="2" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2" />
          <path d="M35 27 L39 31 L46 22" fill="none" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'grammar_parts':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <rect x="12" y="18" width="56" height="44" rx="6" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.5" />
          <rect x="18" y="25" width="20" height="12" rx="3" fill="#DBEAFE" />
          <text x="28" y="34" textAnchor="middle" fontSize="8" fontWeight="800" fill="#1E40AF">Noun</text>
          <rect x="42" y="25" width="20" height="12" rx="3" fill="#DCFCE7" />
          <text x="52" y="34" textAnchor="middle" fontSize="8" fontWeight="800" fill="#166534">Verb</text>
          <rect x="18" y="43" width="44" height="11" rx="3" fill="#FEF3C7" />
          <text x="40" y="51" textAnchor="middle" fontSize="8" fontWeight="800" fill="#92400E">Sentence Rules</text>
        </svg>
      );
    case 'story_library':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <rect x="16" y="20" width="13" height="42" rx="2" fill="#EF4444" />
          <rect x="31" y="16" width="14" height="46" rx="2" fill="#F59E0B" />
          <rect x="47" y="22" width="14" height="40" rx="2" fill="#10B981" />
          <rect x="12" y="62" width="56" height="6" rx="2" fill="#78350F" />
        </svg>
      );
    case 'science_lab':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <path d="M33 16 H47 V32 L60 58 C61 61 59 64 55 64 H25 C21 64 19 61 20 58 L33 32 Z" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5" />
          <path d="M24 51 L56 51 L59 58 C60 60 58 62 55 62 H25 C22 62 20 60 21 58 Z" fill="#10B981" />
          <circle cx="36" cy="43" r="2.5" fill="#34D399" />
          <circle cx="44" cy="39" r="2" fill="#34D399" />
        </svg>
      );
    case 'trigonometry_ladder':
      return (
        <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
          <polygon points="18,62 62,62 62,20" fill="#EDE9FE" stroke="#5B21B6" strokeWidth="2.5" strokeLinejoin="round" />
          <text x="41" y="42" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5B21B6">sin θ</text>
          <text x="35" y="57" fontSize="8" fontWeight="800" fill="#4C1D95">θ</text>
        </svg>
      );
  }
};

export const CdcStickerBadge: React.FC<{
  stickerId: CdcStickerId;
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md';
}> = ({ stickerId, label, sublabel, size = 'md' }) => {
  const palette = STICKER_PALETTES[stickerId] || STICKER_PALETTES.sun_hill_nepal;
  const boxSize = size === 'sm' ? 'h-16 w-16' : 'h-20 w-20 sm:h-22 sm:w-22';

  return (
    <div className="inline-flex items-center gap-2.5 rounded-xl border-2 border-white bg-white p-2 shadow-sm ring-1 ring-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:ring-slate-700">
      <div
        className={`${boxSize} shrink-0 rounded-lg p-1.5 border`}
        style={{ backgroundColor: palette.bg, borderColor: palette.ring }}
      >
        <StickerArtwork stickerId={stickerId} />
      </div>
      {(label || sublabel) && (
        <div className="min-w-0 pr-1">
          {label && (
            <p className="text-xs font-bold leading-snug text-slate-900 dark:text-white">
              {label}
            </p>
          )}
          {sublabel && (
            <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
              {sublabel}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
