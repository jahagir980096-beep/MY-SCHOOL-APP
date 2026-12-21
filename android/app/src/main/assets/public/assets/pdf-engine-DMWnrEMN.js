const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./vendor-tesseract-nHtAdRQr.js","./rolldown-runtime-BOZwL7Z0.js"])))=>i.map(i=>d[i]);
import { o as __toESM } from "./rolldown-runtime-BOZwL7Z0.js";
import { A as generateId, D as dbPut, J as savePdfLocally, O as dbPutMany, T as dbGetAll, U as getLocalPdfUploadConfig, X as uploadPdfChunkedToLocalServer, _ as findChapterForPage, b as tokenizeText, g as extractKeywords, l as NEPAL_CDC_SUBJECTS, n as buildImagePagesPdfBuffer, r as buildOfflinePdfBuffer, st as __vitePreload, u as getCdcChaptersForSubject, v as retrieveRelevantChunks, w as dbDeleteMany, y as splitPageIntoChunks } from "./curriculum-data-WLQbs_Yr.js";
import { i as getDocument, n as GlobalWorkerOptions, r as OPS, t as pdf_worker_min_default } from "./vendor-pdfjs-CCJqaLvY.js";
// src/lib/offlineEngine.ts
var CHAPTER_REGEX = /^(?:chapter|unit|lesson|module|part|topic|section|पाठ|अध्याय|एकाइ|इकाई)\s*([0-9०-९IVXLCDM]+)?\s*[:.\-–—]?\s*(.*)$/i;
var SCANNED_PLACEHOLDER_RX = /\[(?:scanned|image-based)\s*(?:\/\s*image-based)?\s*page|no embedded text layer|manual page text|ocr pending/i;
function isPlaceholderChunkText(text) {
	const trimmed = text.trim();
	if (!trimmed) return true;
	if (SCANNED_PLACEHOLDER_RX.test(trimmed) && trimmed.length < 220) return true;
	return false;
}
function splitSentences(text, minLen = 18) {
	const rawLines = text.replace(/\r\n/g, "\n").split(/\n+/);
	const results = [];
	for (const line of rawLines) {
		const cleanLine = line.replace(/\s+/g, " ").trim();
		if (!cleanLine || isPlaceholderChunkText(cleanLine)) continue;
		const parts = cleanLine.split(/(?<=[.!?।])\s+/);
		for (const part of parts) {
			const s = part.trim();
			if (s.length >= minLen && s.length <= 420) results.push(s);
		}
	}
	return results;
}
function escapeRegex(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function replaceTermUnicodeSafe(sentence, term, replacement, replaceAll = false) {
	const escaped = escapeRegex(term);
	const pattern = /^[a-z0-9_]+$/i.test(term) ? `\\b${escaped}\\b` : escaped;
	const flags = replaceAll ? "gi" : "i";
	return sentence.replace(new RegExp(pattern, flags), replacement);
}
var CROSS_LINGUAL_HINTS = [
	[/प्रकाश\s*संश्लेषण|प्रकाशसंश्लेषण|हरितकण/i, "photosynthesis chlorophyll stomata glucose sunlight plant"],
	[/पौध|बिरुवा|पात|पत्त/i, "plant leaf photosynthesis chlorophyll starch roots"],
	[/भोजन|आहार|पोषक|प्रोटीन|विटामिन|खनिज/i, "food nutrients balanced diet carbohydrates proteins vitamins minerals deficiency"],
	[/सौर\s*मंडल|सौर्यमण्डल|सूर्य|ग्रह|पृथ्वी|घूर्णन|परिक्रमण/i, "solar system sun planets earth rotation revolution orbit seasons"],
	[/भिन्न|दशमलव|अंश|हर/i, "fraction numerator denominator decimal lcm proper improper"],
	[/कोण|त्रिभुज|क्षेत्रफल|परिमाप|ज्यामिति/i, "angle triangle perimeter area rectangle square geometry degrees"],
	[/बीजगणित|समीकरण|चर/i, "algebra variable constant equation linear"],
	[/संज्ञा|सर्वनाम|क्रिया|विशेषण|काल|व्याकरण/i, "noun pronoun verb adjective tense grammar sentence parts speech"],
	[/नेपाल|हिमाल|पहाड|तराई|नदी|कोशी|सगरमाथा/i, "nepal himalayan mountain hill terai everest koshi gandaki karnali geography"],
	[/लोकतंत्र|प्रजातन्त्र|नागरिक|कर्तव्य|अधिकार/i, "democracy citizen civic duties community rights voting"]
];
function expandCrossLingualQuery(query) {
	const additions = [];
	for (const [rx, terms] of CROSS_LINGUAL_HINTS) if (rx.test(query)) additions.push(terms);
	return additions.length > 0 ? `${query} ${additions.join(" ")}` : query;
}
function cleanSnippet(text, maxLen = 220) {
	const cleaned = text.replace(/\s+/g, " ").trim();
	if (cleaned.length <= maxLen) return cleaned;
	return `${cleaned.slice(0, maxLen - 3).trim()}...`;
}
function detectChaptersOffline(pages, totalPages, bookTitle) {
	const found = [];
	for (const page of pages) {
		const topLines = page.text.split("\n").map((l) => l.trim()).filter((l) => l.length >= 3 && l.length <= 95).slice(0, 8);
		for (let i = 0; i < topLines.length; i++) {
			const line = topLines[i];
			const match = line.match(CHAPTER_REGEX);
			if (match) {
				let label = line;
				if ((!match[2] || match[2].trim().length < 2) && topLines[i + 1] && topLines[i + 1].length <= 75) label = `${line} - ${topLines[i + 1]}`;
				if (!found.some((f) => Math.abs(f.startPage - page.pageNumber) <= 1)) found.push({
					title: label.slice(0, 110),
					startPage: page.pageNumber,
					preview: cleanSnippet(page.text, 140)
				});
				break;
			}
		}
	}
	if (found.length >= 2) return found.slice(0, 30).map((item, idx) => {
		const next = found[idx + 1];
		const endPage = next ? Math.max(item.startPage, next.startPage - 1) : totalPages;
		return {
			chapterNumber: idx + 1,
			title: item.title,
			startPage: item.startPage,
			endPage,
			summary: item.preview || `Covers pages ${item.startPage} to ${endPage}.`
		};
	});
	const chunkSize = totalPages <= 12 ? Math.max(1, totalPages) : totalPages <= 40 ? 8 : 15;
	const result = [];
	let num = 1;
	for (let start = 1; start <= totalPages; start += chunkSize) {
		const end = Math.min(totalPages, start + chunkSize - 1);
		const firstPage = pages.find((p) => p.pageNumber >= start && p.pageNumber <= end && p.text.trim().length > 20);
		const firstLine = firstPage?.text.split("\n").map((l) => l.trim()).find((l) => l.length >= 5 && l.length <= 75);
		result.push({
			chapterNumber: num,
			title: totalPages <= 12 ? `${bookTitle} (Complete)` : firstLine ? `Unit ${num}: ${firstLine}` : `Unit ${num} (Pages ${start}–${end})`,
			startPage: start,
			endPage: end,
			summary: firstPage ? cleanSnippet(firstPage.text, 140) : `Pages ${start} to ${end}`
		});
		num++;
	}
	return result;
}
var LANGUAGE_HEADERS = {
	en: {
		summaryPrefix: "Textbook Chapter Summary",
		notesPrefix: "Short Revision Notes (From Textbook)",
		examPrefix: "Important Exam Questions (Based on Textbook)",
		wordsPrefix: "Key & Difficult Terms from the Textbook",
		examplesPrefix: "Examples & Evidence from the Textbook",
		notFound: "I could not find a direct match for this question in the currently uploaded textbooks. Please check that the relevant textbook PDF is uploaded and indexed in the Digital Library, or try selecting a specific book/chapter.",
		additionalTip: "Study Tip (Offline Tutor): Re-read the cited pages carefully, underline key definitions, and try writing a 2-sentence answer in your own words.",
		simpleGuide: "Step-by-step understanding: Break the main concept into (1) definition, (2) key facts from the cited page, and (3) one real-world example."
	},
	ne: {
		summaryPrefix: "पाठ्यपुस्तकको सारांश (Textbook Summary)",
		notesPrefix: "छोटो रिभिजन नोट्स (पाठ्यपुस्तकमा आधारित)",
		examPrefix: "परीक्षाका लागि महत्त्वपूर्ण प्रश्नहरू (पाठ्यपुस्तकबाट)",
		wordsPrefix: "पाठ्यपुस्तकका मुख्य तथा कठिन शब्दहरू",
		examplesPrefix: "पाठ्यपुस्तकका उदाहरण र मुख्य बुँदाहरू",
		notFound: "अपलोड गरिएका पाठ्यपुस्तकहरूमा यो प्रश्नको सिधा उत्तर भेटिएन। कृपया सम्बन्धित किताबको PDF लाइब्रेरीमा अपलोड भएको छ कि छैन जाँच गर्नुहोस् वा खास किताब र अध्याय छान्नुहोस्।",
		additionalTip: "अध्ययन सुझाव (अफलाइन टिचर): तल दिइएको पृष्ठ नम्बर खोलेर मुख्य परिभाषा र बुँदाहरू दोहोर्‍याएर पढ्नुहोस् र आफ्नै शब्दमा लेख्ने अभ्यास गर्नुहोस्।",
		simpleGuide: "सजिलो बुझाइ: पहिले मुख्य परिभाषा बुझ्नुहोस्, त्यसपछि पाठ्यपुस्तकका मुख्य तथ्यहरू र एउटा दैनिक जीवनको उदाहरण जोडेर याद गर्नुहोस्।"
	},
	ur: {
		summaryPrefix: "درسی کتاب کا خلاصہ (Textbook Summary)",
		notesPrefix: "مختصر نظرثانی نوٹس (درسی کتاب سے)",
		examPrefix: "امتحان کے اہم سوالات (درسی کتاب کی بنیاد پر)",
		wordsPrefix: "درسی کتاب کے اہم اور مشکل الفاظ",
		examplesPrefix: "درسی کتاب سے مثالیں اور اہم نکات",
		notFound: "اس سوال کا براہ راست جواب موجودہ کتابوں میں نہیں ملا۔ براہ کرم متعلقہ کتاب منتخب کریں یا لائبریری میں کتاب چیک کریں۔",
		additionalTip: "مطالعہ کا مشورہ (آف لائن استاد): دیے گئے صفحہ نمبر کو غور سے دوبارہ پڑھیں، اہم نکات یاد کریں اور اپنے الفاظ میں لکھنے کی مشق کریں۔",
		simpleGuide: "آسان تفہیم: پہلے بنیادی تعریف سمجھیں، پھر کتاب کے اہم حقائق اور ایک روزمرہ زندگی کی مثال کے ساتھ یاد کریں۔"
	}
};
function guessSyllables(word) {
	const clean = word.toLowerCase().replace(/[^a-z]/g, "");
	if (!clean) return word;
	if (clean.length <= 4) return clean;
	const parts = clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/g);
	return parts && parts.length > 1 ? parts.join("-") : clean;
}
function answerOfflineQuestion(params) {
	const { question, mode = "answer", language, classLevel, allChunks, bookId, chapterId, chapterStartPage, chapterEndPage } = params;
	const langCopy = LANGUAGE_HEADERS[language] || LANGUAGE_HEADERS.en;
	const isGenericPrompt = [
		"summarize",
		"short_notes",
		"exam_questions",
		"difficult_words",
		"explain",
		"simple_en",
		"nepali",
		"examples"
	].includes(mode) || /^(explain this|summarize|make crisp|list and explain|give clear|prepare the most|answer the key question|यो पाठको)/i.test(question.trim());
	const expandedQuery = expandCrossLingualQuery(question);
	const ranked = retrieveRelevantChunks(allChunks, isGenericPrompt ? "" : expandedQuery, {
		bookId,
		chapterId,
		chapterStartPage,
		chapterEndPage,
		topK: 6
	});
	const minScore = chapterId ? .15 : .25;
	if (!(ranked.length > 0 && (isGenericPrompt || ranked[0].score >= minScore))) return {
		foundInTextbook: false,
		textbookAnswer: langCopy.notFound,
		additionalExplanation: langCopy.simpleGuide,
		citations: []
	};
	const topChunks = ranked.filter((r, idx) => idx === 0 || r.score >= .25 || isGenericPrompt).slice(0, 5);
	const queryTerms = tokenizeText(expandedQuery);
	const candidateSentences = [];
	for (const { chunk, score: chunkScore } of topChunks) {
		const sentences = splitSentences(chunk.text);
		for (const sentence of sentences) {
			const lower = sentence.toLowerCase();
			let sScore = chunkScore * .4;
			for (const term of queryTerms) if (lower.includes(term)) sScore += 1.2;
			if (/\b(is|are|means|defined as|called|consists of|because|therefore|example|for instance|अर्थ|भनिन्छ|कहलाता|उदाहरण)\b/i.test(sentence)) sScore += .45;
			candidateSentences.push({
				sentence,
				score: sScore,
				chunk
			});
		}
	}
	candidateSentences.sort((a, b) => b.score - a.score || a.chunk.pageNumber - b.chunk.pageNumber);
	const uniqueSentences = [];
	const seen = /* @__PURE__ */ new Set();
	for (const item of candidateSentences) {
		const key = item.sentence.toLowerCase().slice(0, 60);
		if (!seen.has(key)) {
			seen.add(key);
			uniqueSentences.push(item);
		}
		if (uniqueSentences.length >= 8) break;
	}
	const citations = topChunks.slice(0, 4).map(({ chunk }) => ({
		bookTitle: chunk.bookTitle,
		chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`,
		pageNumber: chunk.pageNumber,
		quote: cleanSnippet(chunk.text, 160)
	}));
	const combinedText = topChunks.map((t) => t.chunk.text).join("\n");
	const keyTerms = extractKeywords(combinedText, 12);
	let textbookAnswer = "";
	let additionalExplanation = "";
	if (mode === "summarize") {
		const bullets = uniqueSentences.slice(0, 5).map((s) => `• ${s.sentence} (Page ${s.chunk.pageNumber})`);
		textbookAnswer = `${langCopy.summaryPrefix}:\n\n${bullets.join("\n")}`;
		additionalExplanation = `${langCopy.simpleGuide}\n\nKey concepts covered: ${keyTerms.slice(0, 8).join(", ")}.`;
	} else if (mode === "short_notes") {
		const bullets = uniqueSentences.slice(0, 6).map((s, idx) => `${idx + 1}. ${s.sentence} [p. ${s.chunk.pageNumber}]`);
		textbookAnswer = `${langCopy.notesPrefix}:\n\n${bullets.join("\n")}`;
		additionalExplanation = `Key terms to memorize${classLevel ? ` (${classLevel})` : ""}: ${keyTerms.slice(0, 10).join(", ")}.\n\n${langCopy.additionalTip}`;
	} else if (mode === "difficult_words") {
		const lines = extractKeywords(combinedText, 30).filter((w) => w.length >= 6).slice(0, 8).map((word) => {
			const ctx = uniqueSentences.find((s) => s.sentence.toLowerCase().includes(word));
			return `• **${word}**${/^[a-z]+$/i.test(word) ? ` (${guessSyllables(word)})` : ""}: ${ctx ? cleanSnippet(ctx.sentence, 150) : "Key term used in this chapter."}`;
		});
		textbookAnswer = lines.length > 0 ? `${langCopy.wordsPrefix}:\n\n${lines.join("\n")}` : `${langCopy.wordsPrefix}:\n\n${uniqueSentences.slice(0, 4).map((s) => `• ${s.sentence}`).join("\n")}`;
		additionalExplanation = `Practice reading each word aloud using the syllable guide, and use each word in one sentence of your own. ${langCopy.additionalTip}`;
	} else if (mode === "exam_questions") {
		const examLines = uniqueSentences.slice(0, 5).map((s, idx) => {
			const term = extractKeywords(s.sentence, 2)[0] || "this concept";
			return `${idx + 1}. Explain "${term}" based on Page ${s.chunk.pageNumber}.\n   Answer clue: ${cleanSnippet(s.sentence, 160)}`;
		});
		textbookAnswer = `${langCopy.examPrefix}:\n\n${examLines.join("\n\n")}`;
		additionalExplanation = `Exam Strategy: Practice writing clear 3–5 line answers for each question above and use the Practice Exam tab to test yourself offline.`;
	} else if (mode === "examples") {
		const exampleSentences = uniqueSentences.filter((s) => /\b(example|instance|such as|like|including|e\.g\.|उदाहरण|जस्तै)\b/i.test(s.sentence));
		const chosen = (exampleSentences.length > 0 ? exampleSentences : uniqueSentences).slice(0, 5);
		textbookAnswer = `${langCopy.examplesPrefix}:\n\n${chosen.map((s) => `• ${s.sentence} (Page ${s.chunk.pageNumber})`).join("\n")}`;
		additionalExplanation = `Try connecting these textbook points to something you observe at home or school. ${langCopy.additionalTip}`;
	} else {
		const core = uniqueSentences.slice(0, 4);
		if (core.length > 0) textbookAnswer = core.map((s) => `${s.sentence} (Page ${s.chunk.pageNumber})`).join("\n\n");
		else textbookAnswer = cleanSnippet(topChunks[0].chunk.text, 550);
		additionalExplanation = [
			langCopy.simpleGuide,
			keyTerms.length > 0 ? `Important keywords from this topic: ${keyTerms.slice(0, 7).join(", ")}.` : "",
			langCopy.additionalTip
		].filter(Boolean).join("\n\n");
	}
	return {
		foundInTextbook: true,
		textbookAnswer,
		additionalExplanation,
		citations
	};
}
function pickDistractors(correctTerm, pool, count = 3) {
	const correctLower = correctTerm.toLowerCase();
	const isDevanagari = /[\u0900-\u097F]/.test(correctTerm);
	const minWordLen = isDevanagari ? 2 : 3;
	const filtered = pool.filter((w) => w.toLowerCase() !== correctLower && w.length >= minWordLen && !correctLower.includes(w.toLowerCase()) && !w.toLowerCase().includes(correctLower));
	const unique = Array.from(new Set(filtered));
	const distractors = [];
	for (const w of unique) {
		distractors.push(isDevanagari ? w : w.charAt(0).toUpperCase() + w.slice(1));
		if (distractors.length >= count) break;
	}
	const fallbacks = isDevanagari ? [
		"माथिको कुनै पनि होइन",
		"अन्य विषयवस्तु",
		"फरक उत्तर",
		"सम्बन्धित होइन"
	] : [
		"None of the above",
		"General concept",
		"Unrelated factor",
		"Alternative process"
	];
	while (distractors.length < count) distractors.push(fallbacks[distractors.length % fallbacks.length]);
	return distractors;
}
function deterministicShuffle(arr, seed) {
	const copy = [...arr];
	let s = seed + 17;
	for (let i = copy.length - 1; i > 0; i--) {
		s = (s * 9301 + 49297) % 233280;
		const j = s % (i + 1);
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}
function extractFactCandidates(chunks) {
	const usableChunks = chunks.filter((c) => !isPlaceholderChunkText(c.text));
	const allKeywords = extractKeywords(usableChunks.map((c) => c.text).join(" "), 80);
	const candidates = [];
	const seenSentences = /* @__PURE__ */ new Set();
	const collect = (minSentenceLen, minAsciiKwLen, minIndicKwLen) => {
		for (const chunk of usableChunks) {
			const sentences = splitSentences(chunk.text, minSentenceLen);
			for (const sentence of sentences) {
				if (sentence.length < minSentenceLen || sentence.length > 320) continue;
				const normKey = sentence.toLowerCase();
				if (seenSentences.has(normKey)) continue;
				const kws = extractKeywords(sentence, 6).filter((w) => {
					const isIndic = /[\u0900-\u097F\u0600-\u06FF]/.test(w);
					return w.length >= (isIndic ? minIndicKwLen : minAsciiKwLen);
				});
				if (kws.length === 0) continue;
				seenSentences.add(normKey);
				candidates.push({
					sentence,
					keyword: kws[0],
					pageNumber: chunk.pageNumber,
					chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`
				});
			}
		}
	};
	collect(28, 4, 3);
	if (candidates.length < 5) collect(12, 3, 2);
	if (candidates.length === 0 && usableChunks.length > 0) for (const chunk of usableChunks) {
		const snippet = cleanSnippet(chunk.text, 180);
		if (snippet.length < 8) continue;
		const kws = extractKeywords(snippet, 4).filter((w) => w.length >= 2);
		if (kws.length === 0) continue;
		candidates.push({
			sentence: snippet,
			keyword: kws[0],
			pageNumber: chunk.pageNumber,
			chapterTitle: chunk.chapterTitle || `Page ${chunk.pageNumber}`
		});
	}
	return {
		candidates,
		allKeywords
	};
}
function generateOfflineQuestions(params) {
	const { questionType, count, bookTitle, chapterTitle, chunks } = params;
	const { candidates, allKeywords } = extractFactCandidates(chunks);
	if (candidates.length === 0) return [{
		id: "q1",
		prompt: `Summarize the main topic covered in ${chapterTitle || bookTitle}.`,
		modelAnswer: cleanSnippet(chunks[0]?.text || "Refer to the uploaded textbook chapter.", 260),
		explanation: "Generated directly from the uploaded textbook content.",
		pageReference: chunks[0]?.pageNumber || 1
	}];
	const desired = Math.min(Math.max(1, count), Math.max(1, candidates.length));
	const step = candidates.length > desired ? (candidates.length - 1) / Math.max(1, desired - 1) : 1;
	const picked = Array.from({ length: desired }, (_, i) => candidates[Math.min(candidates.length - 1, Math.round(i * step))]);
	if (questionType === "match") {
		const pairs = picked.slice(0, Math.min(5, picked.length)).map((c) => {
			return {
				left: c.keyword.charAt(0).toUpperCase() + c.keyword.slice(1),
				right: cleanSnippet(replaceTermUnicodeSafe(c.sentence, c.keyword, "_____", true), 110)
			};
		});
		return [{
			id: "q1",
			prompt: `Match each textbook key term from "${chapterTitle || bookTitle}" with its correct statement:`,
			modelAnswer: pairs.map((p) => `${p.left} → ${p.right}`).join("\n"),
			explanation: `All terms are taken directly from ${bookTitle} (Page ${picked[0].pageNumber}).`,
			pageReference: picked[0].pageNumber,
			matchPairs: pairs
		}];
	}
	return picked.map((item, idx) => {
		const id = `q${idx + 1}`;
		const capKey = item.keyword.charAt(0).toUpperCase() + item.keyword.slice(1);
		const blanked = replaceTermUnicodeSafe(item.sentence, item.keyword, "________");
		if (questionType === "mcq") {
			const options = deterministicShuffle([capKey, ...pickDistractors(item.keyword, allKeywords, 3)], idx + item.pageNumber);
			const correctOptionIndex = options.indexOf(capKey);
			return {
				id,
				prompt: `Complete the textbook statement: "${blanked}"`,
				options,
				correctOptionIndex,
				modelAnswer: capKey,
				explanation: `According to ${bookTitle} (Page ${item.pageNumber}): ${item.sentence}`,
				pageReference: item.pageNumber
			};
		}
		if (questionType === "true_false") {
			const makeFalse = idx % 2 === 1 && allKeywords.length > 3;
			const altWord = pickDistractors(item.keyword, allKeywords, 1)[0];
			const statement = makeFalse ? replaceTermUnicodeSafe(item.sentence, item.keyword, altWord) : item.sentence;
			const correctOptionIndex = makeFalse ? 1 : 0;
			return {
				id,
				prompt: `True or False: ${statement}`,
				options: ["True", "False"],
				correctOptionIndex,
				modelAnswer: makeFalse ? "False" : "True",
				explanation: makeFalse ? `False. The textbook states on Page ${item.pageNumber}: "${item.sentence}"` : `True. Directly stated on Page ${item.pageNumber} of ${bookTitle}.`,
				pageReference: item.pageNumber
			};
		}
		if (questionType === "fill_blank") return {
			id,
			prompt: `Fill in the blank: ${blanked}`,
			modelAnswer: capKey,
			explanation: `Textbook reference (Page ${item.pageNumber}): ${item.sentence}`,
			pageReference: item.pageNumber
		};
		if (questionType === "long" || questionType === "important_exam") {
			const neighbor = candidates[Math.min(candidates.length - 1, idx + 1)];
			const longAnswer = neighbor && neighbor.sentence !== item.sentence ? `${item.sentence} ${neighbor.sentence}` : item.sentence;
			return {
				id,
				prompt: questionType === "important_exam" ? `[Exam Practice] Explain the concept of "${capKey}" as described in ${item.chapterTitle}.` : `Write a detailed explanation about "${capKey}" based on ${item.chapterTitle}.`,
				modelAnswer: longAnswer,
				explanation: `Refer to Page ${item.pageNumber} of ${bookTitle} for full details.`,
				pageReference: item.pageNumber
			};
		}
		return {
			id,
			prompt: `What does the textbook explain about "${capKey}"?`,
			modelAnswer: item.sentence,
			explanation: `Source: ${bookTitle}, ${item.chapterTitle}, Page ${item.pageNumber}.`,
			pageReference: item.pageNumber
		};
	});
}
function evaluateOfflineWrittenAnswer(params) {
	const { studentAnswer, modelAnswer } = params;
	const trimmed = studentAnswer.trim();
	if (!trimmed) return {
		isCorrect: false,
		score: 0,
		feedback: "No answer written yet.",
		tip: "Read the textbook page reference and try writing the main idea in your own words."
	};
	const modelLower = modelAnswer.toLowerCase().trim();
	const studentLower = trimmed.toLowerCase();
	if (studentLower === modelLower || modelLower.length <= 25 && studentLower.includes(modelLower)) return {
		isCorrect: true,
		score: 10,
		feedback: "Excellent! Your answer matches the textbook accurately.",
		tip: "Great work—keep revising regularly."
	};
	const modelTerms = Array.from(new Set(tokenizeText(modelAnswer)));
	const studentTerms = new Set(tokenizeText(studentAnswer));
	if (modelTerms.length === 0) {
		const pass = trimmed.length >= 12;
		return {
			isCorrect: pass,
			score: pass ? 8 : 4,
			feedback: pass ? "Good effort!" : "Try expanding your answer with more detail from the textbook.",
			tip: "Compare your answer with the textbook model answer below."
		};
	}
	const matched = [];
	const missing = [];
	for (const term of modelTerms) if (studentTerms.has(term) || studentLower.includes(term)) matched.push(term);
	else missing.push(term);
	const ratio = matched.length / modelTerms.length;
	const score = Math.min(10, Math.max(1, Math.round(ratio * 10)));
	return {
		isCorrect: score >= 6,
		score,
		feedback: score >= 8 ? "Great job! You included the key concepts from the textbook." : score >= 6 ? "Good answer! You covered the main idea, and you can make it even stronger." : "Partially correct. Compare your answer with the textbook model answer to strengthen key points.",
		tip: missing.length > 0 ? `Try including key textbook terms like: ${missing.slice(0, 4).join(", ")}.` : "Well-structured answer!"
	};
}
function generateOfflineExam(params) {
	const { difficulty, questionCount, bookTitle, chunks, approvedPacks, fallbackQuestions } = params;
	const results = [];
	if (approvedPacks && approvedPacks.length > 0) for (const pack of approvedPacks) {
		if (pack.approvalStatus !== "approved") continue;
		const packMcqs = [...pack.mcqs || [], ...pack.practiceTestQuestions || []];
		for (const entry of packMcqs) {
			if (!entry.options || entry.options.length < 2) continue;
			const correctIdx = typeof entry.correctOptionIndex === "number" && entry.correctOptionIndex >= 0 && entry.correctOptionIndex < entry.options.length ? entry.correctOptionIndex : Math.max(0, entry.options.findIndex((o) => o.trim().toLowerCase() === entry.answer.trim().toLowerCase()));
			results.push({
				id: `exam_q_${results.length + 1}`,
				question: entry.question,
				options: entry.options,
				correctIndex: correctIdx,
				explanation: entry.explanation || `Textbook answer (Page ${entry.pageReference}): ${entry.answer}`,
				pageReference: entry.pageReference || 1,
				chapterTitle: pack.chapterTitle || `Page ${entry.pageReference || 1}`
			});
			if (results.length >= questionCount) return results;
		}
	}
	const { candidates, allKeywords } = extractFactCandidates(chunks);
	if (candidates.length > 0) {
		const filtered = candidates.filter((c) => {
			if (difficulty === "easy") return c.sentence.length <= 150;
			if (difficulty === "hard") return c.sentence.length >= 75;
			return true;
		});
		const source = filtered.length >= 3 ? filtered : candidates;
		const needed = Math.max(0, questionCount - results.length);
		const count = Math.min(needed, Math.max(1, source.length));
		const step = source.length > count ? (source.length - 1) / Math.max(1, count - 1) : 1;
		for (let idx = 0; idx < count; idx++) {
			const item = source[Math.min(source.length - 1, Math.round(idx * step))];
			const isDevanagari = /[\u0900-\u097F]/.test(item.keyword);
			const displayKey = isDevanagari ? item.keyword : item.keyword.charAt(0).toUpperCase() + item.keyword.slice(1);
			const blanked = replaceTermUnicodeSafe(item.sentence, item.keyword, "________");
			const options = deterministicShuffle([displayKey, ...pickDistractors(item.keyword, allKeywords, 3)], (idx + results.length) * 13 + item.pageNumber);
			const correctIndex = options.indexOf(displayKey);
			const stem = isDevanagari ? difficulty === "hard" ? `${item.chapterTitle} अनुसार खाली ठाउँमा मिल्ने सही शब्द छान्नुहोस्:\n"${blanked}"` : `पाठ्यपुस्तक (${bookTitle}) अनुसार खाली ठाउँ भर्नुहोस्:\n"${blanked}"` : difficulty === "hard" ? `Based on ${item.chapterTitle}, which term correctly completes this textbook concept?\n"${blanked}"` : difficulty === "easy" ? `Choose the correct word from the textbook: "${blanked}"` : `According to ${bookTitle}, fill in the missing term: "${blanked}"`;
			results.push({
				id: `exam_q_${results.length + 1}`,
				question: stem,
				options,
				correctIndex,
				explanation: `Textbook reference (Page ${item.pageNumber}, ${item.chapterTitle}): ${item.sentence}`,
				pageReference: item.pageNumber,
				chapterTitle: item.chapterTitle
			});
		}
	}
	if (results.length > 0) return results.slice(0, questionCount);
	if (fallbackQuestions && fallbackQuestions.length > 0) {
		const shuffled = deterministicShuffle(fallbackQuestions, bookTitle.length * 31 + questionCount);
		return shuffled.slice(0, Math.min(questionCount, shuffled.length)).map((q, idx) => ({
			...q,
			id: `exam_q_${idx + 1}`
		}));
	}
	return [];
}
function lookupWordOffline(params) {
	const { selection, context, allChunks, language } = params;
	const term = selection.trim().slice(0, 80);
	const termLower = term.toLowerCase();
	const pronunciation = /^[a-z\s-]+$/i.test(term) ? term.split(/\s+/).map((w) => guessSyllables(w)).join(" ") : term;
	const matchedPages = [];
	for (const ch of allChunks) if (ch.text.toLowerCase().includes(termLower)) {
		const sentence = splitSentences(ch.text).find((s) => s.toLowerCase().includes(termLower)) || cleanSnippet(ch.text, 160);
		matchedPages.push({
			bookTitle: ch.bookTitle,
			pageNumber: ch.pageNumber,
			snippet: cleanSnippet(sentence, 180)
		});
		if (matchedPages.length >= 3) break;
	}
	const contextSentence = splitSentences(context).find((s) => s.toLowerCase().includes(termLower)) || matchedPages[0]?.snippet || cleanSnippet(context, 180);
	return {
		term,
		pronunciation,
		simpleMeaning: language === "ne" ? `पाठ्यपुस्तकमा "${term}" को प्रयोग: ${contextSentence}` : `Textbook context for "${term}": ${contextSentence}`,
		example: matchedPages.length > 0 ? `Found in ${matchedPages[0].bookTitle} (Page ${matchedPages[0].pageNumber}): "${matchedPages[0].snippet}"` : `Read the surrounding paragraph carefully to understand how "${term}" connects to the topic.`,
		matchedPages
	};
}
/**
* Builds real, zero-dummy Questions & Answers directly from the extracted text
* of every page (Page 1, Page 2, Page 3...) of a loaded PDF textbook.
* 1) First detects explicit Q&A pairs already present in the PDF text.
* 2) Then builds accurate definition & concept Q&As strictly from the real page sentences.
*/
function buildPageWiseQaFromChunks(chunks, bookTitle) {
	if (chunks.length === 0) return [];
	const byPage = /* @__PURE__ */ new Map();
	const sorted = [...chunks].sort((a, b) => a.pageNumber - b.pageNumber || a.chunkIndex - b.chunkIndex);
	for (const ch of sorted) {
		const existing = byPage.get(ch.pageNumber);
		if (!existing) byPage.set(ch.pageNumber, {
			bookId: ch.bookId,
			chapterTitle: ch.chapterTitle || `Page ${ch.pageNumber}`,
			printedPageNumber: ch.printedPageNumber ?? null,
			text: ch.text
		});
		else existing.text = `${existing.text}\n${ch.text}`;
	}
	const results = [];
	for (const [pageNumber, entry] of byPage.entries()) {
		const pageText = entry.text.trim();
		if (pageText.length < 20) continue;
		const pageSeen = /* @__PURE__ */ new Set();
		const addQa = (question, answer, category) => {
			const qClean = question.replace(/\s+/g, " ").trim();
			const aClean = answer.replace(/\s+/g, " ").trim();
			if (qClean.length < 10 || aClean.length < 12) return;
			const dedupeKey = qClean.toLowerCase().slice(0, 55);
			if (pageSeen.has(dedupeKey)) return;
			pageSeen.add(dedupeKey);
			results.push({
				id: `auto_qa_${entry.bookId}_p${pageNumber}_${results.length + 1}`,
				bookId: entry.bookId,
				bookTitle,
				pageNumber,
				printedPageNumber: entry.printedPageNumber,
				chapterTitle: entry.chapterTitle,
				question: qClean,
				answer: aClean,
				category
			});
		};
		const inlineQaRegex = /(?:^|[\n.।!?]\s*)(?:Q\.?\s*\d*|Question\s*\d*|प्रश्न\s*[0-9०-९]*)\s*[:.\-–]?\s*([^\n?]+?\?)\s*(?:Ans\.?|Answer|A\.?|उत्तर)\s*[:.\-–]?\s*([^\n]+(?:\n(?!(?:Q\.?\s*\d*|Question\s*\d*|प्रश्न\s*[0-9०-९]*)\s*[:.\-–]?)[^\n]+)?)/gi;
		let remainingText = pageText;
		let inlineMatch;
		while ((inlineMatch = inlineQaRegex.exec(pageText)) !== null) {
			const qText = inlineMatch[1]?.trim() || "";
			const aText = inlineMatch[2]?.trim() || "";
			if (qText.length >= 6 && aText.length >= 10) {
				addQa(qText, aText, "textbook");
				remainingText = remainingText.replace(inlineMatch[0], "\n");
			}
		}
		const lines = remainingText.split("\n").map((l) => l.trim()).filter(Boolean);
		for (let i = 0; i < lines.length; i++) {
			const qMatch = lines[i].match(/^(?:Q\.?\s*\d*|Question\s*\d*|प्रश्न\s*[0-9०-९]*)\s*[:.\-–]?\s*(.+)$/i);
			if (qMatch && qMatch[1] && qMatch[1].length >= 8) {
				const aMatch = (lines[i + 1] || "").match(/^(?:Ans\.?|Answer|A\.?|उत्तर)\s*[:.\-–]?\s*(.+)$/i);
				if (aMatch && aMatch[1]) {
					addQa(qMatch[1], aMatch[1], "textbook");
					i++;
				}
			}
		}
		const GENERIC_SKIP_TERMS = /* @__PURE__ */ new Set([
			"anything",
			"something",
			"everything",
			"nothing",
			"someone",
			"everyone",
			"because",
			"through",
			"between",
			"without",
			"another",
			"different",
			"important",
			"example",
			"answer",
			"question",
			"following",
			"called",
			"known",
			"makes",
			"using",
			"किसे",
			"कहते",
			"कहलाता",
			"कहलाती",
			"कैसे",
			"क्या",
			"होता",
			"होती",
			"होते",
			"भनिन्छ",
			"हुन्छ",
			"प्रश्न",
			"उत्तर",
			"किसी",
			"वस्तु",
			"क्रिया"
		]);
		const extractCleanTopicTerm = (sentence, devanagari) => {
			if (devanagari) return (sentence.match(/[\u0900-\u097F]{2,}/g) || []).filter((w) => !GENERIC_SKIP_TERMS.has(w) && w.length >= 2)[0] || null;
			const kws = extractKeywords(sentence, 5).filter((w) => w.length >= 4 && !GENERIC_SKIP_TERMS.has(w.toLowerCase()));
			if (!kws[0]) return null;
			return kws[0].charAt(0).toUpperCase() + kws[0].slice(1);
		};
		const usedTerms = /* @__PURE__ */ new Set();
		const sentences = splitSentences(remainingText);
		const isDevanagari = /[\u0900-\u097F]/.test(remainingText);
		for (const sentence of sentences) {
			if (pageSeen.size >= 4) break;
			if (/^(?:Q\.?|Question|Ans\.?|Answer|प्रश्न|उत्तर)\s*[:.\-–]/i.test(sentence)) continue;
			const defEn = sentence.match(/^([A-Z][A-Za-z0-9\s\-]{2,42}?)\s+(is defined as|is the|is a|is an|are the|are|means|refers to)\s+(.{18,})$/);
			if (defEn) {
				const subject = defEn[1].trim();
				const verb = defEn[2].toLowerCase().startsWith("are") ? "are" : "is";
				if (subject.split(/\s+/).length <= 6 && !/^(this|that|these|those|it|there|here|they|we|you|some|many|all|anything|something)\b/i.test(subject)) {
					usedTerms.add(subject.toLowerCase());
					addQa(`What ${verb} ${subject}?`, sentence, "definition");
					continue;
				}
			}
			if (isDevanagari && /(?:भनिन्छ|हो|हुन्छ|भन्नाले)/.test(sentence)) {
				const term = extractCleanTopicTerm(sentence, true);
				if (term && !usedTerms.has(term)) {
					usedTerms.add(term);
					addQa(`"${term}" भनेको के हो? (पृष्ठ ${pageNumber})`, sentence, "definition");
					continue;
				}
			}
		}
		for (let i = 0; i < sentences.length && pageSeen.size < 3; i++) {
			const sentence = sentences[i];
			if (/^(?:Q\.?|Question|Ans\.?|Answer|प्रश्न|उत्तर)\s*[:.\-–]/i.test(sentence)) continue;
			const keyTerm = extractCleanTopicTerm(sentence, isDevanagari);
			if (!keyTerm || usedTerms.has(keyTerm.toLowerCase())) continue;
			usedTerms.add(keyTerm.toLowerCase());
			const nextSentence = sentences[i + 1];
			const combinedAnswer = nextSentence && sentence.length < 130 ? `${sentence} ${nextSentence}` : sentence;
			if (isDevanagari) addQa(`पृष्ठ ${pageNumber} अनुसार "${keyTerm}" बारे बुझाइदिनुहोस्।`, combinedAnswer, pageSeen.size === 0 ? "important" : "short");
			else addQa(`Explain "${keyTerm}" as taught on Page ${pageNumber}.`, combinedAnswer, pageSeen.size === 0 ? "important" : "short");
		}
		if (pageSeen.size === 0 && pageText.length >= 20) addQa(`What are the key points covered on Page ${pageNumber} (${lines[0]?.slice(0, 75) || `Page ${pageNumber}`})?`, cleanSnippet(pageText, 380), "short");
	}
	return results;
}
// src/lib/preetiToUnicode.ts
/**
* Offline Preeti / Kantipur / Fontasy Himali Legacy Nepali Font -> Unicode Devanagari Converter
*
* Official Nepal CDC PDF textbooks (e.g., मेरो नेपाली कक्षा १) frequently embed
* legacy ASCII-mapped Preeti / Kantipur fonts where PDF text extraction yields
* strings such as:
*   "d]/f] g]kfnL, sIff !"      -> "मेरो नेपाली, कक्षा १"
*   "g]kfn ;/sf/"               -> "नेपाल सरकार"
*   "lzIff, lj1fg tyf k|ljlw dGqfno" -> "शिक्षा, विज्ञान तथा प्रविधि मन्त्रालय"
*   "kf7\o•d ljsf; s]Gb|"       -> "पाठ्यक्रम विकास केन्द्र"
*
* This module automatically detects Preeti-encoded lines/pages while leaving
* genuine English and already-Unicode Nepali text completely untouched.
*/
var DEVANAGARI_RE = /[\u0900-\u097F]/g;
/**
* Determines whether a single line or passage is encoded in legacy Preeti/Kantipur font.
* Strictly guards against false positives on standard English sentences and already-Unicode Nepali text.
*/
function isLikelyPreetiText(text) {
	const sample = (text || "").trim();
	if (sample.length < 3) return false;
	const devMatches = sample.match(DEVANAGARI_RE) || [];
	if (devMatches.length >= 6 && devMatches.length / Math.max(1, sample.length) > .15) return false;
	let score = 0;
	if (/(?:d\]\/f\]|g\]kfn|sIff|kf7|ljsf;|ljBfno|dGqfno|;\/sf\/|xfd\|f\]|lzIff|k\|ljlw|lj1fg|eStk'\/|ljBfyL\{|k\|sfzg|ljifo;'rL|x'G5|5g\\|nfO\{|ug'\{|ePsf|dfq|af6|kl\/jf\/|;fyL|uLt|syf|rIq|k9|n\]v|;'g|eg)/.test(sample)) score += 5;
	const fCloseBracket = (sample.match(/f[\]}]/g) || []).length;
	if (fCloseBracket >= 1) score += Math.min(4, fCloseBracket * 2);
	const internalSpecials = (sample.match(/[a-zA-Z][\\|{}[\]';:`/][a-zA-Z0-9fL]/g) || []).length;
	if (internalSpecials >= 1) score += Math.min(5, internalSpecials * 2);
	const cdcExtended = (sample.match(/[•Œ´‰£Ÿìµ¼Ò¥¿æÆÛ÷]/g) || []).length;
	if (cdcExtended >= 1) score += Math.min(4, cdcExtended * 2);
	const trailingMatras = (sample.match(/[a-zA-Z][\]}'"`\\{](?=\s|$|[,.!?;:])/g) || []).length;
	if (trailingMatras >= 1) score += Math.min(4, trailingMatras * 2);
	const leadingPreeti = (sample.match(/(?:^|\s)[;:/][a-zA-Z]/g) || []).length;
	if (leadingPreeti >= 1) score += Math.min(4, leadingPreeti * 2);
	if ((sample.match(/[a-z][A-Z][a-z]/g) || []).length + (sample.match(/[a-z]L(?=\s|$|[,.!?;:])/g) || []).length >= 2) score += 3;
	if (/[a-zA-Z]\s+M(?:\s|$)/.test(sample)) score += 3;
	if (/={4,}/.test(sample)) score += 2;
	if ((sample.match(/\b(?:the|and|for|that|this|with|from|have|are|was|were|will|what|when|where|which|your|their|about|page|chapter|grade|english|science|math|school|student|lesson|exercise|question|answer)\b/gi) || []).length >= 3 && fCloseBracket === 0 && internalSpecials === 0 && cdcExtended === 0) return false;
	return score >= 3;
}
var PREETI_CHAR_MAP = {
	s: "क",
	v: "ख",
	u: "ग",
	"3": "घ",
	"ª": "ङ",
	r: "च",
	"5": "छ",
	h: "ज",
	"´": "झ",
	"`": "ञ",
	"6": "ट",
	"7": "ठ",
	"8": "ड",
	"9": "ढ",
	"0": "ण्",
	t: "त",
	y: "थ",
	b: "द",
	w: "ध",
	g: "न",
	k: "प",
	"Œ": "फ",
	a: "ब",
	e: "भ",
	d: "म",
	o: "य",
	"/": "र",
	n: "ल",
	j: "व",
	z: "श",
	";": "स",
	x: "ह",
	S: "क्",
	V: "ख्",
	U: "ग्",
	"£": "घ्",
	R: "च्",
	H: "ज्",
	"‰": "झ्",
	"~": "ञ्",
	"\\": "्",
	N: "ल्",
	T: "त्",
	Y: "थ्",
	W: "ध्",
	G: "न्",
	K: "प्",
	A: "ब्",
	E: "भ्",
	D: "म्",
	"Ò": "य्",
	J: "व्",
	Z: "श्",
	":": "स्",
	X: "ह्",
	i: "ष्",
	I: "क्ष्",
	"1": "ज्ञ",
	"2": "द्द",
	"4": "द्य",
	B: "द्य",
	"°": "ङ्क",
	"±": "ङ्ख",
	"²": "ङ्ग",
	"³": "ङ्घ",
	"µ": "त्र्",
	"¶": "त्त",
	"·": "ट्ट",
	"¸": "ठ्ठ",
	"¹": "ड्ड",
	"º": "ढ्ढ",
	"»": "द्ब",
	"¼": "ह्र",
	"½": "हृ",
	"¾": "द्म",
	"¿": "रू",
	"À": "रु",
	"Á": "ह्य",
	"Â": "ह्व",
	"Ã": "ह्म",
	"Ä": "ह्न",
	"Å": "ह्ल",
	"È": "क्त",
	"É": "क्त",
	"Í": "ङ्क",
	"Î": "ञ्च",
	"Ï": "ञ्ज",
	"Ñ": "ट्ट",
	"Ó": "ठ्ठ",
	"Ô": "ड्ड",
	"Õ": "ढ्ढ",
	"Ö": "द्ग",
	"×": "द्घ",
	"Ø": "द्द",
	"Ù": "द्ध",
	"Ý": "द्ब",
	"Þ": "द्भ",
	"ß": "द्म",
	"à": "द्य",
	"á": "द्व",
	"â": "क्त",
	"ã": "क्र",
	"ä": "त्त्व",
	"å": "द्व",
	"ç": "ञ्च",
	"è": "ट्ट",
	"é": "ठ्ठ",
	"ê": "ड्ड",
	"ë": "ढ्ढ",
	"ì": "त्त्व",
	"í": "त्न",
	"î": "त्र",
	"ï": "द्व",
	"ð": "द्ध",
	"ñ": "द्य",
	"ò": "द्व",
	"ó": "न्त",
	"ô": "न्त्",
	"õ": "न्न",
	"ö": "प्त",
	"ø": "प्र",
	"ù": "फ्र",
	"ú": "ब्र",
	"û": "भ्र",
	"ü": "म्र",
	"ý": "श्र",
	"þ": "स्त",
	"ÿ": "स्त्र",
	"Ÿ": "द्द",
	"•": "क्र",
	"¥": "र्‍",
	"§": "ट्ट",
	"¨": "ठ्ठ",
	"©": "ड्ड",
	"«": "्र",
	"|": "्र",
	q: "त्र",
	Q: "त्त",
	"¤": "्र",
	"¦": "त्र",
	"ƒ": "ङ्क",
	"„": "ङ्ख",
	"†": "ङ्ग",
	"‡": "ङ्घ",
	"ˆ": "झ्",
	"Š": "त्र्",
	"‹": "द्र",
	"Ž": "द्ध",
	"“": "ँ",
	"”": "”",
	"–": "–",
	"—": "—",
	"˜": "ँ",
	"™": "द्ध",
	"š": "द्द",
	"›": "द्व",
	"œ": "फ",
	"ž": "झ",
	c: "अ",
	O: "इ",
	p: "उ",
	P: "ए",
	C: "ऋ",
	f: "ा",
	l: "ि",
	L: "ी",
	"'": "ु",
	"\"": "ू",
	"[": "ृ",
	"]": "े",
	"}": "ै",
	"+": "ं",
	F: "ँ",
	"‘": "ँ",
	"’": "ु",
	"´ ": "झ ",
	M: "ः",
	"{": "र्",
	">": "श्र",
	"!": "१",
	"@": "२",
	"#": "३",
	"$": "४",
	"%": "५",
	"^": "६",
	"&": "७",
	"*": "८",
	"(": "९",
	")": "०",
	".": "।",
	"=": ".",
	"<": "?",
	"Û": "!",
	"-": "(",
	"_": ")",
	"÷": "/",
	",": ",",
	"æ": "“",
	"Æ": "”",
	"…": "‘",
	"Ú": "’",
	"?": "रु",
	"¿ ": "रू ",
	"Ù ": "द्ध ",
	"\\ ": "् "
};
var MULTI_CHAR_REPLACEMENTS = [
	["cf]", "ओ"],
	["cf}", "औ"],
	["cf", "आ"],
	["O{", "ई"],
	["pm", "ऊ"],
	["P]", "ऐ"],
	["c+", "अं"],
	["cM", "अः"],
	["0f", "ण"],
	["k|m", "फ्र"],
	["km", "फ"],
	["qm", "क्र"],
	["j|m", "क्र"],
	["em", "झ"],
	["Í", "ङ्क"],
	["Î", "ञ्च"],
	["Ï", "ञ्ज"],
	["If", "क्ष"],
	["if", "ष"],
	["sf", "का"],
	["vf", "खा"],
	["uf", "गा"],
	["3f", "घा"],
	["rf", "चा"],
	["5f", "छा"],
	["hf", "जा"],
	["tf", "ता"],
	["yf", "था"],
	["bf", "दा"],
	["wf", "धा"],
	["gf", "ना"],
	["kf", "पा"],
	["af", "बा"],
	["ef", "भा"],
	["df", "मा"],
	["of", "या"],
	["/f", "रा"],
	["nf", "ला"],
	["jf", "वा"],
	["zf", "शा"],
	[";f", "सा"],
	["xf", "हा"],
	["f]", "ो"],
	["f}", "ौ"],
	["fF", "ाँ"],
	["f+", "ां"],
	["]F", "ेँ"],
	["]+", "ें"],
	["}F", "ैँ"],
	["}+", "ैं"],
	["LF", "ीँ"],
	["L+", "ीं"],
	["Vf", "ख"],
	["Zf", "श"],
	["Uf", "ग"],
	["Rf", "च"],
	["Hf", "ज"],
	["Tf", "त"],
	["Yf", "थ"],
	["Wf", "ध"],
	["Gf", "न"],
	["Kf", "प"],
	["Af", "ब"],
	["Ef", "भ"],
	["Df", "म"],
	["Nf", "ल"],
	["Jf", "व"],
	["Sf", "क"],
	["£f", "घ"],
	["‰f", "झ"],
	["~f", "ञ"],
	["µf", "त्र"]
];
/**
* Reorders Devanagari short-i matra (`ि`, typed as `l` BEFORE consonant cluster in Preeti)
* so it sits AFTER the full consonant (or conjunct cluster) in Unicode.
*
* Examples:
*   "ि" + "व" -> "वि"
*   "ि" + "क्" + "ष" -> "क्षि"
*   "ि" + "स्" + "थ" -> "स्थि"
*   "ि" + "प्र" -> "प्रि"
*/
function reorderShortIMatra(text) {
	return text.replace(/ि((?:[क-ह]्)*[क-ह])/g, "$1ि");
}
/**
* Reorders Devanagari reph (`र्`, typed as `{` AFTER the consonant + vowel signs in Preeti)
* so it sits BEFORE the consonant cluster in Unicode.
*
* Examples:
*   "ग" + "नु" + "र्" -> "गर्नु"
*   "का" + "र्य" -> handled via "य" + "र्" -> "र्य"
*   "वि" + "द्या" + "थी" + "र्" -> "विद्यार्थी"
*/
function reorderReph(text) {
	return text.replace(/((?:[क-ह]्)*[क-ह][ािीुूृेैोौंँ]*)\uE001/g, "र्$1");
}
/**
* Cleans up any remaining half-consonant + `ा` or double-halanta artifacts.
*/
function polishDevanagariUnicode(text) {
	return text.replace(/\uE001/g, "र्").replace(/([क-ह])ि(्र)/g, "$1$2ि").replace(/([क-ह])([ाीुूेैोौ])(्र)/g, "$1$3$2").replace(/्ा/g, "").replace(/अा/g, "आ").replace(/अो/g, "ओ").replace(/अौ/g, "औ").replace(/एे/g, "ऐ").replace(/ाे/g, "ो").replace(/ाै/g, "ौ").replace(/ोे/g, "ो").replace(/ौै/g, "ौ").replace(/([क-ह])\s+([ाीुूृेैोौंँः्])/g, "$1$2").replace(/([क-ह]ि)र्(?![क-ह])/g, "र्$1").replace(/\s+([।,?!;:])/g, "$1").replace(/[ \t]{2,}/g, " ").normalize("NFC");
}
/**
* Converts a Preeti-encoded string into clean Unicode Devanagari.
*/
function convertPreetiToUnicode(input) {
	if (!input) return "";
	let s = input;
	let trailingPageNum = "";
	const trailingNumMatch = s.match(/^(.*?)(\s+\d{1,4})$/);
	if (trailingNumMatch && trailingNumMatch[1].trim().length >= 3) {
		s = trailingNumMatch[1];
		trailingPageNum = trailingNumMatch[2];
	}
	s = s.replace(/(^|\s)M(?=\s|$)/g, "$1");
	s = s.replace(/:f/g, "सा");
	s = s.replace(/O\{/g, "ई");
	s = s.replace(/\{/g, "");
	for (const [from, to] of MULTI_CHAR_REPLACEMENTS) if (s.includes(from)) s = s.split(from).join(to);
	let out = "";
	for (let i = 0; i < s.length; i++) {
		const ch = s[i];
		if (ch === "") {
			out += ch;
			continue;
		}
		if (ch === "") {
			out += ":";
			continue;
		}
		const mapped = PREETI_CHAR_MAP[ch];
		if (mapped !== void 0) out += mapped;
		else out += ch;
	}
	out = reorderShortIMatra(out);
	out = reorderReph(out);
	out = polishDevanagariUnicode(out);
	return trailingPageNum ? `${out}${trailingPageNum}` : out;
}
/**
* Smart PDF Text Normalizer for MY SMART SCHOOL:
* - Processes text line-by-line so mixed Nepali (Preeti) + English (ASCII) pages
*   convert ONLY the Preeti lines while preserving English lines, URLs, emails, and ISBNs!
* - Also normalizes already-Unicode Devanagari text (NFC + broken matra spacing).
*/
function normalizeNepaliPdfText(rawText) {
	if (!rawText) return "";
	const normalizedNewlines = rawText.replace(/\r\n/g, "\n").replace(/\uFEFF|\u200B/g, "");
	const wholeIsPreeti = isLikelyPreetiText(normalizedNewlines);
	return normalizedNewlines.split("\n").map((line) => {
		const trimmed = line.trim();
		if (!trimmed) return "";
		if (trimmed.startsWith("©")) {
			const rest = trimmed.slice(1).trim();
			if (isLikelyPreetiText(rest)) return `© ${convertPreetiToUnicode(rest)}`;
			return trimmed;
		}
		if (/^isbn\b/i.test(trimmed)) return trimmed.replace(/\s+M\s+/g, ": ").replace(/[ \t]{2,}/g, " ");
		if (/^(?:https?:\/\/|www\.|copyright|all rights reserved)/i.test(trimmed) || /@[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return trimmed;
		const devChars = (trimmed.match(DEVANAGARI_RE) || []).length;
		if (devChars >= 3 && devChars / Math.max(1, trimmed.length) > .25) return trimmed.normalize("NFC").replace(/([क-ह])\s+([ािीुूृेैोौंँः्])/g, "$1$2").replace(/\s+([।,?!;:])/g, "$1").replace(/[ \t]{2,}/g, " ").trim();
		if (isLikelyPreetiText(trimmed)) return convertPreetiToUnicode(trimmed);
		if (wholeIsPreeti) {
			if (!/\b(?:the|and|for|with|from|page|chapter|class|grade|nepal|government|ministry|education|curriculum|english|book|unit|lesson|copyright|printed|published|edition|www|http)\b/i.test(trimmed)) {
				if (/^\d{1,4}$/.test(trimmed)) return trimmed;
				return convertPreetiToUnicode(trimmed);
			}
		}
		return trimmed.replace(/[ \t]{2,}/g, " ");
	}).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
// src/lib/pdfProcessor.ts
if (typeof window !== "undefined" && typeof pdf_worker_min_default === "string" && pdf_worker_min_default.length > 0) GlobalWorkerOptions.workerSrc = pdf_worker_min_default;
/** Default configurable ceiling (500 MB); real server cap is queried dynamically via /api/local-pdfs/config */
var MAX_PDF_BYTES = 524288e3;
var LARGE_PDF_STREAM_THRESHOLD_BYTES = 50331648;
function resolvePdfJsAssetBaseUrl(subPath) {
	const cleanSub = subPath.replace(/^\/+/, "");
	if (typeof window !== "undefined" && window.location) {
		const protocol = window.location.protocol;
		if (protocol === "http:" || protocol === "https:") return `${window.location.origin}/${cleanSub}`;
		try {
			return new URL(`./${cleanSub}`, window.location.href).href;
		} catch {
			return `./${cleanSub}`;
		}
	}
	return `./${cleanSub}`;
}
/**
* Shared PDF.js loading configuration with offline WASM (OpenJPEG JPXDecode, JBIG2, QCMS ICC)
* + CMap + Standard Font + ICC profile support so Nepali/Math scanned & CMYK PDFs render cleanly
* without black or blank pages.
*/
function getPdfJsDocumentParams(source) {
	const base = {
		cMapUrl: resolvePdfJsAssetBaseUrl("pdfjs/cmaps/"),
		cMapPacked: true,
		standardFontDataUrl: resolvePdfJsAssetBaseUrl("pdfjs/standard_fonts/"),
		wasmUrl: resolvePdfJsAssetBaseUrl("pdfjs/wasm/"),
		iccUrl: resolvePdfJsAssetBaseUrl("pdfjs/iccs/"),
		useSystemFonts: true,
		useWasm: true,
		useWorkerFetch: true,
		isEvalSupported: false
	};
	if (source instanceof Uint8Array) return {
		...base,
		data: source
	};
	return {
		...base,
		url: source.url,
		rangeChunkSize: source.rangeChunkSize ?? 1048576,
		disableAutoFetch: true,
		disableStream: false
	};
}
/**
* Maximum physical canvas pixel area (width * height) to prevent iOS Safari / mobile GPU
* canvas allocation failures that otherwise paint solid black or blank pages.
*/
var MAX_SAFE_CANVAS_PIXELS = 45e5;
/**
* Safely renders a PDF.js v6 page onto an HTMLCanvasElement with:
* - Dynamic DPR capped to device memory limits (crisp up to 2x, never black on iPhone/iPad)
* - Exact pdfjs-dist v6 `transform` + `background: '#ffffff'` parameters
* - Explicit white page pre-fill across the full physical pixel buffer
*/
function renderPdfPageToCanvas(params) {
	const { page, canvas, viewport, requestedDpr, setCssSize = true } = params;
	const cssWidth = Math.max(1, Math.floor(viewport.width));
	const cssHeight = Math.max(1, Math.floor(viewport.height));
	const rawDpr = typeof requestedDpr === "number" && requestedDpr > 0 ? requestedDpr : typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
	const baseArea = cssWidth * cssHeight;
	const maxDprForBudget = baseArea > 0 ? Math.sqrt(MAX_SAFE_CANVAS_PIXELS / baseArea) : 1;
	const effectiveDpr = Math.max(.75, Math.min(rawDpr, maxDprForBudget));
	const physicalWidth = Math.max(1, Math.floor(cssWidth * effectiveDpr));
	const physicalHeight = Math.max(1, Math.floor(cssHeight * effectiveDpr));
	canvas.width = physicalWidth;
	canvas.height = physicalHeight;
	if (setCssSize) {
		canvas.style.width = `${cssWidth}px`;
		canvas.style.height = `${cssHeight}px`;
	}
	const ctx = canvas.getContext("2d", { alpha: false });
	if (ctx) {
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(0, 0, physicalWidth, physicalHeight);
	}
	const transform = Math.abs(effectiveDpr - 1) > .001 ? [
		effectiveDpr,
		0,
		0,
		effectiveDpr,
		0,
		0
	] : void 0;
	return page.render({
		canvas,
		viewport,
		transform,
		background: "#ffffff",
		intent: "display"
	});
}
function validatePdfHeadAndTail(headBytes, tailBytes, sizeBytes, fileName, maxBytes) {
	if (sizeBytes < 64) return {
		valid: false,
		sizeBytes,
		error: `"${fileName}" is empty or too small to be a valid PDF file (फाइल खाली वा अधुरो छ)।`
	};
	if (sizeBytes > maxBytes) {
		const maxMb = Math.round(maxBytes / 1048576);
		return {
			valid: false,
			sizeBytes,
			error: `"${fileName}" exceeds the configured ${maxMb} MB PDF limit (PDF फाइल ${maxMb} MB भन्दा सानो हुनुपर्छ)।`
		};
	}
	let headStr = "";
	for (let i = 0; i < headBytes.byteLength; i++) headStr += String.fromCharCode(headBytes[i]);
	const headerMatch = headStr.match(/%PDF-(\d+\.\d+)/);
	if (!headerMatch) return {
		valid: false,
		sizeBytes,
		error: `"${fileName}" is not a valid PDF document (invalid %PDF- header / अमान्य PDF फाइल)।`
	};
	let tailStr = "";
	for (let i = 0; i < tailBytes.byteLength; i++) tailStr += String.fromCharCode(tailBytes[i]);
	const hasEof = tailStr.includes("%%EOF");
	const hasStartXref = tailStr.includes("startxref") || tailStr.includes("/Root") || headStr.includes("obj");
	if (!hasEof || !hasStartXref) return {
		valid: false,
		sizeBytes,
		error: `"${fileName}" appears to be corrupted or truncated (missing %%EOF / xref structure — फाइल बिग्रेको छ)।`
	};
	return {
		valid: true,
		sizeBytes,
		pdfVersion: headerMatch[1]
	};
}
/**
* Validates raw PDF bytes for magic header (%PDF-), file size bounds,
* and basic structural integrity (%%EOF / xref / obj markers) to detect corrupted PDFs safely.
*/
function validatePdfBytes(bytes, fileName = "document.pdf", maxBytes = MAX_PDF_BYTES) {
	const sizeBytes = bytes.byteLength;
	return validatePdfHeadAndTail(bytes.subarray(0, Math.min(1024, sizeBytes)), bytes.subarray(Math.max(0, sizeBytes - 4096), sizeBytes), sizeBytes, fileName, maxBytes);
}
/**
* Memory-safe File validation: inspects ONLY the first 1 KB and last 4 KB via File.slice()
* so 100-500 MB PDFs validate instantly without allocating full-file RAM buffers.
*/
async function validatePdfFile(file, maxBytesOverride) {
	if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return {
		valid: false,
		sizeBytes: file.size,
		error: `"${file.name}" is not a PDF file (.pdf required / कृपया PDF फाइल मात्र छान्नुहोस्)।`
	};
	const cfg = maxBytesOverride ? null : await getLocalPdfUploadConfig();
	const maxBytes = maxBytesOverride || cfg?.maxPdfBytes || 524288e3;
	if (file.size > maxBytes) {
		const maxMb = Math.round(maxBytes / 1048576);
		return {
			valid: false,
			sizeBytes: file.size,
			error: `"${file.name}" (${Math.round(file.size / 1048576)} MB) exceeds the configured ${maxMb} MB server limit.`
		};
	}
	const headBuf = await file.slice(0, Math.min(1024, file.size)).arrayBuffer();
	const tailBuf = await file.slice(Math.max(0, file.size - 4096), file.size).arrayBuffer();
	return validatePdfHeadAndTail(new Uint8Array(headBuf), new Uint8Array(tailBuf), file.size, file.name, maxBytes);
}
/**
* Full-document Unicode search (English and Nepali Devanagari) across extracted PDF pages.
*/
function searchPdfPages(pages, query) {
	const cleanQuery = query.trim().toLowerCase();
	if (!cleanQuery) return [];
	const matches = [];
	for (const page of pages) {
		const raw = page.text || "";
		const lower = raw.toLowerCase();
		let idx = lower.indexOf(cleanQuery);
		if (idx === -1) continue;
		let count = 0;
		const firstIdx = idx;
		while (idx !== -1) {
			count++;
			idx = lower.indexOf(cleanQuery, idx + cleanQuery.length);
		}
		const start = Math.max(0, firstIdx - 40);
		const end = Math.min(raw.length, firstIdx + cleanQuery.length + 70);
		const snippet = (start > 0 ? "..." : "") + raw.slice(start, end).replace(/\s+/g, " ").trim() + (end < raw.length ? "..." : "");
		matches.push({
			pageNumber: page.pageNumber,
			matchCount: count,
			snippet
		});
	}
	return matches;
}
var DEVANAGARI_DIGITS = {
	"०": "0",
	"१": "1",
	"२": "2",
	"३": "3",
	"४": "4",
	"५": "5",
	"६": "6",
	"७": "7",
	"८": "8",
	"९": "9"
};
function normalizeDigits(str) {
	return str.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] || d);
}
/**
* Automatically inspects top & bottom lines of a PDF page's text
* to detect if a printed page number is written on the page (e.g., "Page 2", "पेज 3", "- 4 -").
*/
function detectPrintedPageNumber(pageText) {
	const lines = pageText.split("\n").map((l) => l.trim()).filter(Boolean);
	if (lines.length === 0) return null;
	const edgeLines = [...lines.slice(0, 2), ...lines.slice(-2)];
	for (const rawLine of edgeLines) {
		const line = normalizeDigits(rawLine);
		const explicitMatch = line.match(/^(?:page|pg|p\.|पेज|पृष्ठ)\s*(?:no\.?|number|नंबर|संख्या)?\s*[:.\-#]?\s*(\d{1,4})(?:\s*(?:of|\/)\s*\d{1,4})?$/i);
		if (explicitMatch) {
			const n = Number(explicitMatch[1]);
			if (n >= 1 && n <= 3e3) return n;
		}
		const standaloneMatch = line.match(/^[\-–—|[\]()\s]*(\d{1,4})[\-–—|[\]()\s]*$/);
		if (standaloneMatch) {
			const n = Number(standaloneMatch[1]);
			if (n >= 1 && n <= 3e3) return n;
		}
	}
	return null;
}
function extractPageHeading(pageText, pageNumber) {
	const lines = pageText.split("\n").map((l) => l.trim()).filter((l) => l.length >= 3 && !/^(?:page|pg|p\.|पेज|पृष्ठ)?\s*[\-–—]?\s*\d{1,4}\s*[\-–—]?$/i.test(normalizeDigits(l)));
	if (lines.length === 0) return `Page ${pageNumber}`;
	return lines[0].slice(0, 90);
}
function countWords(text) {
	const trimmed = text.trim();
	if (!trimmed) return 0;
	return trimmed.split(/\s+/).filter(Boolean).length;
}
async function runOfflineTesseractOcr(canvas) {
	try {
		const { createWorker } = await __vitePreload(async () => {
			const { createWorker } = await import("./vendor-tesseract-nHtAdRQr.js").then((m) => /* @__PURE__ */ __toESM(m.default, 1));
			return { createWorker };
		}, __vite__mapDeps([0,1]), import.meta.url);
		const worker = await Promise.race([createWorker("eng"), new Promise((_, reject) => setTimeout(() => reject(/* @__PURE__ */ new Error("Offline OCR language data unavailable")), 8e3))]);
		try {
			return ((await worker.recognize(canvas)).data.text || "").trim();
		} finally {
			await worker.terminate();
		}
	} catch {
		return "";
	}
}
/**
* Multiply two 2D affine transform matrices [a, b, c, d, e, f] (same convention as PDF.js Util.transform).
*/
function multiplyAffine(m1, m2) {
	return [
		m1[0] * m2[0] + m1[2] * m2[1],
		m1[1] * m2[0] + m1[3] * m2[1],
		m1[0] * m2[2] + m1[2] * m2[3],
		m1[1] * m2[2] + m1[3] * m2[3],
		m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
		m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
	];
}
/**
* Extracts text from a PDF page in strict visual reading order (top-to-bottom, left-to-right),
* matching the actual printed page layout rather than the arbitrary internal PDF stream order.
* Fixes jumbled ("नीचे ऊपर") text in Math/Science/CDC textbooks with boxes, headers, and diagrams.
*/
async function extractOrderedTextFromPdfPage(page, rotation = 0) {
	const viewport = page.getViewport({
		scale: 1,
		rotation
	});
	const textContent = await page.getTextContent();
	const vpTransform = Array.isArray(viewport.transform) ? viewport.transform : [
		1,
		0,
		0,
		-1,
		0,
		viewport.height
	];
	const tokens = [];
	for (const rawItem of textContent.items) {
		if (!("str" in rawItem)) continue;
		const textStr = rawItem.str;
		if (!textStr || !textStr.trim()) continue;
		const itemTransform = Array.isArray(rawItem.transform) ? rawItem.transform : [
			12,
			0,
			0,
			12,
			0,
			0
		];
		const tx = multiplyAffine(vpTransform, itemTransform);
		const fontHeight = Math.max(6, Math.hypot(tx[2], tx[3]) || Math.hypot(itemTransform[0], itemTransform[1]) || 12);
		const width = typeof rawItem.width === "number" && rawItem.width > 0 ? rawItem.width : Math.max(4, textStr.length * fontHeight * .48);
		tokens.push({
			str: textStr,
			x: tx[4],
			y: tx[5],
			width,
			height: fontHeight
		});
	}
	if (tokens.length === 0) return "";
	tokens.sort((a, b) => {
		const dy = a.y - b.y;
		if (Math.abs(dy) > 2) return dy;
		return a.x - b.x;
	});
	const lines = [];
	for (const token of tokens) {
		let matchedLine = null;
		let bestDy = Number.POSITIVE_INFINITY;
		for (let i = lines.length - 1; i >= Math.max(0, lines.length - 12); i--) {
			const candidate = lines[i];
			const tolerance = Math.max(4.5, Math.min(candidate.height, token.height) * .55);
			const dy = Math.abs(token.y - candidate.y);
			if (dy <= tolerance && dy < bestDy) {
				bestDy = dy;
				matchedLine = candidate;
			}
		}
		if (matchedLine) {
			matchedLine.tokens.push(token);
			const n = matchedLine.tokens.length;
			matchedLine.y = (matchedLine.y * (n - 1) + token.y) / n;
			matchedLine.height = Math.max(matchedLine.height, token.height);
		} else lines.push({
			y: token.y,
			height: token.height,
			tokens: [token]
		});
	}
	lines.sort((a, b) => a.y - b.y);
	const outputLines = [];
	let prevLine = null;
	for (const line of lines) {
		line.tokens.sort((a, b) => a.x - b.x);
		let lineText = "";
		let prevToken = null;
		for (const tok of line.tokens) {
			const cleanTok = tok.str.replace(/\s+/g, " ");
			if (!cleanTok.trim()) continue;
			if (prevToken) {
				const prevRight = prevToken.x + prevToken.width;
				const gap = tok.x - prevRight;
				const avgCharW = Math.max(3.5, (prevToken.height + tok.height) * .24);
				if (gap > avgCharW * 4.5) lineText += "   ";
				else if (gap > avgCharW * .22 && !lineText.endsWith(" ") && !cleanTok.startsWith(" ")) lineText += " ";
			}
			lineText += cleanTok;
			prevToken = tok;
		}
		const trimmedLine = lineText.replace(/[ \t]{4,}/g, "   ").trim();
		if (!trimmedLine) continue;
		if (prevLine) {
			if (line.y - prevLine.y > Math.max(10, (prevLine.height + line.height) * .5) * 1.85) outputLines.push("");
		}
		outputLines.push(trimmedLine);
		prevLine = line;
	}
	return normalizeNepaliPdfText(outputLines.join("\n"));
}
async function extractTextFromPdfPage(page) {
	return extractOrderedTextFromPdfPage(page, 0);
}
/**
* Inspects any PDF file immediately and returns page-by-page detected text
* (Page 1, Page 2, Page 3...) without mutating the database yet.
*/
async function inspectPdfPagesOffline(params) {
	const { file, enableLocalOcr = false, onProgress } = params;
	onProgress?.({
		stage: "loading",
		message: "Validating & reading PDF file...",
		percent: 6
	});
	const rawBuffer = await file.arrayBuffer();
	const pdfBytes = new Uint8Array(rawBuffer);
	const validation = validatePdfBytes(pdfBytes, file.name);
	if (!validation.valid) throw new Error(validation.error || "Corrupted or invalid PDF file.");
	let pdfDoc;
	try {
		pdfDoc = await getDocument(getPdfJsDocumentParams(pdfBytes)).promise;
	} catch (err) {
		const detail = err instanceof Error ? err.message : "PDF parser error";
		throw new Error(`Unable to open "${file.name}". The PDF may be corrupted or password-protected (${detail}).`);
	}
	const totalPages = pdfDoc.numPages;
	const pages = [];
	let ocrCount = 0;
	for (let p = 1; p <= totalPages; p++) {
		const pct = 10 + Math.round(p / totalPages * 85);
		onProgress?.({
			stage: "extracting",
			message: `Detecting Page ${p} of ${totalPages}...`,
			percent: pct,
			currentPage: p,
			totalPages
		});
		const page = await pdfDoc.getPage(p);
		let text = await extractTextFromPdfPage(page);
		let sourceType = text.length > 0 ? "pdf_text" : "empty";
		if (text.length < 30 && enableLocalOcr && ocrCount < 15) {
			onProgress?.({
				stage: "ocr",
				message: `Running Offline OCR on Page ${p}...`,
				percent: pct,
				currentPage: p,
				totalPages
			});
			try {
				const viewport = page.getViewport({ scale: 1.5 });
				const canvas = document.createElement("canvas");
				await renderPdfPageToCanvas({
					page,
					canvas,
					viewport,
					requestedDpr: 1,
					setCssSize: false
				}).promise;
				const ocrText = await runOfflineTesseractOcr(canvas);
				if (ocrText.length > text.length) {
					text = ocrText;
					sourceType = "ocr_tesseract";
					ocrCount++;
				}
			} catch {}
		}
		pages.push({
			pageNumber: p,
			printedPageNumber: detectPrintedPageNumber(text),
			heading: extractPageHeading(text, p),
			text,
			wordCount: countWords(text),
			sourceType
		});
	}
	onProgress?.({
		stage: "done",
		message: `Detected all ${totalPages} pages successfully!`,
		percent: 100,
		currentPage: totalPages,
		totalPages
	});
	return {
		totalPages,
		pages
	};
}
async function processAndIndexBookOffline(params) {
	const { file, title, subjectId, subjectName, classLevel, academicYear, author, coverColor, ownerId, classroomId, enableLocalOcr = false, resumeUploadId, existingBookId, onUploadSession, onProgress } = params;
	onProgress?.({
		stage: "loading",
		message: "Validating PDF header & structure...",
		percent: 4
	});
	const validation = await validatePdfFile(file);
	if (!validation.valid) throw new Error(validation.error || "Corrupted or invalid PDF file.");
	const bookId = existingBookId || generateId("book");
	const now = Date.now();
	const isLargeFile = file.size >= LARGE_PDF_STREAM_THRESHOLD_BYTES;
	let pdfDoc;
	let storedViaChunkedStream = false;
	if (isLargeFile) {
		onProgress?.({
			stage: "saving",
			message: `Streaming large PDF (${Math.round(file.size / 1048576)} MB) in 4 MB chunks...`,
			percent: 6
		});
		const uploaded = await uploadPdfChunkedToLocalServer(bookId, file, {
			resumeUploadId,
			onUploadId: (uploadId) => onUploadSession?.({
				uploadId,
				bookId
			}),
			onProgress: (p) => {
				onProgress?.({
					stage: "saving",
					message: `Uploading chunk ${p.chunkIndex}/${p.totalChunks} (${p.percent}%) — safe to resume...`,
					percent: 6 + Math.round(p.percent * .24)
				});
			}
		});
		if (uploaded) {
			storedViaChunkedStream = true;
			onProgress?.({
				stage: "loading",
				message: "Opening streamed PDF via HTTP Range reader...",
				percent: 32
			});
			try {
				pdfDoc = await getDocument(getPdfJsDocumentParams({
					url: uploaded.streamUrl,
					rangeChunkSize: 1048576
				})).promise;
			} catch (err) {
				const detail = err instanceof Error ? err.message : "PDF parser error";
				throw new Error(`Failed to open streamed "${file.name}". The PDF may be corrupted or password-protected (${detail}).`);
			}
		} else {
			const rawBuffer = await file.arrayBuffer();
			const pdfBytes = new Uint8Array(rawBuffer);
			try {
				pdfDoc = await getDocument(getPdfJsDocumentParams(pdfBytes)).promise;
			} catch (err) {
				const detail = err instanceof Error ? err.message : "PDF parser error";
				throw new Error(`Failed to parse "${file.name}". The file may be corrupted or encrypted (${detail}).`);
			}
			onProgress?.({
				stage: "saving",
				message: "Saving PDF to browser storage...",
				percent: 18
			});
			await savePdfLocally(bookId, rawBuffer, {
				fileName: file.name,
				title
			});
		}
	} else {
		const rawBuffer = await file.arrayBuffer();
		const pdfCopyForStorage = rawBuffer.slice(0);
		const pdfBytes = new Uint8Array(rawBuffer);
		try {
			pdfDoc = await getDocument(getPdfJsDocumentParams(pdfBytes)).promise;
		} catch (err) {
			const detail = err instanceof Error ? err.message : "PDF parser error";
			throw new Error(`Failed to parse "${file.name}". The file may be corrupted or encrypted (${detail}).`);
		}
		onProgress?.({
			stage: "saving",
			message: "Saving PDF to local computer storage...",
			percent: 14
		});
		await savePdfLocally(bookId, pdfCopyForStorage, {
			fileName: file.name,
			title
		});
	}
	const totalPages = pdfDoc.numPages;
	let coverImageDataUrl;
	if (typeof document !== "undefined" && totalPages >= 1) try {
		const coverPage = await pdfDoc.getPage(1);
		const baseVp = coverPage.getViewport({ scale: 1 });
		const scale = Math.max(.4, Math.min(1.3, 420 / Math.max(1, baseVp.width)));
		const vp = coverPage.getViewport({ scale });
		const coverCanvas = document.createElement("canvas");
		await renderPdfPageToCanvas({
			page: coverPage,
			canvas: coverCanvas,
			viewport: vp,
			requestedDpr: 1,
			setCssSize: false
		}).promise;
		coverImageDataUrl = coverCanvas.toDataURL("image/jpeg", .86);
	} catch {}
	if (storedViaChunkedStream) onProgress?.({
		stage: "extracting",
		message: `PDF saved cleanly (${Math.round(file.size / 1048576)} MB). Indexing ${totalPages} pages...`,
		percent: 36,
		totalPages
	});
	const initialBook = {
		id: bookId,
		ownerId,
		classroomId,
		title: title.trim(),
		subjectId,
		subjectName,
		classLevel: classLevel.trim() || "कक्षा १",
		academicYear: academicYear.trim() || String((/* @__PURE__ */ new Date()).getFullYear()),
		author: author?.trim() || "",
		coverColor: coverColor || "blue",
		coverImageDataUrl,
		totalPages,
		fileSizeBytes: file.size,
		fileName: file.name,
		indexStatus: "extracting",
		indexedPages: 0,
		ocrPages: 0,
		chunkCount: 0,
		createdAt: now,
		updatedAt: now
	};
	await dbPut("books", initialBook);
	const pageRecords = [];
	let ocrPagesCount = 0;
	for (let p = 1; p <= totalPages; p++) {
		const pct = 18 + Math.round(p / totalPages * 52);
		onProgress?.({
			stage: "extracting",
			message: `Detecting & extracting Page ${p} of ${totalPages}...`,
			percent: pct,
			currentPage: p,
			totalPages
		});
		const page = await pdfDoc.getPage(p);
		let extractedText = await extractTextFromPdfPage(page);
		let sourceType = "pdf_text";
		if (extractedText.length < 30 && enableLocalOcr && ocrPagesCount < 15) {
			onProgress?.({
				stage: "ocr",
				message: `Running local OCR on scanned page ${p}...`,
				percent: pct,
				currentPage: p,
				totalPages
			});
			try {
				const viewport = page.getViewport({ scale: 1.5 });
				const canvas = document.createElement("canvas");
				await renderPdfPageToCanvas({
					page,
					canvas,
					viewport,
					requestedDpr: 1,
					setCssSize: false
				}).promise;
				const ocrText = await runOfflineTesseractOcr(canvas);
				if (ocrText.length > extractedText.length) {
					extractedText = ocrText;
					sourceType = "ocr_tesseract";
					ocrPagesCount++;
				}
			} catch {}
		}
		pageRecords.push({
			pageNumber: p,
			printedPageNumber: detectPrintedPageNumber(extractedText),
			heading: extractPageHeading(extractedText, p),
			text: extractedText,
			wordCount: countWords(extractedText),
			sourceType
		});
	}
	onProgress?.({
		stage: "chapters",
		message: "Detecting chapters and page sections offline...",
		percent: 76,
		totalPages
	});
	const chapters = detectChaptersOffline(pageRecords, totalPages, title.trim()).map((ch) => ({
		id: generateId("ch"),
		bookId,
		ownerId,
		title: ch.title,
		chapterNumber: ch.chapterNumber,
		startPage: ch.startPage,
		endPage: ch.endPage,
		summary: ch.summary,
		createdAt: now,
		updatedAt: now
	}));
	await dbPutMany("chapters", chapters);
	onProgress?.({
		stage: "indexing",
		message: "Indexing Page 1, 2, 3... text for instant Q&A...",
		percent: 88,
		totalPages
	});
	const chunks = [];
	for (const page of pageRecords) {
		if (!page.text || page.text.trim().length < 5) continue;
		const ch = findChapterForPage(page.pageNumber, chapters);
		splitPageIntoChunks(page.text, 850, 120).forEach((piece, idx) => {
			chunks.push({
				id: generateId("chk"),
				bookId,
				bookTitle: title.trim(),
				subjectId,
				chapterId: ch?.id,
				chapterTitle: ch?.title || `Page ${page.pageNumber}`,
				pageNumber: page.pageNumber,
				printedPageNumber: page.printedPageNumber,
				chunkIndex: idx,
				text: piece,
				sourceType: page.sourceType,
				keywords: extractKeywords(piece, 22),
				ownerId,
				createdAt: now
			});
		});
	}
	await dbPutMany("chunks", chunks);
	const finalBook = {
		...initialBook,
		indexStatus: "indexed",
		indexedPages: pageRecords.filter((p) => p.text.trim().length >= 5).length,
		ocrPages: ocrPagesCount,
		chunkCount: chunks.length,
		updatedAt: Date.now()
	};
	await dbPut("books", finalBook);
	onProgress?.({
		stage: "done",
		message: `Ready! ${totalPages} pages detected & ${chunks.length} passages indexed offline.`,
		percent: 100,
		currentPage: totalPages,
		totalPages
	});
	return {
		book: finalBook,
		chapters,
		chunks,
		pages: pageRecords.map((p) => ({
			pageNumber: p.pageNumber,
			printedPageNumber: p.printedPageNumber,
			heading: p.heading,
			text: p.text,
			wordCount: p.wordCount,
			sourceType: p.text.trim().length > 0 ? p.sourceType : "empty"
		}))
	};
}
/**
* Allows a parent or student to manually add/update text for any scanned page
* so offline Digital Teacher, Q&A, and Practice Exams can study that page even
* when a scanned PDF has no embedded text layer.
*/
async function saveManualPageTextOffline(params) {
	const { book, pageNumber, text, chapters, ownerId } = params;
	const existingChunks = await dbGetAll("chunks");
	const toDelete = existingChunks.filter((c) => c.bookId === book.id && c.pageNumber === pageNumber).map((c) => c.id);
	if (toDelete.length > 0) await dbDeleteMany("chunks", toDelete);
	const ch = findChapterForPage(pageNumber, chapters);
	const pieces = splitPageIntoChunks(text, 850, 120);
	const now = Date.now();
	const newChunks = pieces.map((piece, idx) => ({
		id: generateId("chk"),
		bookId: book.id,
		bookTitle: book.title,
		subjectId: book.subjectId,
		chapterId: ch?.id,
		chapterTitle: ch?.title || `Page ${pageNumber}`,
		pageNumber,
		chunkIndex: idx,
		text: piece,
		sourceType: "manual_text",
		keywords: extractKeywords(piece, 22),
		ownerId,
		createdAt: now
	}));
	await dbPutMany("chunks", newChunks);
	const remainingCount = existingChunks.filter((c) => c.bookId === book.id).length - toDelete.length + newChunks.length;
	await dbPut("books", {
		...book,
		chunkCount: remainingCount,
		indexedPages: Math.max(book.indexedPages || 0, pageNumber),
		indexStatus: "indexed",
		updatedAt: now
	});
	return newChunks;
}
// src/lib/smartBookEngine.ts
if (typeof window !== "undefined" && typeof pdf_worker_min_default === "string" && pdf_worker_min_default.length > 0) GlobalWorkerOptions.workerSrc = pdf_worker_min_default;
/**
* Clean Nepali Unicode (Devanagari) & English text normalization:
* - Unicode NFC composition so matras & conjunct letters (क्ष, त्र, ज्ञ, क्र, प्र) render cleanly
* - Removes invisible BOM / broken soft-hyphens while keeping paragraph structure intact
*/
function normalizeDevanagariText(raw) {
	if (!raw) return "";
	return normalizeNepaliPdfText(raw).normalize("NFC").replace(/\uFEFF|\u200B/g, "").replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/([क-ह])\s+([ािीुूृेैोौंँः्])/g, "$1$2").replace(/\s+([।,?!;:])/g, "$1").replace(/[ \t]{2,}/g, " ").trim();
}
async function computePdfDuplicateHash(buffer) {
	const bytes = new Uint8Array(buffer);
	if (typeof crypto !== "undefined" && crypto.subtle) try {
		const digest = await crypto.subtle.digest("SHA-256", bytes);
		return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
	} catch {}
	let h1 = 0x811c9dc5;
	let h2 = 0x9e3779b9;
	const step = Math.max(1, Math.floor(bytes.length / 4096));
	for (let i = 0; i < bytes.length; i += step) {
		h1 = Math.imul(h1 ^ bytes[i], 16777619) >>> 0;
		h2 = Math.imul(h2 ^ bytes[bytes.length - 1 - i], 0x85ebca77) >>> 0;
	}
	return `fp_${bytes.length.toString(16)}_${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}
function deduplicateChapters(chapters) {
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	for (const ch of chapters) {
		const key = `${ch.title.trim().toLowerCase()}::${ch.startPage}`;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push({
			...ch,
			chapterNumber: out.length + 1
		});
	}
	return out;
}
/**
* Client-side Canvas image enhancement (adaptive contrast + gentle sharpening)
* for faded or low-clarity scanned textbook illustrations.
*/
async function enhanceImageDataUrl(dataUrl) {
	if (typeof document === "undefined" || !dataUrl.startsWith("data:image/")) return dataUrl;
	if (dataUrl.startsWith("data:image/svg+xml")) return dataUrl;
	return new Promise((resolve) => {
		const img = new Image();
		img.onload = () => {
			try {
				const w = img.naturalWidth || img.width;
				const h = img.naturalHeight || img.height;
				const canvas = document.createElement("canvas");
				canvas.width = w;
				canvas.height = h;
				const ctx = canvas.getContext("2d");
				if (!ctx) {
					resolve(dataUrl);
					return;
				}
				ctx.drawImage(img, 0, 0, w, h);
				const imageData = ctx.getImageData(0, 0, w, h);
				const d = imageData.data;
				const contrast = 1.16;
				const intercept = -16.47999999999999;
				for (let i = 0; i < d.length; i += 4) {
					d[i] = Math.max(0, Math.min(255, d[i] * contrast + intercept));
					d[i + 1] = Math.max(0, Math.min(255, d[i + 1] * contrast + intercept));
					d[i + 2] = Math.max(0, Math.min(255, d[i + 2] * contrast + intercept));
				}
				ctx.putImageData(imageData, 0, 0);
				resolve(canvas.toDataURL("image/png"));
			} catch {
				resolve(dataUrl);
			}
		};
		img.onerror = () => resolve(dataUrl);
		img.src = dataUrl;
	});
}
async function runOnlineSmartOcr(params) {
	if (typeof navigator !== "undefined" && !navigator.onLine) return null;
	if (!params.parentAuthToken) return null;
	try {
		const imageBase64 = params.canvas.toDataURL("image/jpeg", .86);
		const langHint = params.language === "ne" ? "ne" : params.language === "en" ? "en" : "both";
		const res = await fetch("/api/smart-book/ocr-page", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${params.parentAuthToken}`
			},
			body: JSON.stringify({
				imageBase64,
				mimeType: "image/jpeg",
				language: langHint,
				pageNumber: params.pageNumber
			})
		});
		if (!res.ok) return null;
		const data = await res.json();
		return {
			readable: Boolean(data.readable && data.text?.trim()),
			text: normalizeDevanagariText(data.text || ""),
			heading: normalizeDevanagariText(data.heading || `Page ${params.pageNumber}`),
			printedPageNumber: data.printedPageNumber ?? null
		};
	} catch {
		return null;
	}
}
/**
* Full Smart PDF-to-Book Preview Pipeline:
* 1. Validates PDF structure & computes duplicate hash
* 2. Reads all pages, extracts text with Nepali Unicode normalization
* 3. Runs Scanned PDF OCR via Parent-authenticated Gemini OCR (or marks Pending Offline when offline)
* 4. Identifies original textbook illustrations/figures with exact page reference
* 5. Structures into Chapters & returns complete Preview for Parent Approval
*/
async function convertPdfToSmartBookPreview(params) {
	const { file, language = "bilingual", enableOnlineOcr = true, extractImages = true, parentAuthToken = null, maxOcrPages = 20, maxExtractedImages = 40, onProgress } = params;
	onProgress?.({
		stage: "loading",
		message: "PDF फाइल जाँच हुँदैछ (Validating PDF)...",
		percent: 5
	});
	const pdfBuffer = await file.arrayBuffer();
	const validation = validatePdfBytes(new Uint8Array(pdfBuffer), file.name);
	if (!validation.valid) throw new Error(validation.error || "अमान्य वा बिग्रेको PDF फाइल।");
	const duplicateHash = await computePdfDuplicateHash(pdfBuffer);
	const pdfDoc = await getDocument(getPdfJsDocumentParams(new Uint8Array(pdfBuffer.slice(0)))).promise;
	const totalPages = pdfDoc.numPages;
	const pages = [];
	const extractedAssets = [];
	let extractedTextPages = 0;
	let ocrPages = 0;
	let emptyPages = 0;
	let ocrAttempts = 0;
	let ocrPendingOffline = false;
	const isOnline = typeof navigator === "undefined" ? true : navigator.onLine;
	const now = Date.now();
	for (let p = 1; p <= totalPages; p++) {
		onProgress?.({
			stage: "extracting",
			message: `पृष्ठ ${p}/${totalPages} पढ्दैछ (Extracting text & figures)...`,
			percent: 10 + Math.round(p / Math.max(1, totalPages) * 68),
			currentPage: p,
			totalPages
		});
		const page = await pdfDoc.getPage(p);
		let cleanedText = normalizeDevanagariText(await extractOrderedTextFromPdfPage(page, 0));
		let sourceType = cleanedText.length > 0 ? "pdf_text" : "empty";
		let printedPageNumber = detectPrintedPageNumber(cleanedText);
		let heading = extractPageHeading(cleanedText, p);
		const words = cleanedText ? cleanedText.split(/\s+/).filter(Boolean).length : 0;
		let pageHasEmbeddedImage = p === 1;
		if (!pageHasEmbeddedImage && extractImages && extractedAssets.length < maxExtractedImages && typeof document !== "undefined") try {
			const opList = await page.getOperatorList();
			const OPS$1 = OPS;
			let drawingOps = 0;
			for (const fnId of opList.fnArray) {
				if (fnId === OPS$1.paintImageXObject || fnId === OPS$1.paintInlineImageXObject || fnId === OPS$1.paintImageMaskXObject || fnId === OPS$1.paintFormXObjectBegin) {
					pageHasEmbeddedImage = true;
					break;
				}
				if (fnId === OPS$1.fill || fnId === OPS$1.eoFill || fnId === OPS$1.stroke || fnId === OPS$1.fillStroke) {
					drawingOps++;
					if (drawingOps >= 18) {
						pageHasEmbeddedImage = true;
						break;
					}
				}
			}
		} catch {
			pageHasEmbeddedImage = false;
		}
		let renderedCanvas = null;
		const ensureRenderedCanvas = async (scale) => {
			if (renderedCanvas) return renderedCanvas;
			if (typeof document === "undefined") return null;
			const viewport = page.getViewport({ scale });
			const canvas = document.createElement("canvas");
			await renderPdfPageToCanvas({
				page,
				canvas,
				viewport,
				requestedDpr: 1,
				setCssSize: false
			}).promise;
			renderedCanvas = canvas;
			return canvas;
		};
		if (words < 10 && enableOnlineOcr && ocrAttempts < maxOcrPages) {
			if (!isOnline) ocrPendingOffline = true;
			else {
				ocrAttempts++;
				onProgress?.({
					stage: "ocr",
					message: `Scanned पृष्ठ ${p}/${totalPages} मा नेपाली/English OCR चल्दैछ...`,
					percent: 10 + Math.round(p / Math.max(1, totalPages) * 68),
					currentPage: p,
					totalPages
				});
				const canvas = await ensureRenderedCanvas(1.6);
				if (canvas) {
					const ocrRes = await runOnlineSmartOcr({
						canvas,
						pageNumber: p,
						language,
						parentAuthToken
					});
					if (ocrRes && ocrRes.readable && ocrRes.text.length > cleanedText.length) {
						cleanedText = ocrRes.text;
						heading = ocrRes.heading || extractPageHeading(cleanedText, p);
						printedPageNumber = ocrRes.printedPageNumber ?? detectPrintedPageNumber(cleanedText);
						sourceType = "ocr_tesseract";
						ocrPages++;
					}
				}
			}
		}
		if (sourceType === "pdf_text" && cleanedText.length >= 12) extractedTextPages++;
		else if (sourceType !== "ocr_tesseract") emptyPages++;
		if (pageHasEmbeddedImage && extractedAssets.length < maxExtractedImages) {
			const canvas = await ensureRenderedCanvas(1.25);
			if (canvas) {
				const dataUrl = canvas.toDataURL("image/jpeg", .85);
				extractedAssets.push({
					id: generateId("asset"),
					pageNumber: p,
					sourceType: "original_pdf_image",
					label: `Original Textbook Image · Page ${p}`,
					caption: heading && heading !== `Page ${p}` ? `${heading} (Page ${p})` : `Original PDF Figure from Page ${p}`,
					dataUrl,
					isEnhanced: false,
					approvedByParent: false,
					createdAt: now,
					updatedAt: now
				});
			}
		}
		pages.push({
			pageNumber: p,
			printedPageNumber,
			heading,
			text: cleanedText,
			wordCount: cleanedText ? cleanedText.split(/\s+/).filter(Boolean).length : 0,
			sourceType
		});
	}
	onProgress?.({
		stage: "chapters",
		message: "अध्याय र पाठ संरचना तयार हुँदैछ (Structuring Chapters)...",
		percent: 88
	});
	const chapterPreviews = deduplicateChapters(detectChaptersOffline(pages.map((pg) => ({
		pageNumber: pg.pageNumber,
		text: pg.text
	})), pages.length, file.name.replace(/\.pdf$/i, ""))).map((ch) => {
		const chPages = pages.filter((pg) => pg.pageNumber >= ch.startPage && pg.pageNumber <= ch.endPage);
		const digitalText = chPages.filter((pg) => pg.text.trim().length > 0).map((pg) => `--- पृष्ठ ${pg.pageNumber}${pg.printedPageNumber ? ` (किताब पृष्ठ ${pg.printedPageNumber})` : ""} ---\n${pg.text}`).join("\n\n");
		const wordCount = chPages.reduce((sum, pg) => sum + pg.wordCount, 0);
		return {
			id: generateId("ch"),
			chapterNumber: ch.chapterNumber,
			title: ch.title,
			startPage: ch.startPage,
			endPage: ch.endPage,
			summary: ch.summary || `Pages ${ch.startPage}-${ch.endPage}`,
			digitalText,
			wordCount
		};
	});
	const usableTextPages = extractedTextPages + ocrPages;
	let conversionStatus = "preview_pending";
	let warningMessage;
	if (usableTextPages === 0) {
		conversionStatus = "ocr_needed";
		warningMessage = ocrPendingOffline ? "यो Scanned PDF हो र अहिले इन्टरनेट बन्द छ। मूल PDF सुरक्षित रूपमा सेभ गर्न सकिन्छ र इन्टरनेट आएपछि OCR स्वतः सुरु हुनेछ।" : "यस PDF बाट सफा Digital Text निकाल्न सकिएन (Scanned वा सुरक्षित PDF)। गलत टेक्स्ट देखाउनुको सट्टा मूल PDF सुरक्षित राखिनेछ।";
	} else if (emptyPages > usableTextPages) warningMessage = `${usableTextPages}/${totalPages} पृष्ठबाट सफा टेक्स्ट निकालियो। बाँकी Scanned पृष्ठहरूका लागि मूल PDF पनि उपलब्ध रहनेछ।`;
	onProgress?.({
		stage: "done",
		message: "स्मार्ट बुक Preview तयार भयो!",
		percent: 100,
		currentPage: totalPages,
		totalPages
	});
	const coverAsset = extractedAssets.find((a) => a.pageNumber === 1);
	return {
		fileName: file.name,
		fileSizeBytes: file.size,
		duplicateHash,
		pdfBuffer,
		totalPages,
		coverImageDataUrl: coverAsset?.dataUrl,
		pages,
		chapters: chapterPreviews,
		extractedAssets,
		extractedTextPages,
		ocrPages,
		emptyPages,
		ocrPendingOffline,
		conversionStatus,
		warningMessage
	};
}
/**
* Saves a Parent-approved Smart Book (Original PDF + Structured Digital Chapters + TextChunks + Original/Generated Assets)
* into IndexedDB without overwriting any other books!
*/
async function saveApprovedSmartBookToLibrary(params) {
	const { preview } = params;
	const now = Date.now();
	const bookId = params.existingBookIdToReplace || generateId("book");
	if (params.existingBookIdToReplace) {
		const [oldChapters, oldChunks] = await Promise.all([dbGetAll("chapters"), dbGetAll("chunks")]);
		await dbDeleteMany("chapters", oldChapters.filter((c) => c.bookId === bookId).map((c) => c.id));
		await dbDeleteMany("chunks", oldChunks.filter((c) => c.bookId === bookId).map((c) => c.id));
	}
	await savePdfLocally(bookId, preview.pdfBuffer);
	const usableTextPages = preview.extractedTextPages + preview.ocrPages;
	const hasExtractedText = usableTextPages > 0;
	const chapters = (params.chaptersOverride?.length ? params.chaptersOverride : preview.chapters).map((ch, idx) => ({
		id: ch.id || generateId("ch"),
		bookId,
		classroomId: params.classroomId,
		ownerId: params.ownerId,
		title: ch.title.trim() || `Chapter ${idx + 1}`,
		chapterNumber: idx + 1,
		startPage: ch.startPage,
		endPage: ch.endPage,
		summary: ch.summary,
		digitalText: ch.digitalText,
		createdAt: now,
		updatedAt: now
	}));
	const chunks = [];
	for (const pg of preview.pages) {
		if (!pg.text.trim()) continue;
		const ch = findChapterForPage(pg.pageNumber, chapters);
		splitPageIntoChunks(pg.text, 1200).forEach((part, idx) => {
			chunks.push({
				id: generateId("chk"),
				bookId,
				bookTitle: params.title.trim(),
				subjectId: params.subjectId,
				chapterId: ch?.id,
				chapterTitle: ch?.title,
				pageNumber: pg.pageNumber,
				printedPageNumber: pg.printedPageNumber,
				chunkIndex: idx,
				text: part,
				sourceType: pg.sourceType === "ocr_tesseract" ? "ocr_tesseract" : "pdf_text",
				keywords: extractKeywords(part, 12),
				ownerId: params.ownerId,
				createdAt: now
			});
		});
	}
	const assets = preview.extractedAssets.map((asset) => {
		const ch = findChapterForPage(asset.pageNumber, chapters);
		return {
			...asset,
			bookId,
			classroomId: params.classroomId,
			chapterId: ch?.id,
			approvedByParent: true,
			ownerId: params.ownerId,
			updatedAt: now
		};
	});
	const book = {
		id: bookId,
		ownerId: params.ownerId,
		classroomId: params.classroomId,
		title: params.title.trim(),
		subjectId: params.subjectId,
		subjectName: params.subjectName,
		classLevel: params.classLevel,
		academicYear: params.academicYear,
		author: params.author?.trim() || void 0,
		publisher: params.publisher?.trim() || void 0,
		language: params.language || "bilingual",
		description: params.description?.trim() || void 0,
		version: params.version?.trim() || "1.0",
		coverColor: params.coverColor || "blue",
		coverImageDataUrl: preview.coverImageDataUrl,
		status: "active",
		conversionStatus: hasExtractedText ? "approved_smart_book" : "ocr_needed",
		approvedByParent: true,
		hasExtractedText,
		preferredReadingMode: "original_pdf",
		duplicateHash: preview.duplicateHash,
		totalPages: preview.totalPages,
		fileSizeBytes: preview.fileSizeBytes,
		fileName: preview.fileName,
		indexStatus: hasExtractedText ? "indexed" : "pending",
		indexedPages: usableTextPages,
		ocrPages: preview.ocrPages,
		chunkCount: chunks.length,
		createdAt: now,
		updatedAt: now
	};
	await dbPut("books", book);
	await dbPutMany("chapters", chapters);
	await dbPutMany("chunks", chunks);
	if (assets.length > 0) await dbPutMany("chapterAssets", assets);
	return {
		book,
		chapters,
		assetsCount: assets.length
	};
}
/**
* Deterministic Offline Textbook-Grounded Chapter Study Pack Generator.
* Strictly extracts questions, answers, fill-in-the-blanks, true/false & key words
* ONLY from the uploaded chapter's actual text (zero fabricated outside facts!).
* Always initializes with approvalStatus: 'pending_approval' so Parent must approve before Child sees it.
*/
function buildOfflineChapterStudyPack(params) {
	const now = Date.now();
	const clean = normalizeDevanagariText(params.chapterText || "").replace(/---[^\n]+---/g, "\n").trim();
	const rawSentences = clean.split(/(?<=[।.?!])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length >= 16 && s.length <= 280);
	const usableSentences = rawSentences.length > 0 ? rawSentences : clean.split(/\n+/).map((s) => s.trim()).filter((s) => s.length >= 8);
	const isNe = params.language === "ne";
	const grade = Math.max(1, Math.min(12, Math.round(params.gradeNumber || 1)));
	const maxItems = grade <= 1 ? 2 : grade <= 3 ? 3 : 4;
	const stopWords = /* @__PURE__ */ new Set([
		"the",
		"and",
		"for",
		"that",
		"this",
		"with",
		"from",
		"have",
		"were",
		"been",
		"into",
		"they",
		"छ",
		"छन्",
		"हो",
		"हुन्",
		"र",
		"मा",
		"को",
		"का",
		"की",
		"ले",
		"लाई",
		"बाट",
		"पनि",
		"यो",
		"त्यो"
	]);
	const tokens = clean.split(/[\s।,.;:?!()[\]"'—–\-/]+/).map((t) => t.trim()).filter((t) => t.length >= 3 && !stopWords.has(t.toLowerCase()) && !/^\d+$/.test(t));
	const freq = /* @__PURE__ */ new Map();
	for (const t of tokens) freq.set(t, (freq.get(t) || 0) + 1);
	const topWords = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([word]) => word);
	const importantWords = topWords.map((word) => {
		return {
			word,
			meaning: (usableSentences.find((s) => s.includes(word)) || (isNe ? "पाठको मुख्य शब्द।" : "Key term from this chapter.")).slice(0, 120),
			pageReference: params.startPage
		};
	});
	const revisionSummary = usableSentences.slice(0, 3).join(" ") || (isNe ? "यस अध्यायमा पर्याप्त डिजिटल टेक्स्ट उपलब्ध छैन। मूल PDF हेर्नुहोस्।" : "Not enough extracted text in this chapter for a summary. Refer to the original PDF.");
	const fillBlanks = [];
	const mcqs = [];
	const trueFalse = [];
	const shortQuestions = [];
	const longQuestions = [];
	const homeworkQuestions = [];
	for (let i = 0; i < Math.min(maxItems, usableSentences.length); i++) {
		const sentence = usableSentences[i];
		const sentenceWords = sentence.split(/[\s।,.;:?!()[\]"']+/).filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));
		const answerWord = sentenceWords[Math.min(1, sentenceWords.length - 1)] || topWords[i] || "";
		if (answerWord && sentence.includes(answerWord)) {
			const blanked = sentence.replace(answerWord, "_____");
			fillBlanks.push({
				id: generateId("fb"),
				question: blanked,
				answer: answerWord,
				explanation: sentence,
				pageReference: params.startPage,
				foundInTextbook: true
			});
			const distractors = topWords.filter((w) => w !== answerWord).slice(0, 3);
			while (distractors.length < 3) distractors.push(isNe ? `विकल्प ${distractors.length + 2}` : `Option ${distractors.length + 2}`);
			const options = [answerWord, ...distractors];
			mcqs.push({
				id: generateId("mcq"),
				question: isNe ? `खाली ठाउँमा सही शब्द छान्नुहोस्: ${blanked}` : `Choose the correct word from the chapter: ${blanked}`,
				options,
				correctOptionIndex: 0,
				answer: answerWord,
				explanation: sentence,
				pageReference: params.startPage,
				foundInTextbook: true
			});
		}
		trueFalse.push({
			id: generateId("tf"),
			question: sentence,
			answer: isNe ? "सही (True)" : "True",
			isTrue: true,
			explanation: isNe ? "यो वाक्य पाठमा सिधै उल्लेख छ।" : "Directly stated in the uploaded chapter.",
			pageReference: params.startPage,
			foundInTextbook: true
		});
		shortQuestions.push({
			id: generateId("sq"),
			question: isNe ? `"${params.chapterTitle}" पाठको मुख्य बुँदा ${i + 1} लेख्नुहोस्।` : `Write key fact #${i + 1} from "${params.chapterTitle}"${answerWord ? ` about "${answerWord}"` : ""}.`,
			answer: sentence,
			pageReference: params.startPage,
			foundInTextbook: true
		});
	}
	if (usableSentences.length >= 2) longQuestions.push({
		id: generateId("lq"),
		question: isNe ? `"${params.chapterTitle}" पाठको सारांश आफ्नै शब्दमा लेख्नुहोस्।` : `Summarize the main lessons taught in "${params.chapterTitle}" based on the textbook.`,
		answer: usableSentences.slice(0, Math.min(4, usableSentences.length)).join(" "),
		pageReference: params.startPage,
		foundInTextbook: true
	});
	homeworkQuestions.push({
		id: generateId("hw"),
		question: isNe ? `"${params.chapterTitle}" पाठका मुख्य शब्दहरू (${topWords.slice(0, 4).join(", ") || params.chapterTitle}) कपीमा सफा अक्षरमा लेखेर अभ्यास गर्नुहोस्।` : `Read "${params.chapterTitle}" carefully and write the key terms (${topWords.slice(0, 4).join(", ") || params.chapterTitle}) neatly in your notebook.`,
		answer: revisionSummary,
		pageReference: params.startPage,
		foundInTextbook: usableSentences.length > 0
	});
	return {
		id: generateId("pack"),
		bookId: params.bookId,
		bookTitle: params.bookTitle,
		classroomId: params.classroomId,
		subjectId: params.subjectId,
		chapterId: params.chapterId,
		chapterTitle: params.chapterTitle,
		gradeNumber: grade,
		language: params.language,
		approvalStatus: "pending_approval",
		importantWords,
		revisionSummary,
		mcqs,
		trueFalse,
		fillBlanks,
		shortQuestions,
		longQuestions,
		homeworkQuestions,
		practiceTestQuestions: [...mcqs, ...trueFalse],
		sourceEngine: "offline_extracted",
		ownerId: params.ownerId,
		createdAt: now,
		updatedAt: now
	};
}
/**
* Generates a Chapter Study Pack strictly grounded in the chapter's real extracted text.
* Uses official Gemini server route (with Parent Bearer Auth) when online,
* or falls back cleanly to offline textbook-grounded extraction.
* ALWAYS returns approvalStatus: 'pending_approval' until explicitly approved by Parent.
*/
async function generateChapterStudyPackHybrid(params) {
	const isOnline = typeof navigator === "undefined" ? true : navigator.onLine;
	if (isOnline && params.parentAuthToken && params.chapterText.trim().length >= 30) try {
		const res = await fetch("/api/smart-book/generate-chapter-pack", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${params.parentAuthToken}`
			},
			body: JSON.stringify({
				bookTitle: params.bookTitle,
				chapterTitle: params.chapterTitle,
				chapterText: params.chapterText,
				gradeNumber: params.gradeNumber,
				language: params.language,
				startPage: params.startPage
			})
		});
		if (res.ok) {
			const data = await res.json();
			const now = Date.now();
			const mapEntries = (arr, prefix) => (Array.isArray(arr) ? arr : []).filter((item) => Boolean(item.question && item.answer)).map((item) => ({
				id: generateId(prefix),
				question: String(item.question || "").trim(),
				answer: String(item.answer || "").trim(),
				options: Array.isArray(item.options) ? item.options.map(String) : void 0,
				correctOptionIndex: typeof item.correctOptionIndex === "number" ? item.correctOptionIndex : void 0,
				isTrue: typeof item.isTrue === "boolean" ? item.isTrue : void 0,
				explanation: item.explanation ? String(item.explanation) : void 0,
				pageReference: Math.max(1, Number(item.pageReference) || params.startPage),
				foundInTextbook: item.foundInTextbook !== false
			}));
			const mcqs = mapEntries(data.mcqs, "mcq");
			const trueFalse = mapEntries(data.trueFalse, "tf");
			const fillBlanks = mapEntries(data.fillBlanks, "fb");
			const shortQuestions = mapEntries(data.shortQuestions, "sq");
			const longQuestions = mapEntries(data.longQuestions, "lq");
			const homeworkQuestions = mapEntries(data.homeworkQuestions, "hw");
			return {
				pack: {
					id: generateId("pack"),
					bookId: params.bookId,
					bookTitle: params.bookTitle,
					classroomId: params.classroomId,
					subjectId: params.subjectId,
					chapterId: params.chapterId,
					chapterTitle: params.chapterTitle,
					gradeNumber: params.gradeNumber,
					language: params.language,
					approvalStatus: "pending_approval",
					importantWords: (data.importantWords || []).map((w) => ({
						word: String(w.word || "").trim(),
						meaning: String(w.meaning || "").trim(),
						pageReference: Math.max(1, Number(w.pageReference) || params.startPage)
					})),
					revisionSummary: String(data.revisionSummary || "").trim(),
					mcqs,
					trueFalse,
					fillBlanks,
					shortQuestions,
					longQuestions,
					homeworkQuestions,
					practiceTestQuestions: [...mcqs, ...trueFalse],
					sourceEngine: "gemini_grounded",
					ownerId: params.ownerId,
					createdAt: now,
					updatedAt: now
				},
				usedOnline: true
			};
		}
	} catch {}
	return {
		pack: buildOfflineChapterStudyPack(params),
		usedOnline: false,
		offlineNotice: isOnline ? "अफलाइन टेक्स्टमा आधारित ड्राफ्ट तयार गरिएको छ (Parent Approval आवश्यक)।" : "इन्टरनेट उपलब्ध छैन — अफलाइन टेक्स्टबाट ड्राफ्ट प्रश्नहरू तयार गरिएका छन्।"
	};
}
// src/lib/nepalDateUtils.ts
var NEPALI_DIGITS = [
	"०",
	"१",
	"२",
	"३",
	"४",
	"५",
	"६",
	"७",
	"८",
	"९"
];
var BS_MONTHS_NE = [
	"बैशाख",
	"जेठ",
	"असार",
	"साउन",
	"भदौ",
	"असोज",
	"कार्तिक",
	"मंसिर",
	"पुस",
	"माघ",
	"फागुन",
	"चैत"
];
var BS_MONTHS_EN = [
	"Baisakh",
	"Jestha",
	"Asar",
	"Shrawan",
	"Bhadra",
	"Ashwin",
	"Kartik",
	"Mangsir",
	"Poush",
	"Magh",
	"Falgun",
	"Chaitra"
];
var NEPALI_WEEKDAYS = [
	"आइतबार",
	"सोमबार",
	"मङ्गलबार",
	"बुधबार",
	"बिहीबार",
	"शुक्रबार",
	"शनिबार"
];
var BS_CALENDAR_MONTH_DAYS = {
	2078: [
		31,
		31,
		31,
		32,
		31,
		31,
		30,
		29,
		30,
		29,
		30,
		30
	],
	2079: [
		31,
		31,
		32,
		31,
		31,
		31,
		30,
		29,
		30,
		29,
		30,
		30
	],
	2080: [
		31,
		32,
		31,
		32,
		31,
		30,
		30,
		30,
		29,
		29,
		30,
		30
	],
	2081: [
		31,
		31,
		32,
		32,
		31,
		30,
		30,
		30,
		29,
		30,
		30,
		30
	],
	2082: [
		31,
		31,
		32,
		31,
		31,
		31,
		30,
		29,
		30,
		29,
		30,
		30
	],
	2083: [
		31,
		31,
		32,
		31,
		31,
		31,
		30,
		29,
		30,
		29,
		30,
		30
	],
	2084: [
		31,
		32,
		31,
		32,
		31,
		30,
		30,
		30,
		29,
		29,
		30,
		31
	],
	2085: [
		30,
		32,
		31,
		32,
		31,
		30,
		30,
		30,
		29,
		30,
		29,
		31
	],
	2086: [
		31,
		31,
		32,
		31,
		31,
		31,
		30,
		29,
		30,
		29,
		30,
		30
	],
	2087: [
		31,
		31,
		32,
		32,
		31,
		30,
		30,
		29,
		30,
		29,
		30,
		30
	],
	2088: [
		31,
		32,
		31,
		32,
		31,
		30,
		30,
		30,
		29,
		29,
		30,
		30
	]
};
var ANCHOR_AD_UTC = Date.UTC(2021, 3, 14);
function toNepaliDigits(value) {
	return String(value).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)] ?? d);
}
function formatNpr(amount, lang = "ne") {
	const rounded = Math.round(amount);
	if (lang === "ne") return `रू ${toNepaliDigits(rounded)}`;
	return `NPR ${rounded}`;
}
function getNepalDateSnapshot(now = /* @__PURE__ */ new Date()) {
	const nptMillis = now.getTime() + 207e5;
	const nptDate = new Date(nptMillis);
	const adYear = nptDate.getUTCFullYear();
	const adMonth = nptDate.getUTCMonth();
	const adDay = nptDate.getUTCDate();
	const weekday = nptDate.getUTCDay();
	const hh = nptDate.getUTCHours();
	const mm = String(nptDate.getUTCMinutes()).padStart(2, "0");
	const ampm = hh >= 12 ? "PM" : "AM";
	const h12 = hh % 12 || 12;
	let diffDays = Math.floor((Date.UTC(adYear, adMonth, adDay) - ANCHOR_AD_UTC) / 864e5);
	let bsYear = 2078;
	let bsMonthIndex = 0;
	let bsDay = 1;
	if (diffDays >= 0) outer: for (let y = 2078; y <= 2088; y++) {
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
	else {
		bsYear = adYear + 57;
		bsMonthIndex = (adMonth + 8) % 12;
		bsDay = Math.min(29, adDay);
	}
	const adMonthNames = [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec"
	];
	const bsMonthNe = BS_MONTHS_NE[bsMonthIndex] || "बैशाख";
	const bsMonthEn = BS_MONTHS_EN[bsMonthIndex] || "Baisakh";
	const weekdayNe = NEPALI_WEEKDAYS[weekday] || "आइतबार";
	return {
		bsYear,
		bsMonthIndex,
		bsDay,
		bsFormattedNe: `${toNepaliDigits(bsYear)} ${bsMonthNe} ${toNepaliDigits(bsDay)} (${weekdayNe})`,
		bsFormattedEn: `${bsDay} ${bsMonthEn} ${bsYear} BS`,
		adFormatted: `${adDay} ${adMonthNames[adMonth]} ${adYear} AD`,
		weekdayNe,
		nptTimeFormatted: `${h12}:${mm} ${ampm} NPT`
	};
}
// src/lib/pdfReportGenerator.ts
/**
* MY SMART SCHOOL — Student Study PDF Report Studio Generator
* Nepal CDC Grade 1 – Student Book & Study Edition
*
* Generates 10 dedicated Student Study Reports (NO School Management / Admin reports):
*  1. My Learning Progress (मेरो सिकाइ प्रगति)
*  2. Subject-wise Progress (विषयगत प्रगति)
*  3. Completed Lessons (पूरा भएका पाठहरू)
*  4. Study Notes (अध्ययन नोट र हाइलाइटहरू)
*  5. Quiz Results (क्विज तथा परीक्षण नतिजा)
*  6. Homework Practice Results (गृहकार्य अभ्यास नतिजा)
*  7. Reading Progress (पढाइ प्रगति)
*  8. Writing Practice Progress (लेखाइ अभ्यास प्रगति)
*  9. Weekly Study Report (साप्ताहिक अध्ययन प्रतिवेदन)
* 10. Monthly Study Report (मासिक अध्ययन प्रतिवेदन)
*
* Features:
* - MY SMART SCHOOL Crest Logo
* - Student Name, Class, Subject, Report Date, Nepali Date (BS) & English Date (AD)
* - Full Nepali Devanagari (अक्षर, मात्रा, संयुक्त अक्षर) & English Unicode support
* - Proper bordered tables, KPI summary cards, auto multi-page pagination, Page X of Y
* - Exact A4 Portrait & A4 Landscape layout matching Print Preview 1:1
*/
var STUDENT_REPORT_CATALOG = [
	{
		id: "my_progress",
		titleEn: "My Learning Progress",
		titleNe: "मेरो सिकाइ प्रगति",
		description: "Complete Grade 1 study overview: completed lessons, stars, reading, writing & quiz average."
	},
	{
		id: "subject_progress",
		titleEn: "Subject-wise Progress",
		titleNe: "विषयगत प्रगति",
		description: "Detailed comparison across नेपाली, English, गणित (Math), and हाम्रो सेरोफेरो."
	},
	{
		id: "completed_lessons",
		titleEn: "Completed Lessons",
		titleNe: "पूरा भएका पाठहरू",
		description: "Chapter-by-chapter completion checklist for all official Nepal CDC Grade 1 books."
	},
	{
		id: "study_notes",
		titleEn: "Study Notes",
		titleNe: "अध्ययन नोट र हाइलाइटहरू",
		description: "Saved textbook highlights, page bookmarks, personal study notes, and Q&A summaries."
	},
	{
		id: "quiz_results",
		titleEn: "Quiz Results",
		titleNe: "क्विज तथा परीक्षण नतिजा",
		description: "All chapter quiz scores, practice exam percentages, stars earned, and revision tips."
	},
	{
		id: "homework_results",
		titleEn: "Homework Practice Results",
		titleNe: "गृहकार्य अभ्यास नतिजा",
		description: "Assigned, submitted, and reviewed homework practice tasks with grades and feedback."
	},
	{
		id: "reading_progress",
		titleEn: "Reading Progress",
		titleNe: "पढाइ प्रगति",
		description: "PDF textbook pages read, last page reached, bookmarks, and total reading minutes."
	},
	{
		id: "writing_progress",
		titleEn: "Writing Practice Progress",
		titleNe: "लेखाइ अभ्यास प्रगति",
		description: "Nepali वर्णमाला and English A–Z tracing studio practice log and completion summary."
	},
	{
		id: "weekly",
		titleEn: "Weekly Study Report",
		titleNe: "साप्ताहिक अध्ययन प्रतिवेदन",
		description: "Last 7 days study time, daily 60-minute plan alignment, and session consistency."
	},
	{
		id: "monthly",
		titleEn: "Monthly Study Report",
		titleNe: "मासिक अध्ययन प्रतिवेदन",
		description: "30-day learning milestone overview across all four Nepal CDC Grade 1 subjects."
	}
];
function formatDateKey(ts) {
	const d = new Date(ts);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function buildOfficialReportModel(input) {
	const { reportType, orientation = "portrait", subjectFilter = "all", cdcState, activeStudent, books, studySessions, examAttempts, assignments, readingProgress, customQa = [] } = input;
	const meta = STUDENT_REPORT_CATALOG.find((c) => c.id === reportType) || STUDENT_REPORT_CATALOG[0];
	const dateSnap = getNepalDateSnapshot();
	const settings = cdcState.nepalSettings;
	const schoolName = settings.schoolName || "MY SMART SCHOOL — Nepal";
	const district = settings.district || "Kathmandu, Nepal";
	const studentName = activeStudent?.name || "कक्षा १ विद्यार्थी (Student)";
	const classLevel = activeStudent?.classLevel || `कक्षा ${toNepaliDigits(settings.gradeLevel)} (Grade ${settings.gradeLevel})`;
	const academicYear = `वि.सं. ${settings.academicYearBs} (${settings.academicYearAd})`;
	const selectedSubjects = subjectFilter === "all" ? NEPAL_CDC_SUBJECTS : NEPAL_CDC_SUBJECTS.filter((s) => s.id === subjectFilter);
	const subjectLabel = subjectFilter === "all" ? "सबै विषय (नेपाली, English, गणित, हाम्रो सेरोफेरो)" : `${selectedSubjects[0]?.nameNe || subjectFilter} (${selectedSubjects[0]?.nameEn || ""})`;
	const totalStudyMinutes = studySessions.reduce((s, item) => s + (item.durationMinutes || 0), 0);
	const totalCdcChapters = selectedSubjects.reduce((sum, s) => sum + getCdcChaptersForSubject(s.id).length, 0);
	const completedCount = selectedSubjects.reduce((sum, s) => {
		return sum + getCdcChaptersForSubject(s.id).filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
	}, 0);
	const overallCompletionPct = totalCdcChapters > 0 ? Math.round(completedCount / totalCdcChapters * 100) : 0;
	const filteredAssessments = subjectFilter === "all" ? cdcState.assessments : cdcState.assessments.filter((a) => a.subjectId === subjectFilter);
	const avgAssessmentPct = filteredAssessments.length > 0 ? Math.round(filteredAssessments.reduce((sum, a) => sum + (a.total > 0 ? a.score / a.total * 100 : 0), 0) / filteredAssessments.length) : 0;
	const metrics = [];
	const sections = [];
	const remarks = [];
	if (reportType === "my_progress") {
		metrics.push({
			label: "समग्र प्रगति (Progress)",
			value: `${overallCompletionPct}%`,
			sublabel: `${completedCount}/${totalCdcChapters} पाठ पूरा`
		}, {
			label: "मेरो तारा (My Stars)",
			value: `${toNepaliDigits(cdcState.stars)} ★`,
			sublabel: `${cdcState.stars} Stars`
		}, {
			label: "अक्षर लेखाइ (Writing)",
			value: `${cdcState.writingRecords.length}`,
			sublabel: "लेखाइ अभ्यास"
		}, {
			label: "कुल अध्ययन समय",
			value: `${totalStudyMinutes} मि.`,
			sublabel: `${studySessions.length} अध्ययन सत्र`
		});
		sections.push({
			title: "नेपाल CDC कक्षा १ विषयगत सारांश (Subject Summary)",
			headers: [
				"विषय (Subject)",
				"पाठ्यपुस्तक",
				"पूरा पाठ",
				"प्रगति %",
				"क्विज औसत"
			],
			rows: selectedSubjects.map((sub) => {
				const chs = getCdcChaptersForSubject(sub.id);
				const done = chs.filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
				const pct = chs.length > 0 ? Math.round(done / chs.length * 100) : 0;
				const subAssess = cdcState.assessments.filter((a) => a.subjectId === sub.id);
				const avg = subAssess.length > 0 ? `${Math.round(subAssess.reduce((s, a) => s + (a.total ? a.score / a.total * 100 : 0), 0) / subAssess.length)}%` : "—";
				return [
					sub.nameNe,
					sub.officialTextbook,
					`${done} / ${chs.length}`,
					`${pct}%`,
					avg
				];
			})
		});
		remarks.push(`नेपाल सरकार, पाठ्यक्रम विकास केन्द्र (CDC) कक्षा ${toNepaliDigits(settings.gradeLevel)} अनुसार विद्यार्थीको सिकाइ प्रगति राम्रो छ।`, `दैनिक ६० मिनेटको सन्तुलित अध्ययन योजना (पढाइ, लेखाइ, अभ्यास र पुनरावलोकन) निरन्तरता दिन सुझाव दिइन्छ।`);
	} else if (reportType === "subject_progress") {
		const plan = cdcState.dailyPlan;
		const totalGoal = plan.nepaliMinutes + plan.englishMinutes + plan.mathMinutes + plan.seroferoMinutes + plan.revisionMinutes;
		metrics.push({
			label: "विषय संख्या",
			value: String(selectedSubjects.length),
			sublabel: "Nepal CDC Grade 1"
		}, {
			label: "पूरा भएका पाठ",
			value: `${completedCount}/${totalCdcChapters}`,
			sublabel: `${overallCompletionPct}% पूरा`
		}, {
			label: "औसत क्विज अङ्क",
			value: `${avgAssessmentPct}%`,
			sublabel: `${filteredAssessments.length} क्विज`
		}, {
			label: "दैनिक लक्ष्य",
			value: `${totalGoal} मि.`,
			sublabel: "प्रति दिन"
		});
		sections.push({
			title: "चार मुख्य विषयहरूको विस्तृत तुलना (Detailed Subject-wise Progress)",
			headers: [
				"विषय (Subject)",
				"पूरा पाठ",
				"अक्षर लेखाइ",
				"दैनिक लक्ष्य",
				"क्विज औसत",
				"अवस्था"
			],
			rows: selectedSubjects.map((sub) => {
				const chs = getCdcChaptersForSubject(sub.id);
				const done = chs.filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
				const writingCnt = cdcState.writingRecords.filter((w) => w.subjectId === sub.id).length;
				const goalMin = sub.id === "nepali" ? plan.nepaliMinutes : sub.id === "english" ? plan.englishMinutes : sub.id === "math" ? plan.mathMinutes : plan.seroferoMinutes;
				const subAssess = cdcState.assessments.filter((a) => a.subjectId === sub.id);
				const avgNum = subAssess.length > 0 ? Math.round(subAssess.reduce((s, a) => s + (a.total ? a.score / a.total * 100 : 0), 0) / subAssess.length) : null;
				const status = done === chs.length && chs.length > 0 ? "उत्कृष्ट (Complete)" : avgNum !== null && avgNum < 65 ? "पुनरावलोकन आवश्यक" : done > 0 ? "निरन्तर प्रगतिमा" : "सुरु गर्न बाँकी";
				return [
					sub.nameNe,
					`${done}/${chs.length}`,
					`${writingCnt}`,
					`${goalMin} मि.`,
					avgNum !== null ? `${avgNum}%` : "—",
					status
				];
			})
		});
		remarks.push("कमजोर वा बाँकी रहेका विषयमा दैनिक ५–१० मिनेट अतिरिक्त पुनरावलोकन गर्नुहोस्।");
	} else if (reportType === "completed_lessons") {
		metrics.push({
			label: "पूरा भएका पाठ",
			value: String(completedCount),
			sublabel: "Completed Lessons"
		}, {
			label: "बाँकी पाठहरू",
			value: String(Math.max(0, totalCdcChapters - completedCount)),
			sublabel: "Remaining"
		}, {
			label: "समग्र प्रतिशत",
			value: `${overallCompletionPct}%`,
			sublabel: `कुल ${totalCdcChapters} पाठ`
		}, {
			label: "तारा पुरस्कार",
			value: `${cdcState.stars} ★`,
			sublabel: "My Stars"
		});
		const chapterRows = [];
		for (const sub of selectedSubjects) for (const ch of getCdcChaptersForSubject(sub.id)) {
			const isDone = cdcState.completedChapterIds.includes(ch.id);
			chapterRows.push([
				sub.nameNe,
				`पाठ ${ch.chapterNumber}`,
				ch.titleNe,
				ch.pageRange,
				isDone ? "पूरा भयो (Completed)" : "बाँकी (In Progress)"
			]);
		}
		sections.push({
			title: "पाठगत सिकाइ विवरण (Chapter-by-Chapter Completion Checklist)",
			headers: [
				"विषय (Subject)",
				"पाठ नं.",
				"पाठ शीर्षक (Lesson Title)",
				"पृष्ठ",
				"अवस्था (Status)"
			],
			rows: chapterRows
		});
		remarks.push("हरेक पाठ पूरा गरेपछि सानो क्विज र लेखाइ अभ्यास गर्दा सिकाइ दीर्घकालीन हुन्छ।");
	} else if (reportType === "study_notes") {
		const allHighlights = readingProgress.flatMap((rp) => (rp.highlights || []).map((hl) => ({
			bookTitle: rp.bookTitle,
			page: hl.page,
			text: hl.text,
			note: hl.note || "—",
			date: hl.createdAt ? hl.createdAt.slice(0, 10) : formatDateKey(Date.now())
		})));
		const allBookmarks = readingProgress.flatMap((rp) => (rp.bookmarks || []).map((bm) => ({
			bookTitle: rp.bookTitle,
			page: bm.page,
			label: bm.label,
			date: bm.createdAt ? bm.createdAt.slice(0, 10) : formatDateKey(Date.now())
		})));
		metrics.push({
			label: "हाइलाइट र नोटहरू",
			value: String(allHighlights.length),
			sublabel: "Study Notes"
		}, {
			label: "बुकमार्क पृष्ठ",
			value: String(allBookmarks.length),
			sublabel: "Bookmarked Pages"
		}, {
			label: "सुरक्षित प्रश्नोत्तर",
			value: String(customQa.length),
			sublabel: "Saved Q&A"
		}, {
			label: "किताब संख्या",
			value: String(books.length),
			sublabel: "Digital Books"
		});
		sections.push({
			title: "पाठ्यपुस्तक हाइलाइट तथा अध्ययन नोटहरू (Textbook Highlights & Study Notes)",
			headers: [
				"किताब (Book)",
				"पृष्ठ",
				"हाइलाइट पाठ (Highlighted Text)",
				"मेरो नोट (Note)"
			],
			rows: allHighlights.length > 0 ? allHighlights.slice(0, 25).map((h) => [
				h.bookTitle,
				`P.${h.page}`,
				h.text.slice(0, 65),
				h.note.slice(0, 50)
			]) : [[
				"PDF Reader बाट नोट थप्नुहोस्",
				"—",
				"अहिलेसम्म हाइलाइट वा नोट सुरक्षित छैन",
				"पढ्दा महत्त्वपूर्ण वाक्य हाइलाइट गर्नुहोस्"
			]]
		});
		if (allBookmarks.length > 0) sections.push({
			title: "पृष्ठ बुकमार्क सूची (Saved Page Bookmarks)",
			headers: [
				"किताब (Book)",
				"पृष्ठ नं.",
				"शीर्षक (Label)",
				"मिति"
			],
			rows: allBookmarks.slice(0, 15).map((b) => [
				b.bookTitle,
				`Page ${b.page}`,
				b.label,
				b.date
			])
		});
		if (customQa.length > 0) sections.push({
			title: "मेरो महत्त्वपूर्ण प्रश्नोत्तर नोटहरू (Saved Q&A Notes)",
			headers: [
				"किताब",
				"पृष्ठ",
				"प्रश्न (Question)",
				"उत्तर (Answer)"
			],
			rows: customQa.slice(0, 15).map((qa) => [
				qa.bookTitle,
				`P.${qa.pageNumber}`,
				qa.question.slice(0, 55),
				qa.answer.slice(0, 65)
			])
		});
		remarks.push("PDF किताब पढ्दा बनाएका सबै हाइलाइट, बुकमार्क र नोटहरू अफलाइन सुरक्षित रहन्छन्।");
	} else if (reportType === "quiz_results") {
		const submitted = examAttempts.filter((e) => e.status === "submitted");
		const allPct = [...filteredAssessments.map((a) => a.total > 0 ? Math.round(a.score / a.total * 100) : 0), ...submitted.map((e) => e.percentage)];
		const avg = allPct.length > 0 ? Math.round(allPct.reduce((s, p) => s + p, 0) / allPct.length) : 0;
		const highest = allPct.length > 0 ? Math.max(...allPct) : 0;
		metrics.push({
			label: "कुल क्विज संख्या",
			value: String(allPct.length),
			sublabel: "Quizzes & Tests"
		}, {
			label: "औसत अङ्क (Avg)",
			value: `${avg}%`,
			sublabel: "Average Score"
		}, {
			label: "उच्चतम अङ्क (Best)",
			value: `${highest}%`,
			sublabel: "Highest Score"
		}, {
			label: "तारा आर्जन",
			value: `${cdcState.stars} ★`,
			sublabel: "Reward Stars"
		});
		const rows = [...filteredAssessments.map((a) => {
			const pct = a.total > 0 ? Math.round(a.score / a.total * 100) : 0;
			const remark = pct >= 85 ? "उत्कृष्ट (Excellent)" : pct >= 65 ? "राम्रो (Good)" : "अभ्यास आवश्यक";
			return [
				a.dateKey,
				a.chapterTitle,
				`${a.score} / ${a.total}`,
				`${pct}%`,
				remark
			];
		}), ...submitted.map((e) => {
			const remark = e.percentage >= 85 ? "उत्कृष्ट (Excellent)" : e.percentage >= 65 ? "राम्रो (Good)" : "अभ्यास आवश्यक";
			return [
				formatDateKey(e.createdAt),
				`${e.subjectName} — ${e.bookTitle || "Practice Quiz"}`,
				`${e.correctCount} / ${e.questionCount}`,
				`${e.percentage}%`,
				remark
			];
		})];
		sections.push({
			title: "क्विज तथा अभ्यास परीक्षण नतिजा तालिका (Quiz & Practice Results)",
			headers: [
				"मिति (Date)",
				"पाठ / विषय",
				"प्राप्ताङ्क",
				"प्रतिशत",
				"कैफियत (Remark)"
			],
			rows: rows.length > 0 ? rows.slice(0, 30) : [[
				"—",
				"अहिलेसम्म क्विज पूरा भएको छैन",
				"0 / 0",
				"0%",
				"Practice & Quiz बाट सुरु गर्नुहोस्"
			]]
		});
		remarks.push(avg >= 75 ? "धेरै राम्रो नतिजा! कठिन पाठहरूको नियमित पुनरावलोकन जारी राख्नुहोस्।" : "कम अङ्क आएका पाठहरू डिजिटल शिक्षकसँग सरल नेपालीमा फेरि अभ्यास गर्नुहोस्।");
	} else if (reportType === "homework_results") {
		const done = assignments.filter((a) => a.status !== "assigned").length;
		const pending = assignments.length - done;
		const rate = assignments.length > 0 ? Math.round(done / assignments.length * 100) : 100;
		metrics.push({
			label: "कुल गृहकार्य",
			value: String(assignments.length),
			sublabel: "Total Tasks"
		}, {
			label: "पूरा भएको",
			value: String(done),
			sublabel: "Completed"
		}, {
			label: "बाँकी गृहकार्य",
			value: String(pending),
			sublabel: "Pending"
		}, {
			label: "पूर्णता दर",
			value: `${rate}%`,
			sublabel: "Completion Rate"
		});
		sections.push({
			title: "गृहकार्य अभ्यास विवरण (Homework Practice Register)",
			headers: [
				"शीर्षक (Title)",
				"विषय",
				"म्याद (Due)",
				"अवस्था (Status)",
				"ग्रेड / टिप्पणी"
			],
			rows: assignments.length > 0 ? assignments.map((a) => [
				a.title,
				a.subjectName,
				a.dueDate || "—",
				a.status === "reviewed" ? "जाँच पूरा (Reviewed)" : a.status === "submitted" ? "बुझाइएको (Submitted)" : "बाँकी (Assigned)",
				a.grade || a.parentFeedback || "—"
			]) : [[
				"अहिलेसम्म गृहकार्य थपिएको छैन",
				"—",
				"—",
				"—",
				"Homework खण्डबाट थप्नुहोस्"
			]]
		});
		remarks.push(pending === 0 ? "स्याबास! सबै गृहकार्य अभ्यास समयमै पूरा भएका छन्।" : `अहिले ${toNepaliDigits(pending)} वटा गृहकार्य बाँकी छन्—दैनिक समय निकालेर पूरा गर्नुहोस्।`);
	} else if (reportType === "reading_progress") {
		const totalReadingMins = readingProgress.reduce((s, r) => s + (r.totalReadingMinutes || 0), 0);
		const totalBookmarks = readingProgress.reduce((s, r) => s + (r.bookmarks?.length || 0), 0);
		const totalHighlights = readingProgress.reduce((s, r) => s + (r.highlights?.length || 0), 0);
		metrics.push({
			label: "डिजिटल किताबहरू",
			value: String(books.length),
			sublabel: "Uploaded PDFs"
		}, {
			label: "पढाइ गणना (CDC)",
			value: String(cdcState.readingCount),
			sublabel: "Lessons Read"
		}, {
			label: "कुल पढाइ समय",
			value: `${totalReadingMins} मि.`,
			sublabel: "PDF Reading Time"
		}, {
			label: "बुकमार्क / नोट",
			value: `${totalBookmarks} / ${totalHighlights}`,
			sublabel: "Saved"
		});
		sections.push({
			title: "PDF पाठ्यपुस्तक पढाइ प्रगति (PDF Textbook Reading Progress)",
			headers: [
				"किताबको नाम (Textbook)",
				"विषय",
				"अन्तिम पृष्ठ",
				"प्रगति %",
				"पढाइ समय",
				"बुकमार्क"
			],
			rows: readingProgress.length > 0 ? readingProgress.map((rp) => {
				const pct = rp.totalPages > 0 ? Math.min(100, Math.round(rp.lastPage / rp.totalPages * 100)) : 0;
				const matchedBook = books.find((b) => b.id === rp.bookId);
				return [
					rp.bookTitle,
					matchedBook?.subjectName || "Textbook",
					`${rp.lastPage} / ${rp.totalPages}`,
					`${pct}%`,
					`${rp.totalReadingMinutes} मि.`,
					String(rp.bookmarks?.length || 0)
				];
			}) : books.length > 0 ? books.map((b) => [
				b.title,
				b.subjectName,
				`1 / ${b.totalPages}`,
				"0%",
				"0 मि.",
				"0"
			]) : [[
				"PDF पाठ्यपुस्तक अपलोड गर्नुहोस्",
				"कक्षा १",
				"—",
				"0%",
				"0 मि.",
				"0"
			]]
		});
		remarks.push("हरेक दिन कम्तीमा १५ मिनेट ठूलो स्वरमा पाठ पढ्ने अभ्यासले उच्चारण र बुझाइ बलियो बनाउँछ।");
	} else if (reportType === "writing_progress") {
		const filteredWriting = subjectFilter === "all" ? cdcState.writingRecords : cdcState.writingRecords.filter((w) => w.subjectId === subjectFilter);
		const nepaliWriting = cdcState.writingRecords.filter((w) => w.subjectId === "nepali").length;
		const englishWriting = cdcState.writingRecords.filter((w) => w.subjectId === "english").length;
		const mathWriting = cdcState.writingRecords.filter((w) => w.subjectId === "math").length;
		metrics.push({
			label: "जम्मा लेखाइ अभ्यास",
			value: String(filteredWriting.length),
			sublabel: "Letters / Numbers"
		}, {
			label: "नेपाली वर्णमाला",
			value: String(nepaliWriting),
			sublabel: "अ–ज्ञ अभ्यास"
		}, {
			label: "English A–Z",
			value: String(englishWriting),
			sublabel: "Alphabet Tracing"
		}, {
			label: "गणित अङ्क लेखाइ",
			value: String(mathWriting),
			sublabel: "Number Writing"
		});
		sections.push({
			title: "लेखाइ अभ्यास अभिलेख (Writing Canvas Practice Log)",
			headers: [
				"अक्षर / अङ्क",
				"विवरण (Label)",
				"विषय (Subject)",
				"अभ्यास मिति"
			],
			rows: filteredWriting.length > 0 ? filteredWriting.slice(0, 30).map((w) => [
				w.character,
				w.label,
				w.subjectId === "nepali" ? "नेपाली" : w.subjectId === "english" ? "English" : w.subjectId === "math" ? "गणित" : "हाम्रो सेरोफेरो",
				formatDateKey(w.completedAt)
			]) : [[
				"अ / A / १",
				"अहिलेसम्म लेखाइ अभ्यास रेकर्ड छैन",
				"Writing Canvas",
				"आजबाट सुरु गर्नुहोस्"
			]]
		});
		remarks.push("Writing Canvas मा नेपाली वर्णमाला र English A–Z थोप्लामा औँला वा माउसले दैनिक ५ मिनेट कोर्ने अभ्यास गर्नुहोस्।");
	} else if (reportType === "weekly") {
		const dayRows = [];
		let weeklyMinutes = 0;
		let activeDays = 0;
		for (let i = 6; i >= 0; i--) {
			const dt = /* @__PURE__ */ new Date(Date.now() - i * 864e5);
			const key = formatDateKey(dt.getTime());
			const daySessions = studySessions.filter((s) => s.dateKey === key);
			const mins = daySessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
			weeklyMinutes += mins;
			if (mins > 0) activeDays++;
			dayRows.push([
				key,
				dt.toLocaleDateString("en-US", { weekday: "long" }),
				String(daySessions.length),
				`${mins} मिनेट`,
				mins >= 30 ? "उत्कृष्ट" : mins > 0 ? "राम्रो" : "अध्ययन बाँकी"
			]);
		}
		metrics.push({
			label: "साप्ताहिक समय",
			value: `${weeklyMinutes} मि.`,
			sublabel: "Last 7 Days"
		}, {
			label: "सक्रिय दिन",
			value: `${activeDays} / 7`,
			sublabel: "Study Days"
		}, {
			label: "दैनिक औसत",
			value: `${Math.round(weeklyMinutes / 7)} मि.`,
			sublabel: "Daily Avg"
		}, {
			label: "तारा पुरस्कार",
			value: `${cdcState.stars} ★`,
			sublabel: "My Stars"
		});
		sections.push({
			title: "पछिल्लो ७ दिनको दैनिक अध्ययन विवरण (Last 7 Days Study Log)",
			headers: [
				"मिति (Date)",
				"बार (Day)",
				"अध्ययन सत्र",
				"कुल समय",
				"अवस्था"
			],
			rows: dayRows
		});
		remarks.push(activeDays >= 5 ? "धेरै राम्रो नियमितता! यो हप्ता अध्ययन समयतालिका उत्कृष्ट रह्यो।" : "हरेक दिन कम्तीमा ३०–६० मिनेट नियमित अध्ययन गर्ने बानी बसाल्न प्रोत्साहन गर्नुहोस्।");
	} else if (reportType === "monthly") {
		const weekRows = [];
		let monthTotal = 0;
		for (let w = 3; w >= 0; w--) {
			const endMs = Date.now() - w * 7 * 864e5;
			const startKey = formatDateKey(endMs - 5184e5);
			const endKey = formatDateKey(endMs);
			const sessions = studySessions.filter((s) => s.dateKey >= startKey && s.dateKey <= endKey);
			const mins = sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
			monthTotal += mins;
			weekRows.push([
				`हप्ता ${toNepaliDigits(4 - w)}`,
				`${startKey} — ${endKey}`,
				String(sessions.length),
				`${mins} मिनेट`
			]);
		}
		metrics.push({
			label: "३० दिनको कुल समय",
			value: `${monthTotal} मि.`,
			sublabel: "Monthly Study"
		}, {
			label: "पूरा पाठ (CDC)",
			value: `${completedCount}/${totalCdcChapters}`,
			sublabel: `${overallCompletionPct}%`
		}, {
			label: "क्विज औसत",
			value: `${avgAssessmentPct}%`,
			sublabel: `${filteredAssessments.length} क्विज`
		}, {
			label: "अक्षर लेखाइ",
			value: String(cdcState.writingRecords.length),
			sublabel: "Writing Canvas"
		});
		sections.push({
			title: "मासिक साप्ताहिक अध्ययन सारांश (4-Week Monthly Breakdown)",
			headers: [
				"अवधि (Week)",
				"मिति दायरा (Date Range)",
				"अध्ययन सत्र",
				"कुल समय"
			],
			rows: weekRows
		});
		sections.push({
			title: "विषयगत मासिक उपलब्धि (Monthly Subject Milestones)",
			headers: [
				"विषय (Subject)",
				"पूरा पाठ",
				"लेखाइ अभ्यास",
				"प्रगति %"
			],
			rows: selectedSubjects.map((sub) => {
				const chs = getCdcChaptersForSubject(sub.id);
				const done = chs.filter((c) => cdcState.completedChapterIds.includes(c.id)).length;
				const pct = chs.length > 0 ? Math.round(done / chs.length * 100) : 0;
				const wCnt = cdcState.writingRecords.filter((w) => w.subjectId === sub.id).length;
				return [
					sub.nameNe,
					`${done}/${chs.length}`,
					String(wCnt),
					`${pct}%`
				];
			})
		});
		remarks.push(`मासिक अध्ययन प्रतिवेदन (${academicYear}) — विद्यार्थीको निरन्तर सिकाइको लागि शुभकामना।`);
	}
	return {
		reportType,
		reportTitleEn: meta.titleEn,
		reportTitleNe: meta.titleNe,
		schoolName,
		district,
		studentName,
		classLevel,
		subjectLabel,
		academicYear,
		nepaliDateBs: dateSnap.bsFormattedNe,
		englishDateAd: dateSnap.adFormatted,
		orientation,
		metrics,
		sections,
		remarks
	};
}
function dataUrlToUint8Array(dataUrl) {
	const base64 = dataUrl.split(",")[1] || "";
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}
function wrapCanvasText(ctx, text, maxWidth) {
	const words = text.split(/\s+/).filter(Boolean);
	if (words.length === 0) return [""];
	const lines = [];
	let line = "";
	for (const w of words) {
		const test = line ? `${line} ${w}` : w;
		if (ctx.measureText(test).width <= maxWidth) line = test;
		else {
			if (line) lines.push(line);
			line = w;
		}
	}
	if (line) lines.push(line);
	return lines;
}
/**
* Draws the MY SMART SCHOOL crest logo onto the A4 canvas header.
*/
function drawSchoolLogoOnCanvas(ctx, x, y, size) {
	ctx.save();
	const r = size * .22;
	ctx.fillStyle = "#1d4ed8";
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.lineTo(x + size - r, y);
	ctx.quadraticCurveTo(x + size, y, x + size, y + r);
	ctx.lineTo(x + size, y + size - r);
	ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
	ctx.lineTo(x + r, y + size);
	ctx.quadraticCurveTo(x, y + size, x, y + size - r);
	ctx.lineTo(x, y + r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = "#ffffff";
	const cx = x + size / 2;
	const cy = y + size * .44;
	ctx.beginPath();
	ctx.moveTo(cx, cy - size * .2);
	ctx.lineTo(cx + size * .3, cy - size * .04);
	ctx.lineTo(cx, cy + size * .12);
	ctx.lineTo(cx - size * .3, cy - size * .04);
	ctx.closePath();
	ctx.fill();
	ctx.fillStyle = "#fde047";
	ctx.fillRect(cx - size * .18, cy + size * .14, size * .36, size * .09);
	ctx.fillStyle = "#ffffff";
	ctx.fillRect(cx - size * .22, cy + size * .28, size * .44, size * .06);
	ctx.restore();
}
/**
* Renders ReportDocumentModel onto high-DPI A4 Canvas page(s) so Nepali Devanagari,
* matras, conjuncts, tables, and logo render cleanly without glyph corruption,
* then packs every page into a valid A4 PDF 1.4 binary.
*/
async function renderReportToPdfBuffer(model) {
	if (typeof document === "undefined") {
		const pages = model.sections.map((sec) => {
			const tableText = [
				sec.headers.join(" | "),
				"-".repeat(60),
				...sec.rows.map((r) => r.join(" | "))
			].join("\n");
			return {
				header: `MY SMART SCHOOL | ${model.nepaliDateBs} (${model.englishDateAd})`,
				heading: `${model.reportTitleEn} - ${sec.title}`,
				body: `Student: ${model.studentName}\nClass: ${model.classLevel}\nSubject: ${model.subjectLabel}\nAcademic Year: ${model.academicYear}\n\n${tableText}\n\n${model.remarks.join("\n")}`
			};
		});
		return buildOfflinePdfBuffer({
			bookTitle: `${model.reportTitleEn} (${model.reportTitleNe})`,
			subjectName: model.subjectLabel,
			classLevel: model.classLevel,
			orientation: model.orientation,
			pages: pages.length > 0 ? pages : [{
				header: `MY SMART SCHOOL | ${model.englishDateAd}`,
				heading: model.reportTitleEn,
				body: `Student: ${model.studentName}\nClass: ${model.classLevel}\nSubject: ${model.subjectLabel}`
			}]
		});
	}
	if (typeof document.fonts?.ready !== "undefined") try {
		await document.fonts.ready;
	} catch {}
	const isLandscape = model.orientation === "landscape";
	const W = isLandscape ? 1684 : 1190;
	const H = isLandscape ? 1190 : 1684;
	const M = 68;
	const CONTENT_W = W - 136;
	const FOOTER_Y = H - 64;
	const FONT_FAMILY = "'Noto Sans Devanagari', 'Plus Jakarta Sans', 'Segoe UI', sans-serif";
	const canvases = [];
	const createNewPageCanvas = (pageIndex) => {
		const canvas = document.createElement("canvas");
		canvas.width = W;
		canvas.height = H;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("Canvas 2D context unavailable.");
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(0, 0, W, H);
		ctx.strokeStyle = "#cbd5e1";
		ctx.lineWidth = 2;
		ctx.strokeRect(52, 52, CONTENT_W + 32, H - 104);
		ctx.fillStyle = "#eff6ff";
		ctx.fillRect(M, M, CONTENT_W, 114);
		ctx.fillStyle = "#1d4ed8";
		ctx.fillRect(M, 182, CONTENT_W, 4);
		drawSchoolLogoOnCanvas(ctx, 86, 85, 80);
		ctx.fillStyle = "#1e3a8a";
		ctx.font = `700 28px ${FONT_FAMILY}`;
		ctx.fillText("MY SMART SCHOOL", 184, 114);
		ctx.fillStyle = "#334155";
		ctx.font = `600 17px ${FONT_FAMILY}`;
		ctx.fillText(`Nepal CDC Student Study Report · ${model.district}`, 184, 142);
		ctx.fillStyle = "#1d4ed8";
		ctx.font = `700 18px ${FONT_FAMILY}`;
		ctx.fillText(`${model.reportTitleNe} (${model.reportTitleEn})`, 184, 170);
		ctx.textAlign = "right";
		ctx.fillStyle = "#0f172a";
		ctx.font = `700 16px ${FONT_FAMILY}`;
		ctx.fillText(`नेपाली मिति: ${model.nepaliDateBs}`, M + CONTENT_W - 18, 112);
		ctx.fillStyle = "#475569";
		ctx.font = `500 15px ${FONT_FAMILY}`;
		ctx.fillText(`English Date: ${model.englishDateAd}`, M + CONTENT_W - 18, 138);
		ctx.fillText(`शैक्षिक वर्ष: ${model.academicYear}`, M + CONTENT_W - 18, 164);
		ctx.textAlign = "left";
		let y = 210;
		if (pageIndex === 0) {
			ctx.fillStyle = "#f8fafc";
			ctx.strokeStyle = "#e2e8f0";
			ctx.lineWidth = 1.5;
			ctx.fillRect(M, y, CONTENT_W, 74);
			ctx.strokeRect(M, y, CONTENT_W, 74);
			ctx.fillStyle = "#0f172a";
			ctx.font = `700 17px ${FONT_FAMILY}`;
			ctx.fillText(`विद्यार्थी (Student): ${model.studentName}`, 86, y + 30);
			ctx.textAlign = "right";
			ctx.fillStyle = "#1d4ed8";
			ctx.font = `700 17px ${FONT_FAMILY}`;
			ctx.fillText(`कक्षा (Class): ${model.classLevel}`, M + CONTENT_W - 18, y + 30);
			ctx.textAlign = "left";
			ctx.fillStyle = "#475569";
			ctx.font = `600 15px ${FONT_FAMILY}`;
			ctx.fillText(`विषय (Subject): ${model.subjectLabel}`, 86, y + 58, CONTENT_W - 36);
			y += 92;
			if (model.metrics.length > 0) {
				const gap = 16;
				const cardW = (CONTENT_W - gap * (model.metrics.length - 1)) / model.metrics.length;
				model.metrics.forEach((m, idx) => {
					const cx = M + idx * (cardW + gap);
					ctx.fillStyle = "#ffffff";
					ctx.strokeStyle = "#bfdbfe";
					ctx.lineWidth = 1.5;
					ctx.fillRect(cx, y, cardW, 88);
					ctx.strokeRect(cx, y, cardW, 88);
					ctx.fillStyle = "#475569";
					ctx.font = `600 14px ${FONT_FAMILY}`;
					ctx.fillText(m.label.slice(0, 26), cx + 14, y + 26, cardW - 24);
					ctx.fillStyle = "#1e3a8a";
					ctx.font = `700 26px ${FONT_FAMILY}`;
					ctx.fillText(m.value, cx + 14, y + 58, cardW - 24);
					if (m.sublabel) {
						ctx.fillStyle = "#64748b";
						ctx.font = `500 13px ${FONT_FAMILY}`;
						ctx.fillText(m.sublabel, cx + 14, y + 78, cardW - 24);
					}
				});
				y += 110;
			}
		}
		canvases.push(canvas);
		return {
			canvas,
			ctx,
			startY: y
		};
	};
	let current = createNewPageCanvas(0);
	let y = current.startY;
	const ensureSpace = (needed) => {
		if (y + needed > FOOTER_Y - 24) {
			current = createNewPageCanvas(canvases.length);
			y = current.startY;
		}
	};
	for (const section of model.sections) {
		ensureSpace(110);
		current.ctx.fillStyle = "#0f172a";
		current.ctx.font = `700 19px ${FONT_FAMILY}`;
		current.ctx.fillText(section.title, M, y + 22);
		y += 36;
		const colW = CONTENT_W / Math.max(1, section.headers.length);
		const headerH = 42;
		const drawTableHeader = () => {
			current.ctx.fillStyle = "#1e40af";
			current.ctx.fillRect(M, y, CONTENT_W, headerH);
			current.ctx.fillStyle = "#ffffff";
			current.ctx.font = `700 15px ${FONT_FAMILY}`;
			section.headers.forEach((hdr, ci) => {
				current.ctx.fillText(hdr, M + ci * colW + 10, y + 27, colW - 18);
			});
			y += headerH;
		};
		drawTableHeader();
		section.rows.forEach((row, rIdx) => {
			const rowH = 38;
			if (y + rowH > FOOTER_Y - 24) {
				current = createNewPageCanvas(canvases.length);
				y = current.startY;
				drawTableHeader();
			}
			current.ctx.fillStyle = rIdx % 2 === 0 ? "#ffffff" : "#f8fafc";
			current.ctx.fillRect(M, y, CONTENT_W, rowH);
			current.ctx.strokeStyle = "#e2e8f0";
			current.ctx.lineWidth = 1;
			current.ctx.strokeRect(M, y, CONTENT_W, rowH);
			current.ctx.fillStyle = "#1e293b";
			current.ctx.font = `500 14.5px ${FONT_FAMILY}`;
			row.forEach((cell, ci) => {
				if (ci > 0) {
					current.ctx.beginPath();
					current.ctx.moveTo(M + ci * colW, y);
					current.ctx.lineTo(M + ci * colW, y + rowH);
					current.ctx.stroke();
				}
				current.ctx.fillText(String(cell || ""), M + ci * colW + 10, y + 25, colW - 18);
			});
			y += rowH;
		});
		y += 28;
	}
	if (model.remarks.length > 0) {
		ensureSpace(150);
		current.ctx.fillStyle = "#f0fdf4";
		current.ctx.strokeStyle = "#bbf7d0";
		current.ctx.lineWidth = 1.5;
		const boxH = 44 + model.remarks.length * 28;
		current.ctx.fillRect(M, y, CONTENT_W, boxH);
		current.ctx.strokeRect(M, y, CONTENT_W, boxH);
		current.ctx.fillStyle = "#166534";
		current.ctx.font = `700 16px ${FONT_FAMILY}`;
		current.ctx.fillText("अध्ययन सुझाव र टिप्पणी (Study Guidance & Remarks):", 84, y + 28);
		current.ctx.fillStyle = "#1e293b";
		current.ctx.font = `500 15px ${FONT_FAMILY}`;
		let ry = y + 54;
		for (const rem of model.remarks) {
			const wrapped = wrapCanvasText(current.ctx, `• ${rem}`, CONTENT_W - 32);
			for (const line of wrapped.slice(0, 2)) {
				current.ctx.fillText(line, 84, ry);
				ry += 24;
			}
		}
		y += boxH + 40;
	}
	ensureSpace(70);
	const sigY = Math.min(FOOTER_Y - 36, Math.max(y + 20, FOOTER_Y - 80));
	current.ctx.strokeStyle = "#64748b";
	current.ctx.lineWidth = 1.2;
	const sigW = 240;
	[128, M + CONTENT_W - sigW - 60].forEach((sx, idx) => {
		current.ctx.beginPath();
		current.ctx.moveTo(sx, sigY);
		current.ctx.lineTo(sx + sigW, sigY);
		current.ctx.stroke();
		current.ctx.fillStyle = "#475569";
		current.ctx.font = `600 14px ${FONT_FAMILY}`;
		const label = idx === 0 ? "विद्यार्थी (Student)" : "अभिभावक (Parent)";
		current.ctx.textAlign = "center";
		current.ctx.fillText(label, sx + sigW / 2, sigY + 22);
		current.ctx.textAlign = "left";
	});
	const totalPages = canvases.length;
	canvases.forEach((canvas, idx) => {
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		ctx.strokeStyle = "#cbd5e1";
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(M, FOOTER_Y - 12);
		ctx.lineTo(M + CONTENT_W, FOOTER_Y - 12);
		ctx.stroke();
		ctx.fillStyle = "#64748b";
		ctx.font = `600 14px ${FONT_FAMILY}`;
		ctx.fillText("MY SMART SCHOOL · Nepal CDC Student Study Report", M, FOOTER_Y + 10);
		ctx.textAlign = "right";
		ctx.fillStyle = "#1e3a8a";
		ctx.font = `700 14px ${FONT_FAMILY}`;
		ctx.fillText(`Page ${idx + 1} of ${totalPages} (पृष्ठ ${toNepaliDigits(idx + 1)} / ${toNepaliDigits(totalPages)})`, M + CONTENT_W, FOOTER_Y + 10);
		ctx.textAlign = "left";
	});
	const imagePages = canvases.map((canvas) => ({
		jpegBytes: dataUrlToUint8Array(canvas.toDataURL("image/jpeg", .94)),
		widthPx: canvas.width,
		heightPx: canvas.height,
		orientation: model.orientation
	}));
	return buildImagePagesPdfBuffer({
		title: `${model.reportTitleEn} - ${model.studentName}`,
		author: "MY SMART SCHOOL",
		subject: `${model.reportTitleNe} (${model.academicYear})`,
		pages: imagePages
	});
}
async function downloadOfficialReportPdf(model) {
	const buf = await renderReportToPdfBuffer(model);
	const blob = new Blob([buf], { type: "application/pdf" });
	const url = URL.createObjectURL(blob);
	const safeSlug = `${model.reportType}_${model.studentName}`.replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 60);
	const a = document.createElement("a");
	a.href = url;
	a.download = `MY_SMART_SCHOOL_${safeSlug}_${model.orientation}.pdf`;
	document.body.appendChild(a);
	a.click();
	a.remove();
	window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export { generateOfflineExam as A, saveManualPageTextOffline as C, answerOfflineQuestion as D, normalizeNepaliPdfText as E, lookupWordOffline as M, buildPageWiseQaFromChunks as O, renderPdfPageToCanvas as S, validatePdfFile as T, extractOrderedTextFromPdfPage as _, BS_MONTHS_NE as a, inspectPdfPagesOffline as b, getNepalDateSnapshot as c, enhanceImageDataUrl as d, generateChapterStudyPackHybrid as f, detectPrintedPageNumber as g, MAX_PDF_BYTES as h, BS_MONTHS_EN as i, generateOfflineQuestions as j, evaluateOfflineWrittenAnswer as k, toNepaliDigits as l, LARGE_PDF_STREAM_THRESHOLD_BYTES as m, buildOfficialReportModel as n, NEPALI_WEEKDAYS as o, saveApprovedSmartBookToLibrary as p, downloadOfficialReportPdf as r, formatNpr as s, STUDENT_REPORT_CATALOG as t, convertPdfToSmartBookPreview as u, extractPageHeading as v, searchPdfPages as w, processAndIndexBookOffline as x, getPdfJsDocumentParams as y };
