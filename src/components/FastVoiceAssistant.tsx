import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Home,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  COMMAND_REPLY_TEXT,
  dispatchVoiceAction,
  getAssistantSpeechState,
  getVoiceCapabilities,
  matchVoiceCommand,
  pauseAssistantSpeech,
  repeatLastAssistantSpeech,
  resumeAssistantSpeech,
  speakAssistantFast,
  startFastListening,
  stopAssistantSpeech,
  stopFastListening,
  subscribeAssistantSpeechState,
  type AssistantLang,
  type AssistantSpeechState,
  type DetectedLang,
  type FastListenSession,
  type MatchedVoiceCommand,
  type VoiceCapabilities,
  type VoiceCommandId,
} from '../lib/voiceAssistantEngine';

interface FastVoiceAssistantProps {
  uiLanguage: 'ne' | 'en' | 'ur';
  onNavigateCommand: (command: VoiceCommandId, lang: DetectedLang) => string | void;
  onAskQuestion: (question: string, lang: DetectedLang) => void;
}

const LANG_OPTIONS: Array<{ id: AssistantLang; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'ne', label: 'नेपाली' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'en', label: 'English' },
];

const QUICK_COMMANDS: Array<{
  id: VoiceCommandId;
  labels: Record<DetectedLang, string>;
}> = [
  { id: 'open_home', labels: { ne: 'गृहपृष्ठ', hi: 'होम', en: 'Home' } },
  { id: 'open_math', labels: { ne: 'गणित', hi: 'गणित', en: 'Math' } },
  { id: 'open_nepali', labels: { ne: 'नेपाली', hi: 'नेपाली', en: 'Nepali' } },
  { id: 'open_english', labels: { ne: 'अङ्ग्रेजी', hi: 'अंग्रेजी', en: 'English' } },
  { id: 'open_surroundings', labels: { ne: 'सेरोफेरो', hi: 'परिवेश', en: 'Surroundings' } },
  { id: 'start_learning', labels: { ne: 'पढाइ सुरु', hi: 'पढ़ाई शुरू', en: 'Start Learning' } },
  { id: 'open_practice', labels: { ne: 'अभ्यास', hi: 'अभ्यास', en: 'Practice' } },
  { id: 'read_lesson', labels: { ne: 'पाठ पढ', hi: 'पाठ पढ़ो', en: 'Read Lesson' } },
  { id: 'prev_question', labels: { ne: 'अघिल्लो', hi: 'पिछला', en: 'Previous' } },
  { id: 'next_question', labels: { ne: 'अर्को', hi: 'अगला', en: 'Next' } },
  { id: 'check_answer', labels: { ne: 'उत्तर जाँच', hi: 'उत्तर जांचो', en: 'Check Answer' } },
  { id: 'open_parent', labels: { ne: 'अभिभावक', hi: 'अभिभावक', en: 'Parent' } },
];

function getUiFallbackLang(uiLanguage: 'ne' | 'en' | 'ur'): DetectedLang {
  return uiLanguage === 'en' ? 'en' : 'ne';
}

function getEffectiveUiLang(selected: AssistantLang, uiLanguage: 'ne' | 'en' | 'ur'): DetectedLang {
  if (selected === 'auto') return getUiFallbackLang(uiLanguage);
  return selected;
}

export const FastVoiceAssistant: React.FC<FastVoiceAssistantProps> = ({
  uiLanguage,
  onNavigateCommand,
  onAskQuestion,
}) => {
  const [open, setOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState<AssistantLang>('auto');
  const [listening, setListening] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [speechState, setSpeechState] = useState<AssistantSpeechState>(() =>
    getAssistantSpeechState()
  );
  const [capabilities, setCapabilities] = useState<VoiceCapabilities>(() => getVoiceCapabilities());

  const sessionRef = useRef<FastListenSession | null>(null);
  const uiFallback = getUiFallbackLang(uiLanguage);
  const displayLang = getEffectiveUiLang(selectedLang, uiLanguage);

  useEffect(() => {
    const unsub = subscribeAssistantSpeechState(setSpeechState);
    const refreshCaps = () => setCapabilities(getVoiceCapabilities());
    refreshCaps();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshCaps);
    }
    return () => {
      unsub();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshCaps);
      }
      sessionRef.current?.abort();
      stopFastListening();
    };
  }, []);

  const executeMatchedCommand = (match: MatchedVoiceCommand) => {
    const { command, detectedLang, rawText } = match;
    setErrorMessage(null);

    if (command === 'stop_reading') {
      stopAssistantSpeech();
      setStatusMessage(COMMAND_REPLY_TEXT.stop_reading[detectedLang]);
      return;
    }

    if (command === 'repeat') {
      const ok = repeatLastAssistantSpeech();
      setStatusMessage(
        ok
          ? COMMAND_REPLY_TEXT.repeat[detectedLang]
          : detectedLang === 'hi'
            ? 'दोहराने के लिए अभी कोई पाठ नहीं है।'
            : detectedLang === 'en'
              ? 'Nothing to repeat yet.'
              : 'फेरि सुनाउन अहिले कुनै पाठ छैन।'
      );
      return;
    }

    // Active-view contextual commands go through the fast local event bus first
    if (
      command === 'next_question' ||
      command === 'prev_question' ||
      command === 'check_answer' ||
      command === 'read_lesson'
    ) {
      const handled = dispatchVoiceAction(command, detectedLang, rawText);
      if (handled) {
        const msg = COMMAND_REPLY_TEXT[command][detectedLang];
        setStatusMessage(msg);
        // Do not overwrite the lesson audio that read_lesson just started speaking
        if (command !== 'read_lesson') {
          speakAssistantFast(msg, detectedLang);
        }
        return;
      }

      if (command === 'read_lesson') {
        const fallbackMsg =
          detectedLang === 'hi'
            ? 'यह पाठ पढ़ने के लिए कृपया कोई किताब या विषय खोलें।'
            : detectedLang === 'en'
              ? 'Open a lesson or textbook page to read it aloud.'
              : 'यो पाठ सुन्न कृपया पहिले कुनै किताब वा विषय खोल्नुहोस्।';
        setStatusMessage(fallbackMsg);
        speakAssistantFast(fallbackMsg, detectedLang);
        return;
      }

      if (command === 'check_answer') {
        const fallbackMsg =
          detectedLang === 'hi'
            ? 'उत्तर जांचने के लिए पहले अभ्यास शुरू करें।'
            : detectedLang === 'en'
              ? 'Start a practice quiz first to check your answer.'
              : 'उत्तर जाँच्न पहिले अभ्यास परीक्षा सुरु गर्नुहोस्।';
        setStatusMessage(fallbackMsg);
        speakAssistantFast(fallbackMsg, detectedLang);
        return;
      }

      if (command === 'next_question' || command === 'prev_question') {
        const fallbackMsg =
          detectedLang === 'hi'
            ? 'इस स्क्रीन पर अगला या पिछला उपलब्ध नहीं है।'
            : detectedLang === 'en'
              ? 'Next or previous is not available on this screen.'
              : 'यो स्क्रिनमा अर्को वा अघिल्लो उपलब्ध छैन।';
        setStatusMessage(fallbackMsg);
        speakAssistantFast(fallbackMsg, detectedLang);
        return;
      }
    }

    // Navigation commands (Zero API calls, instant response)
    const customMsg = onNavigateCommand(command, detectedLang);
    const reply = customMsg || COMMAND_REPLY_TEXT[command][detectedLang];
    setStatusMessage(reply);
    speakAssistantFast(reply, detectedLang);
  };

  const handleStartListening = () => {
    setErrorMessage(null);
    setLiveText('');
    setStatusMessage(
      displayLang === 'hi'
        ? 'सुन रहा हूँ... बोलिए'
        : displayLang === 'en'
          ? 'Listening... speak now'
          : 'सुनिरहेको छ... बोल्नुहोस्'
    );
    const session = startFastListening({
      lang: selectedLang,
      uiFallbackLang: uiFallback,
      onListeningChange: (isNowListening) => {
        setListening(isNowListening);
      },
      onInterim: (text) => {
        setLiveText(text);
      },
      onStatus: (text) => {
        setStatusMessage(text);
      },
      onCommand: (match) => {
        setLiveText(match.rawText);
        executeMatchedCommand(match);
      },
      onQuestion: (text, detectedLang) => {
        setLiveText(text);
        const msg =
          detectedLang === 'hi'
            ? 'आपका प्रश्न डिजिटल शिक्षक को भेज रहा हूँ।'
            : detectedLang === 'en'
              ? 'Sending your question to the Digital Teacher.'
              : 'तपाईंको प्रश्न डिजिटल शिक्षकमा पठाउँदैछु।';
        setStatusMessage(msg);
        onAskQuestion(text, detectedLang);
        setOpen(false);
      },
      onError: (msg) => {
        setErrorMessage(msg);
        setStatusMessage('');
      },
    });
    sessionRef.current = session;
  };

  const handleToggleMic = () => {
    if (listening) {
      // Call session.stop() first so online fallback transcribes captured speech instead of aborting
      if (sessionRef.current) {
        sessionRef.current.stop();
      } else {
        stopFastListening();
        setListening(false);
      }
      return;
    }
    handleStartListening();
  };

  const handleFabClick = () => {
    if (!open) {
      setOpen(true);
      // Start listening immediately on single tap for lowest latency
      if (!listening) {
        handleStartListening();
      }
      return;
    }
    handleToggleMic();
  };

  const handleClose = () => {
    sessionRef.current?.stop();
    stopFastListening();
    setListening(false);
    setOpen(false);
  };

  const handleQuickCommand = (cmdId: VoiceCommandId) => {
    const sample = QUICK_COMMANDS.find((c) => c.id === cmdId)?.labels[displayLang] || cmdId;
    const match =
      matchVoiceCommand(sample, selectedLang, uiFallback, true) || {
        command: cmdId,
        detectedLang: displayLang,
        confidence: 'exact' as const,
        rawText: sample,
      };
    setLiveText(sample);
    executeMatchedCommand(match);
  };

  const statusLabel = listening
    ? displayLang === 'hi'
      ? 'सुन रहा हूँ...'
      : displayLang === 'en'
        ? 'Listening...'
        : 'सुनिरहेको छ...'
    : speechState.status === 'speaking'
      ? displayLang === 'hi'
        ? 'बोल रहा हूँ'
        : displayLang === 'en'
          ? 'Speaking'
          : 'बोल्दैछ'
      : speechState.status === 'paused'
        ? displayLang === 'hi'
          ? 'रुका हुआ'
          : displayLang === 'en'
            ? 'Paused'
            : 'रोकिएको'
        : displayLang === 'hi'
          ? 'बोलने के लिए माइक दबाएँ'
          : displayLang === 'en'
            ? 'Tap mic to speak'
            : 'बोल्न माइक थिच्नुहोस्';

  const getQuickIcon = (id: VoiceCommandId) => {
    if (id === 'open_home') return Home;
    if (id === 'read_lesson') return BookOpen;
    if (id === 'prev_question') return ChevronLeft;
    if (id === 'next_question') return ChevronRight;
    if (id === 'check_answer') return CheckCircle2;
    if (id === 'open_parent') return ShieldCheck;
    return Volume2;
  };

  return (
    <>
      {/* Floating Large Mic Button (above mobile 5-tab bottom dock) */}
      <button
        type="button"
        onClick={handleFabClick}
        aria-label={
          displayLang === 'hi'
            ? 'फास्ट वॉइस असिस्टेंट'
            : displayLang === 'en'
              ? 'Fast Voice Assistant'
              : 'द्रुत आवाज सहायक'
        }
        className={`no-print fixed bottom-[70px] right-3 z-40 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 lg:bottom-5 lg:right-5 ${
          listening
            ? 'bg-rose-600 text-white ring-4 ring-rose-400/50 animate-pulse'
            : speechState.status === 'speaking'
              ? 'bg-amber-500 text-white ring-4 ring-amber-300/50'
              : 'bg-[#005F56] text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]'
        }`}
      >
        <Mic className="h-6 w-6" />
        <span
          className={`absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#101413] ${
            listening
              ? 'bg-rose-400'
              : speechState.status === 'speaking'
                ? 'bg-amber-300'
                : 'bg-emerald-400'
          }`}
        />
      </button>

      {/* Child-Friendly Voice Assistant Sheet */}
      {open && (
        <div
          className="no-print fixed bottom-[134px] inset-x-3 z-50 sm:left-auto sm:right-3 sm:w-[370px] lg:bottom-22 lg:right-5 rounded-3xl border border-[#BDC9C6] bg-white/98 p-4 shadow-2xl dark:border-[#3E4947] dark:bg-[#161B1A]/98"
          role="dialog"
          aria-label="Fast Voice Assistant"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E3EAE8] dark:border-[#2B3331]">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-[#005F56] dark:text-[#7DD6C9] truncate">
                {displayLang === 'hi'
                  ? 'वॉइस असिस्टेंट'
                  : displayLang === 'en'
                    ? 'Voice Assistant'
                    : 'आवाज सहायक'}
              </h2>
              <p className="text-[11px] font-medium text-[#45645F] dark:text-[#9BB8B2]">
                {statusLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F4F2] text-[#3E4947] hover:bg-[#E1E8E6] dark:bg-[#262B2A] dark:text-[#DFE3E1]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Language Selector */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {LANG_OPTIONS.map((opt) => {
              const active = selectedLang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedLang(opt.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#005F56] text-white dark:bg-[#7DD6C9] dark:text-[#003732]'
                      : 'bg-[#F0F4F2] text-[#3E4947] hover:bg-[#E1E8E6] dark:bg-[#262B2A] dark:text-[#BDC9C6]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Big Microphone Control + Activity Ring */}
          <div className="mt-4 flex flex-col items-center">
            <div className="relative flex items-center justify-center">
              {listening && (
                <>
                  <span className="absolute h-24 w-24 rounded-full bg-rose-400/25 animate-ping" />
                  <span className="absolute h-28 w-28 rounded-full border-2 border-rose-400/40 animate-pulse" />
                </>
              )}
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label={listening ? 'Stop listening' : 'Start listening'}
                className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-md transition-transform active:scale-95 ${
                  listening
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#005F56] text-white hover:bg-[#004A43] dark:bg-[#7DD6C9] dark:text-[#003732]'
                }`}
              >
                {listening ? <MicOff className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
              </button>
            </div>

            {/* Live transcript & status */}
            <div className="mt-3 w-full rounded-2xl border border-[#DCE5E2] bg-[#F6FAF8] px-3 py-2 text-center min-h-[48px] flex flex-col justify-center dark:border-[#2E3836] dark:bg-[#101413]">
              {liveText ? (
                <p className="text-sm font-semibold text-[#181C1B] dark:text-white break-words">
                  “{liveText}”
                </p>
              ) : (
                <p className="text-xs text-[#6F7977] dark:text-[#889390]">
                  {displayLang === 'hi'
                    ? 'उदाहरण: “गणित खोलो”, “अगला प्रश्न”, “पाठ पढ़ो”'
                    : displayLang === 'en'
                      ? 'Try: “Open Math”, “Next Question”, “Read This Lesson”'
                      : 'उदाहरण: “गणित खोल”, “अर्को प्रश्न”, “यो पाठ पढ”'}
                </p>
              )}
              {statusMessage && (
                <p className="mt-1 text-[11px] font-semibold text-[#005F56] dark:text-[#7DD6C9]">
                  {statusMessage}
                </p>
              )}
            </div>

            {errorMessage && (
              <div className="mt-2 w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                {errorMessage}
              </div>
            )}

            {!capabilities.hasSpeechRecognition &&
              !(typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)) && (
              <div className="mt-2 w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                {displayLang === 'hi'
                  ? 'इस ब्राउज़र में लोकल माइक पहचान उपलब्ध नहीं है। नीचे के बटन दबाएँ या Chrome उपयोग करें।'
                  : displayLang === 'en'
                    ? 'Voice input is unavailable in this browser. Tap any quick button below or use Chrome.'
                    : 'यो ब्राउजरमा माइक पहिचान उपलब्ध छैन। तलका बटन थिच्नुहोस् वा Chrome प्रयोग गर्नुहोस्।'}
              </div>
            )}
          </div>

          {/* Speech Playback Controls (Pause / Resume / Repeat / Stop) */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {speechState.status === 'speaking' ? (
              <button
                type="button"
                onClick={pauseAssistantSpeech}
                className="flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-2 text-xs font-bold text-[#181C1B] hover:bg-[#F0F4F2] dark:border-[#3E4947] dark:bg-[#222827] dark:text-white"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>{displayLang === 'hi' ? 'रोकें' : displayLang === 'en' ? 'Pause' : 'पज'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={speechState.status !== 'paused'}
                onClick={resumeAssistantSpeech}
                className="flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-2 text-xs font-bold text-[#181C1B] disabled:opacity-45 hover:bg-[#F0F4F2] dark:border-[#3E4947] dark:bg-[#222827] dark:text-white"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{displayLang === 'hi' ? 'जारी' : displayLang === 'en' ? 'Resume' : 'जारी'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={!speechState.lastText}
              onClick={() => handleQuickCommand('repeat')}
              className="flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-[#BDC9C6] bg-white px-2 text-xs font-bold text-[#181C1B] disabled:opacity-45 hover:bg-[#F0F4F2] dark:border-[#3E4947] dark:bg-[#222827] dark:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{displayLang === 'hi' ? 'दोहराएँ' : displayLang === 'en' ? 'Repeat' : 'फेरि'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickCommand('stop_reading')}
              className="flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <Square className="h-3.5 w-3.5" />
              <span>{displayLang === 'hi' ? 'बंद' : displayLang === 'en' ? 'Stop' : 'बन्द'}</span>
            </button>
          </div>

          {/* Touch-Friendly Quick Command Chips */}
          <div className="mt-3 max-h-[132px] overflow-y-auto pr-0.5">
            <div className="grid grid-cols-3 gap-1.5">
              {QUICK_COMMANDS.map((cmd) => {
                const Icon = getQuickIcon(cmd.id);
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => handleQuickCommand(cmd.id)}
                    className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-[#DCE5E2] bg-[#F6FAF8] px-1.5 py-1 text-[11px] font-semibold text-[#23322F] hover:border-[#005F56] hover:bg-[#E7F3F0] dark:border-[#2E3836] dark:bg-[#1E2524] dark:text-[#D9E5E2] dark:hover:border-[#7DD6C9]"
                  >
                    <Icon className="h-3 w-3 shrink-0 opacity-75" />
                    <span className="truncate">{cmd.labels[displayLang]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
