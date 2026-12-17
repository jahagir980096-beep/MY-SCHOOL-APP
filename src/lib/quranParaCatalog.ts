export interface QuranParaInfo {
  para: number;
  arabicName: string;
  nepaliName: string;
  englishName: string;
  urduName: string;
  startVerseKey: string;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  rangeLabelNe: string;
  rangeLabelEn: string;
}

/**
 * Complete authentic 30 Paras (Juz 1–30) of the Holy Quran
 * with traditional Arabic Para names, Nepali/Devanagari names, English names, and exact starting Ayahs.
 */
export const QURAN_30_PARAS: readonly QuranParaInfo[] = [
  { para: 1, arabicName: 'الم', nepaliName: 'अलिफ लाम मीम', englishName: 'Alif Lam Meem', urduName: 'الم', startVerseKey: '1:1', startSurah: 1, startAyah: 1, endSurah: 2, rangeLabelNe: 'अल-फातिहा १:१ — अल-बकरा २:१४१', rangeLabelEn: 'Al-Fatihah 1:1 — Al-Baqarah 2:141' },
  { para: 2, arabicName: 'سَيَقُولُ', nepaliName: 'सयकूलु', englishName: 'Sayaqool', urduName: 'سیقول', startVerseKey: '2:142', startSurah: 2, startAyah: 142, endSurah: 2, rangeLabelNe: 'अल-बकरा २:१४२ — २:२५२', rangeLabelEn: 'Al-Baqarah 2:142 — 2:252' },
  { para: 3, arabicName: 'تِلْكَ الرُّسُلُ', nepaliName: 'तिल्कर-रुसुलु', englishName: 'Tilkar Rusul', urduName: 'تلک الرسل', startVerseKey: '2:253', startSurah: 2, startAyah: 253, endSurah: 3, rangeLabelNe: 'अल-बकरा २:२५३ — आल-इमरान ३:९२', rangeLabelEn: 'Al-Baqarah 2:253 — Ali Imran 3:92' },
  { para: 4, arabicName: 'لَنْ تَنَالُوا', nepaliName: 'लन तनालू', englishName: 'Lan Tanaloo', urduName: 'لن تنالوا', startVerseKey: '3:93', startSurah: 3, startAyah: 93, endSurah: 4, rangeLabelNe: 'आल-इमरान ३:९३ — अन-निसा ४:२३', rangeLabelEn: 'Ali Imran 3:93 — An-Nisa 4:23' },
  { para: 5, arabicName: 'وَالْمُحْصَنَاتُ', nepaliName: 'वल-मुहसनातु', englishName: 'Wal Muhsanat', urduName: 'والمحصنات', startVerseKey: '4:24', startSurah: 4, startAyah: 24, endSurah: 4, rangeLabelNe: 'अन-निसा ४:२४ — ४:१४७', rangeLabelEn: 'An-Nisa 4:24 — 4:147' },
  { para: 6, arabicName: 'لَا يُحِبُّ اللَّهُ', nepaliName: 'ला युहिब्बुल्लाहु', englishName: 'La Yuhibbullah', urduName: 'لا یحب اللہ', startVerseKey: '4:148', startSurah: 4, startAyah: 148, endSurah: 5, rangeLabelNe: 'अन-निसा ४:१४८ — अल-माइदा ५:८१', rangeLabelEn: 'An-Nisa 4:148 — Al-Maidah 5:81' },
  { para: 7, arabicName: 'وَإِذَا سَمِعُوا', nepaliName: 'व इजा समिऊ', englishName: 'Wa Iza Samiu', urduName: 'واذا سمعوا', startVerseKey: '5:82', startSurah: 5, startAyah: 82, endSurah: 6, rangeLabelNe: 'अल-माइदा ५:८२ — अल-अनआम ६:११०', rangeLabelEn: 'Al-Maidah 5:82 — Al-Anam 6:110' },
  { para: 8, arabicName: 'وَلَوْ أَنَّنَا', nepaliName: 'व लौ अन्नना', englishName: 'Wa Lau Annana', urduName: 'ولو اننا', startVerseKey: '6:111', startSurah: 6, startAyah: 111, endSurah: 7, rangeLabelNe: 'अल-अनआम ६:१११ — अल-आराफ ७:८७', rangeLabelEn: 'Al-Anam 6:111 — Al-Araf 7:87' },
  { para: 9, arabicName: 'قَالَ الْمَلَأُ', nepaliName: 'कालल-मलउ', englishName: 'Qalal Malao', urduName: 'قال الملا', startVerseKey: '7:88', startSurah: 7, startAyah: 88, endSurah: 8, rangeLabelNe: 'अल-आराफ ७:८८ — अल-अनफाल ८:४०', rangeLabelEn: 'Al-Araf 7:88 — Al-Anfal 8:40' },
  { para: 10, arabicName: 'وَاعْلَمُوا', nepaliName: 'वअलमू', englishName: 'Wa Alamu', urduName: 'واعلموا', startVerseKey: '8:41', startSurah: 8, startAyah: 41, endSurah: 9, rangeLabelNe: 'अल-अनफाल ८:४१ — अत-तौबा ९:९२', rangeLabelEn: 'Al-Anfal 8:41 — At-Tawbah 9:92' },
  { para: 11, arabicName: 'يَعْتَذِرُونَ', nepaliName: 'यअतजिरून', englishName: 'Yataziroon', urduName: 'یعتذرون', startVerseKey: '9:93', startSurah: 9, startAyah: 93, endSurah: 11, rangeLabelNe: 'अत-तौबा ९:९३ — हूद ११:५', rangeLabelEn: 'At-Tawbah 9:93 — Hud 11:5' },
  { para: 12, arabicName: 'وَمَا مِنْ دَابَّةٍ', nepaliName: 'वमा मिन दाब्बतिन', englishName: 'Wa Mamin Dabbah', urduName: 'وما من دابۃ', startVerseKey: '11:6', startSurah: 11, startAyah: 6, endSurah: 12, rangeLabelNe: 'हूद ११:६ — यूसुफ १२:५२', rangeLabelEn: 'Hud 11:6 — Yusuf 12:52' },
  { para: 13, arabicName: 'وَمَا أُبَرِّئُ', nepaliName: 'वमा उबर्रिउ', englishName: 'Wa Ma Ubarriu', urduName: 'وما ابری', startVerseKey: '12:53', startSurah: 12, startAyah: 53, endSurah: 14, rangeLabelNe: 'यूसुफ १२:५३ — इब्राहीम १४:५२', rangeLabelEn: 'Yusuf 12:53 — Ibrahim 14:52' },
  { para: 14, arabicName: 'رُبَمَا', nepaliName: 'रुबमा', englishName: 'Rubama', urduName: 'ربما', startVerseKey: '15:1', startSurah: 15, startAyah: 1, endSurah: 16, rangeLabelNe: 'अल-हिज्र १५:१ — अन-नह्ल १६:१२८', rangeLabelEn: 'Al-Hijr 15:1 — An-Nahl 16:128' },
  { para: 15, arabicName: 'سُبْحَانَ الَّذِي', nepaliName: 'सुब्हानल्लजी', englishName: 'Subhanallazi', urduName: 'سبحان الذی', startVerseKey: '17:1', startSurah: 17, startAyah: 1, endSurah: 18, rangeLabelNe: 'अल-इस्रा १७:१ — अल-कह्फ १८:७४', rangeLabelEn: 'Al-Isra 17:1 — Al-Kahf 18:74' },
  { para: 16, arabicName: 'قَالَ أَلَمْ', nepaliName: 'काल अलम', englishName: 'Qal Alam', urduName: 'قال الم', startVerseKey: '18:75', startSurah: 18, startAyah: 75, endSurah: 20, rangeLabelNe: 'अल-कह्फ १८:७५ — ता-हा २०:१३५', rangeLabelEn: 'Al-Kahf 18:75 — Taha 20:135' },
  { para: 17, arabicName: 'اقْتَرَبَ لِلنَّاسِ', nepaliName: 'इक्तरब लिन्नासि', englishName: 'Iqtaraba', urduName: 'اقترب للناس', startVerseKey: '21:1', startSurah: 21, startAyah: 1, endSurah: 22, rangeLabelNe: 'अल-अम्बिया २१:१ — अल-हज २२:७८', rangeLabelEn: 'Al-Anbiya 21:1 — Al-Hajj 22:78' },
  { para: 18, arabicName: 'قَدْ أَفْلَحَ', nepaliName: 'कद अफ्लह', englishName: 'Qadd Aflaha', urduName: 'قد افلح', startVerseKey: '23:1', startSurah: 23, startAyah: 1, endSurah: 25, rangeLabelNe: 'अल-मुमिनून २३:१ — अल-फुरकान २५:२०', rangeLabelEn: 'Al-Muminun 23:1 — Al-Furqan 25:20' },
  { para: 19, arabicName: 'وَقَالَ الَّذِينَ', nepaliName: 'व कालल्लजीन', englishName: 'Wa Qalallazina', urduName: 'وقال الذین', startVerseKey: '25:21', startSurah: 25, startAyah: 21, endSurah: 27, rangeLabelNe: 'अल-फुरकान २५:२१ — अन-नम्ल २७:५५', rangeLabelEn: 'Al-Furqan 25:21 — An-Naml 27:55' },
  { para: 20, arabicName: 'أَمَّنْ خَلَقَ', nepaliName: 'अम्मन खलक', englishName: 'Amman Khalaqa', urduName: 'امن خلق', startVerseKey: '27:56', startSurah: 27, startAyah: 56, endSurah: 29, rangeLabelNe: 'अन-नम्ल २७:५६ — अल-अनकबूत २९:४५', rangeLabelEn: 'An-Naml 27:56 — Al-Ankabut 29:45' },
  { para: 21, arabicName: 'اتْلُ مَا أُوحِيَ', nepaliName: 'उत्लु मा ऊहिय', englishName: 'Utlu Ma Oohi', urduName: 'اتل ما اوحی', startVerseKey: '29:46', startSurah: 29, startAyah: 46, endSurah: 33, rangeLabelNe: 'अल-अनकबूत २९:४६ — अल-अह्जाब ३३:३०', rangeLabelEn: 'Al-Ankabut 29:46 — Al-Ahzab 33:30' },
  { para: 22, arabicName: 'وَمَنْ يَقْنُتْ', nepaliName: 'वमन यक्नुत', englishName: 'Wa Manyaqnut', urduName: 'ومن یقنت', startVerseKey: '33:31', startSurah: 33, startAyah: 31, endSurah: 36, rangeLabelNe: 'अल-अह्जाब ३३:३१ — यासीन ३६:२७', rangeLabelEn: 'Al-Ahzab 33:31 — Ya-Sin 36:27' },
  { para: 23, arabicName: 'وَمَا لِيَ', nepaliName: 'वमा लिय', englishName: 'Wa Mali', urduName: 'وما لی', startVerseKey: '36:28', startSurah: 36, startAyah: 28, endSurah: 39, rangeLabelNe: 'यासीन ३६:२८ — अज-जुमर ३९:३१', rangeLabelEn: 'Ya-Sin 36:28 — Az-Zumar 39:31' },
  { para: 24, arabicName: 'فَمَنْ أَظْلَمُ', nepaliName: 'फमन अज्लमु', englishName: 'Faman Azlam', urduName: 'فمن اظلم', startVerseKey: '39:32', startSurah: 39, startAyah: 32, endSurah: 41, rangeLabelNe: 'अज-जुमर ३९:३२ — फुस्सिलत ४१:४६', rangeLabelEn: 'Az-Zumar 39:32 — Fussilat 41:46' },
  { para: 25, arabicName: 'إِلَيْهِ يُرَدُّ', nepaliName: 'इलैहि युरद्दु', englishName: 'Elahe Yuruddo', urduName: 'الیہ یرد', startVerseKey: '41:47', startSurah: 41, startAyah: 47, endSurah: 45, rangeLabelNe: 'फुस्सिलत ४१:४७ — अल-जासिया ४५:३७', rangeLabelEn: 'Fussilat 41:47 — Al-Jathiyah 45:37' },
  { para: 26, arabicName: 'حم', nepaliName: 'हा मीम', englishName: 'Ha Meem', urduName: 'حم', startVerseKey: '46:1', startSurah: 46, startAyah: 1, endSurah: 51, rangeLabelNe: 'अल-अह्काफ ४६:१ — अज-जारियात ५१:३०', rangeLabelEn: 'Al-Ahqaf 46:1 — Adh-Dhariyat 51:30' },
  { para: 27, arabicName: 'قَالَ فَمَا خَطْبُكُمْ', nepaliName: 'काल फमा खत्बुकुम', englishName: 'Qala Fama Khatbukum', urduName: 'قال فما خطبکم', startVerseKey: '51:31', startSurah: 51, startAyah: 31, endSurah: 57, rangeLabelNe: 'अज-जारियात ५१:३१ — अल-हदीद ५७:२९', rangeLabelEn: 'Adh-Dhariyat 51:31 — Al-Hadid 57:29' },
  { para: 28, arabicName: 'قَدْ سَمِعَ اللَّهُ', nepaliName: 'कद समिअल्लाहु', englishName: 'Qadd Sami Allah', urduName: 'قد سمع اللہ', startVerseKey: '58:1', startSurah: 58, startAyah: 1, endSurah: 66, rangeLabelNe: 'अल-मुजादिला ५८:१ — अत-तह्रीम ६६:१२', rangeLabelEn: 'Al-Mujadila 58:1 — At-Tahrim 66:12' },
  { para: 29, arabicName: 'تَبَارَكَ الَّذِي', nepaliName: 'तबारकल्लजी', englishName: 'Tabarakallazi', urduName: 'تبارک الذی', startVerseKey: '67:1', startSurah: 67, startAyah: 1, endSurah: 77, rangeLabelNe: 'अल-मुल्क ६७:१ — अल-मुरसलात ७७:५०', rangeLabelEn: 'Al-Mulk 67:1 — Al-Mursalat 77:50' },
  { para: 30, arabicName: 'عَمَّ', nepaliName: 'अम्मा पारा', englishName: 'Amma Yatasaaloon', urduName: 'عمّ پارہ', startVerseKey: '78:1', startSurah: 78, startAyah: 1, endSurah: 114, rangeLabelNe: 'अन-नबा ७८:१ — अन-नास ११४:६ (३७ सूरह)', rangeLabelEn: 'An-Naba 78:1 — An-Nas 114:6 (37 Surahs)' },
] as const;

export function getQuranParaInfo(paraNumber: number): QuranParaInfo {
  const idx = Math.max(1, Math.min(30, Math.round(paraNumber))) - 1;
  return QURAN_30_PARAS[idx];
}
