import React from 'react';
import type { ComputerDiagramId, ComputerLang } from '../../lib/computerCurriculumTypes';

interface ComputerVisualDiagramProps {
  diagramId: ComputerDiagramId;
  lang: ComputerLang;
  caption?: string;
  compact?: boolean;
}

const t = (lang: ComputerLang, ne: string, en: string) => (lang === 'ne' ? ne : en);

export const ComputerVisualDiagram: React.FC<ComputerVisualDiagramProps> = ({
  diagramId,
  lang,
  caption,
  compact = false,
}) => {
  const renderSvg = () => {
    switch (diagramId) {
      case 'desktop_laptop':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'डेस्कटप कम्प्युटर र ल्यापटप', 'Desktop Computer and Laptop')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            {/* Desktop section */}
            <rect x="20" y="18" width="290" height="264" rx="14" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
            <text x="165" y="42" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1E3A8A">
              {t(lang, 'डेस्कटप कम्प्युटर (Desktop)', 'Desktop Computer')}
            </text>
            {/* Monitor */}
            <rect x="44" y="62" width="142" height="92" rx="8" fill="#1E293B" />
            <rect x="52" y="70" width="126" height="74" rx="4" fill="#38BDF8" />
            <rect x="64" y="82" width="48" height="28" rx="3" fill="#FFFFFF" opacity="0.85" />
            <rect x="120" y="82" width="46" height="12" rx="2" fill="#E0F2FE" />
            <rect x="120" y="100" width="38" height="10" rx="2" fill="#BAE6FD" />
            <rect x="104" y="154" width="22" height="18" fill="#475569" />
            <rect x="86" y="170" width="58" height="7" rx="3" fill="#334155" />
            <text x="115" y="191" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E40AF">
              {t(lang, 'मोनिटर (Monitor)', 'Monitor')}
            </text>
            {/* CPU Tower */}
            <rect x="212" y="66" width="76" height="122" rx="8" fill="#334155" />
            <rect x="224" y="80" width="52" height="12" rx="2" fill="#64748B" />
            <rect x="224" y="100" width="52" height="8" rx="2" fill="#94A3B8" />
            <circle cx="250" cy="144" r="9" fill="#22C55E" />
            <circle cx="250" cy="144" r="4" fill="#DCFCE7" />
            <text x="250" y="204" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E40AF">
              {t(lang, 'सीपीयू (CPU)', 'CPU Tower')}
            </text>
            {/* Keyboard & Mouse */}
            <rect x="46" y="210" width="138" height="32" rx="6" fill="#475569" />
            <rect x="54" y="217" width="122" height="6" rx="2" fill="#CBD5E1" />
            <rect x="54" y="227" width="90" height="6" rx="2" fill="#CBD5E1" />
            <text x="115" y="257" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
              {t(lang, 'किबोर्ड (Keyboard)', 'Keyboard')}
            </text>
            <ellipse cx="232" cy="226" rx="18" ry="22" fill="#64748B" />
            <line x1="232" y1="205" x2="232" y2="224" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="215" y1="224" x2="249" y2="224" stroke="#F8FAFC" strokeWidth="1.5" />
            <text x="232" y="264" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
              {t(lang, 'माउस (Mouse)', 'Mouse')}
            </text>

            {/* Laptop section */}
            <rect x="330" y="18" width="290" height="264" rx="14" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="2" />
            <text x="475" y="42" textAnchor="middle" fontSize="14" fontWeight="700" fill="#065F46">
              {t(lang, 'ल्यापटप कम्प्युटर (Laptop)', 'Laptop Computer')}
            </text>
            {/* Laptop Screen */}
            <rect x="378" y="66" width="194" height="114" rx="8" fill="#1E293B" />
            <rect x="388" y="76" width="174" height="94" rx="4" fill="#34D399" />
            <circle cx="475" cy="71" r="2.5" fill="#94A3B8" />
            <rect x="404" y="92" width="142" height="18" rx="4" fill="#FFFFFF" opacity="0.9" />
            <rect x="404" y="118" width="92" height="36" rx="4" fill="#D1FAE5" />
            <rect x="504" y="118" width="42" height="36" rx="4" fill="#A7F3D0" />
            {/* Laptop Base */}
            <polygon points="354,180 596,180 612,226 338,226" fill="#475569" />
            <polygon points="376,186 574,186 582,208 368,208" fill="#CBD5E1" />
            <rect x="452" y="211" width="46" height="12" rx="3" fill="#94A3B8" />
            <text x="475" y="248" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">
              {t(lang, 'स्क्रिन + किबोर्ड + टचप्याड + ब्याट्री सँगै', 'Screen + Keyboard + Touchpad + Battery All-in-One')}
            </text>
            <text x="475" y="266" textAnchor="middle" fontSize="11" fill="#047857">
              {t(lang, 'सजिलै बोकेर हिँड्न मिल्ने (Portable)', 'Easy to carry anywhere (Portable)')}
            </text>
          </svg>
        );

      case 'computer_parts':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'कम्प्युटरका मुख्य भागहरू', 'Main Parts of a Computer')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="30" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'कम्प्युटरको Input → Process → Output प्रणाली', 'Computer Input → Process → Output System')}
            </text>
            {/* Input Box */}
            <rect x="24" y="54" width="168" height="198" rx="12" fill="#EFF6FF" stroke="#60A5FA" strokeWidth="2" />
            <text x="108" y="78" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D4ED8">
              {t(lang, 'इनपुट (INPUT)', 'INPUT DEVICES')}
            </text>
            <rect x="46" y="96" width="124" height="36" rx="6" fill="#334155" />
            <rect x="54" y="104" width="108" height="8" rx="2" fill="#93C5FD" />
            <rect x="54" y="116" width="84" height="8" rx="2" fill="#BFDBFE" />
            <text x="108" y="149" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E3A8A">
              {t(lang, 'किबोर्ड (Keyboard)', 'Keyboard')}
            </text>
            <ellipse cx="108" cy="186" rx="22" ry="26" fill="#475569" />
            <line x1="108" y1="160" x2="108" y2="184" stroke="#FFF" strokeWidth="2" />
            <line x1="87" y1="184" x2="129" y2="184" stroke="#FFF" strokeWidth="1.5" />
            <text x="108" y="232" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E3A8A">
              {t(lang, 'माउस (Mouse)', 'Mouse')}
            </text>

            {/* Arrow 1 */}
            <path d="M196 152 L226 152" stroke="#2563EB" strokeWidth="4" />
            <polygon points="224,144 238,152 224,160" fill="#2563EB" />

            {/* CPU Process Box */}
            <rect x="242" y="54" width="156" height="198" rx="12" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <text x="320" y="78" textAnchor="middle" fontSize="13" fontWeight="700" fill="#B45309">
              {t(lang, 'प्रोसेस (PROCESS)', 'PROCESS (CPU)')}
            </text>
            <rect x="276" y="98" width="88" height="108" rx="10" fill="#1E293B" />
            <rect x="290" y="112" width="60" height="12" rx="2" fill="#FBBF24" />
            <rect x="290" y="132" width="60" height="8" rx="2" fill="#94A3B8" />
            <circle cx="320" cy="172" r="14" fill="#10B981" />
            <text x="320" y="176" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFF">CPU</text>
            <text x="320" y="226" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
              {t(lang, 'कम्प्युटरको मस्तिष्क', 'Brain of Computer')}
            </text>
            <text x="320" y="242" textAnchor="middle" fontSize="10" fill="#B45309">
              {t(lang, 'Central Processing Unit', 'Central Processing Unit')}
            </text>

            {/* Arrow 2 */}
            <path d="M402 152 L432 152" stroke="#059669" strokeWidth="4" />
            <polygon points="430,144 444,152 430,160" fill="#059669" />

            {/* Output Box */}
            <rect x="448" y="54" width="168" height="198" rx="12" fill="#ECFDF5" stroke="#34D399" strokeWidth="2" />
            <text x="532" y="78" textAnchor="middle" fontSize="13" fontWeight="700" fill="#047857">
              {t(lang, 'आउटपुट (OUTPUT)', 'OUTPUT DEVICES')}
            </text>
            <rect x="478" y="94" width="108" height="68" rx="6" fill="#0F172A" />
            <rect x="485" y="101" width="94" height="54" rx="3" fill="#34D399" />
            <rect x="524" y="162" width="16" height="10" fill="#475569" />
            <rect x="510" y="171" width="44" height="5" rx="2" fill="#334155" />
            <text x="532" y="191" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">
              {t(lang, 'मोनिटर (Monitor)', 'Monitor')}
            </text>
            <rect x="492" y="204" width="80" height="24" rx="4" fill="#64748B" />
            <rect x="506" y="198" width="52" height="10" fill="#FFFFFF" stroke="#94A3B8" />
            <text x="532" y="244" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">
              {t(lang, 'प्रिन्टर / स्पिकर', 'Printer & Speaker')}
            </text>
            <text x="320" y="280" textAnchor="middle" fontSize="11" fill="#475569">
              {t(lang, 'सबै भागहरू मिलेर कम्प्युटर प्रणाली (Computer System) बन्दछ।', 'All main parts work together to form a complete Computer System.')}
            </text>
          </svg>
        );

      case 'keyboard_layout':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'किबोर्डका मुख्य Keys', 'Keyboard Main Keys Layout')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="28" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'किबोर्डका मुख्य Keys को स्पष्ट नक्सा', 'Main Keys of a Computer Keyboard')}
            </text>
            <rect x="26" y="44" width="588" height="186" rx="14" fill="#1E293B" />
            {/* Function row */}
            <rect x="40" y="56" width="38" height="22" rx="4" fill="#EF4444" />
            <text x="59" y="71" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFF">Esc</text>
            {['F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'].map((k, idx) => (
              <g key={k}>
                <rect x={88 + idx * 41} y="56" width="36" height="22" rx="4" fill="#8B5CF6" />
                <text x={106 + idx * 41} y="71" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFF">{k}</text>
              </g>
            ))}
            {/* Number row */}
            {['1','2','3','4','5','6','7','8','9','0','-','='].map((k, idx) => (
              <g key={k}>
                <rect x={40 + idx * 39} y="86" width="34" height="26" rx="4" fill="#3B82F6" />
                <text x={57 + idx * 39} y="103" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">{k}</text>
              </g>
            ))}
            <rect x="510" y="86" width="90" height="26" rx="4" fill="#F97316" />
            <text x="555" y="103" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFF">Backspace ⌫</text>

            {/* Alphabet rows */}
            {['Q','W','E','R','T','Y','U','I','O','P'].map((k, idx) => (
              <g key={k}>
                <rect x={64 + idx * 39} y="118" width="34" height="26" rx="4" fill="#10B981" />
                <text x={81 + idx * 39} y="135" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">{k}</text>
              </g>
            ))}
            <rect x="40" y="150" width="52" height="26" rx="4" fill="#F59E0B" />
            <text x="66" y="167" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFF">Caps</text>
            {['A','S','D','F','G','H','J','K','L'].map((k, idx) => (
              <g key={k}>
                <rect x={98 + idx * 39} y="150" width="34" height="26" rx="4" fill="#10B981" />
                <text x={115 + idx * 39} y="167" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">{k}</text>
              </g>
            ))}
            <rect x="454" y="150" width="146" height="26" rx="4" fill="#EC4899" />
            <text x="527" y="167" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">Enter ↵</text>

            {/* Bottom row */}
            <rect x="40" y="182" width="76" height="32" rx="5" fill="#F59E0B" />
            <text x="78" y="202" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFF">Shift ⇧</text>
            <rect x="124" y="182" width="52" height="32" rx="5" fill="#64748B" />
            <text x="150" y="202" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFF">Ctrl</text>
            <rect x="184" y="182" width="244" height="32" rx="5" fill="#06B6D4" />
            <text x="306" y="202" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFF">
              {t(lang, 'स्पेसबार (Spacebar)', 'Spacebar')}
            </text>
            {/* Arrow Keys */}
            <rect x="498" y="182" width="30" height="15" rx="3" fill="#EAB308" />
            <text x="513" y="193" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">↑</text>
            <rect x="464" y="199" width="30" height="15" rx="3" fill="#EAB308" />
            <text x="479" y="210" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">←</text>
            <rect x="498" y="199" width="30" height="15" rx="3" fill="#EAB308" />
            <text x="513" y="210" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">↓</text>
            <rect x="532" y="199" width="30" height="15" rx="3" fill="#EAB308" />
            <text x="547" y="210" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">→</text>

            {/* Color Legend */}
            <rect x="28" y="242" width="12" height="12" rx="3" fill="#8B5CF6" />
            <text x="45" y="252" fontSize="10.5" fill="#334155">{t(lang, 'Function Keys', 'Function Keys')}</text>
            <rect x="148" y="242" width="12" height="12" rx="3" fill="#3B82F6" />
            <text x="165" y="252" fontSize="10.5" fill="#334155">{t(lang, 'अङ्क (Numbers)', 'Number Keys')}</text>
            <rect x="275" y="242" width="12" height="12" rx="3" fill="#10B981" />
            <text x="292" y="252" fontSize="10.5" fill="#334155">{t(lang, 'अक्षर (Letters)', 'Alphabet Keys')}</text>
            <rect x="405" y="242" width="12" height="12" rx="3" fill="#06B6D4" />
            <text x="422" y="252" fontSize="10.5" fill="#334155">{t(lang, 'Spacebar / Enter', 'Spacebar / Enter')}</text>
            <rect x="530" y="242" width="12" height="12" rx="3" fill="#EAB308" />
            <text x="547" y="252" fontSize="10.5" fill="#334155">{t(lang, 'Arrow Keys', 'Arrow Keys')}</text>
            <text x="320" y="280" textAnchor="middle" fontSize="11" fill="#475569">
              {t(lang, 'अक्षर र अङ्क टाइप गर्न, खाली ठाउँ दिन र नयाँ लाइनमा जान किबोर्ड प्रयोग हुन्छ।', 'Use the keyboard to type letters, numbers, add spaces, and start new lines.')}
            </text>
          </svg>
        );

      case 'mouse_buttons':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'माउसका बटनहरू', 'Mouse Buttons Diagram')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="30" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'कम्प्युटर माउसका बटन र कार्यहरू', 'Computer Mouse Buttons & Functions')}
            </text>
            {/* Cable */}
            <path d="M320 68 C320 42 355 42 355 24" fill="none" stroke="#64748B" strokeWidth="4" />
            {/* Mouse Body */}
            <rect x="255" y="68" width="130" height="190" rx="64" fill="#E2E8F0" stroke="#334155" strokeWidth="3" />
            {/* Left Button */}
            <path d="M258 140 L258 130 C258 84 286 70 318 70 L318 140 Z" fill="#3B82F6" />
            {/* Right Button */}
            <path d="M382 140 L382 130 C382 84 354 70 322 70 L322 140 Z" fill="#10B981" />
            {/* Scroll Wheel */}
            <rect x="311" y="88" width="18" height="42" rx="9" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" />
            <line x1="315" y1="100" x2="325" y2="100" stroke="#FFF" strokeWidth="2" />
            <line x1="315" y1="109" x2="325" y2="109" stroke="#FFF" strokeWidth="2" />
            <line x1="315" y1="118" x2="325" y2="118" stroke="#FFF" strokeWidth="2" />

            {/* Left Label */}
            <line x1="275" y1="106" x2="195" y2="106" stroke="#2563EB" strokeWidth="2.5" />
            <rect x="22" y="76" width="176" height="66" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2" />
            <text x="110" y="98" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8">
              {t(lang, 'बायाँ बटन (Left Button)', 'Left Button')}
            </text>
            <text x="110" y="116" textAnchor="middle" fontSize="10.5" fill="#1E3A8A">
              {t(lang, 'Click, Double Click र', 'Select, Double Click &')}
            </text>
            <text x="110" y="131" textAnchor="middle" fontSize="10.5" fill="#1E3A8A">
              {t(lang, 'Drag गर्न प्रयोग हुन्छ', 'Drag-and-Drop items')}
            </text>

            {/* Right Label */}
            <line x1="365" y1="106" x2="444" y2="106" stroke="#059669" strokeWidth="2.5" />
            <rect x="442" y="76" width="176" height="66" rx="10" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
            <text x="530" y="98" textAnchor="middle" fontSize="12" fontWeight="700" fill="#047857">
              {t(lang, 'दायाँ बटन (Right Button)', 'Right Button')}
            </text>
            <text x="530" y="116" textAnchor="middle" fontSize="10.5" fill="#065F46">
              {t(lang, 'विकल्प मेनु (Menu)', 'Opens Shortcut Menu')}
            </text>
            <text x="530" y="131" textAnchor="middle" fontSize="10.5" fill="#065F46">
              {t(lang, 'खोल्न प्रयोग हुन्छ', '(Copy, Rename, Delete)')}
            </text>

            {/* Scroll Label */}
            <line x1="320" y1="130" x2="320" y2="178" stroke="#D97706" strokeWidth="2" strokeDasharray="4 3" />
            <rect x="442" y="176" width="176" height="58" rx="10" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <line x1="386" y1="205" x2="442" y2="205" stroke="#D97706" strokeWidth="2" />
            <text x="530" y="198" textAnchor="middle" fontSize="12" fontWeight="700" fill="#B45309">
              {t(lang, 'स्क्रोल ह्वील (Scroll Wheel)', 'Scroll Wheel')}
            </text>
            <text x="530" y="218" textAnchor="middle" fontSize="10.5" fill="#92400E">
              {t(lang, 'पाना तल–माथि सार्न', 'Scroll pages up & down')}
            </text>

            {/* Palm Rest Label */}
            <rect x="22" y="176" width="176" height="58" rx="10" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="2" />
            <line x1="198" y1="205" x2="255" y2="205" stroke="#64748B" strokeWidth="2" />
            <text x="110" y="198" textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">
              {t(lang, 'माउस पोइन्टर (Pointer)', 'Mouse Pointer ↖')}
            </text>
            <text x="110" y="218" textAnchor="middle" fontSize="10.5" fill="#475569">
              {t(lang, 'स्क्रिनमा तीरको चिन्ह सार्छ', 'Moves arrow on screen')}
            </text>
          </svg>
        );

      case 'printer_scanner_speaker':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'प्रिन्टर, स्क्यानर र स्पिकर', 'Printer, Scanner and Speaker')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="30" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'सहायक उपकरणहरू: प्रिन्टर, स्क्यानर र स्पिकर', 'Helper Devices: Printer, Scanner & Speaker')}
            </text>
            {/* Printer */}
            <rect x="24" y="54" width="184" height="214" rx="14" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="2" />
            <rect x="74" y="76" width="84" height="32" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
            <rect x="52" y="102" width="128" height="62" rx="10" fill="#334155" />
            <rect x="72" y="144" width="88" height="44" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="2" />
            <line x1="84" y1="158" x2="148" y2="158" stroke="#94A3B8" strokeWidth="3" />
            <line x1="84" y1="168" x2="136" y2="168" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="162" cy="118" r="5" fill="#22C55E" />
            <text x="116" y="214" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D4ED8">
              {t(lang, 'प्रिन्टर (Printer)', 'Printer')}
            </text>
            <text x="116" y="234" textAnchor="middle" fontSize="10.5" fill="#1E40AF">
              {t(lang, 'आउटपुट: कागजमा छाप्छ', 'Output: Prints Hard Copy')}
            </text>
            <text x="116" y="250" textAnchor="middle" fontSize="10" fill="#475569">
              {t(lang, '(Hard Copy Output)', '(Paper Documents)')}
            </text>

            {/* Scanner */}
            <rect x="228" y="54" width="184" height="214" rx="14" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="2" />
            <polygon points="258,128 382,128 394,168 246,168" fill="#475569" />
            <polygon points="262,124 378,86 384,96 268,134" fill="#334155" />
            <rect x="276" y="134" width="88" height="26" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
            <line x1="276" y1="147" x2="364" y2="147" stroke="#EF4444" strokeWidth="2.5" />
            <text x="320" y="214" textAnchor="middle" fontSize="13" fontWeight="700" fill="#B45309">
              {t(lang, 'स्क्यानर (Scanner)', 'Scanner')}
            </text>
            <text x="320" y="234" textAnchor="middle" fontSize="10.5" fill="#92400E">
              {t(lang, 'इनपुट: कागजलाई डिजिटल बनाउँछ', 'Input: Copies paper to PC')}
            </text>
            <text x="320" y="250" textAnchor="middle" fontSize="10" fill="#78350F">
              {t(lang, '(फोटो र कागजात स्क्यान)', '(Digital Image Input)')}
            </text>

            {/* Speaker */}
            <rect x="432" y="54" width="184" height="214" rx="14" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="2" />
            <rect x="476" y="84" width="68" height="102" rx="10" fill="#1E293B" />
            <circle cx="510" cy="112" r="14" fill="#475569" stroke="#94A3B8" strokeWidth="2" />
            <circle cx="510" cy="154" r="22" fill="#334155" stroke="#10B981" strokeWidth="3" />
            <circle cx="510" cy="154" r="8" fill="#10B981" />
            <path d="M554 114 Q570 135 554 156" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
            <path d="M566 102 Q588 135 566 168" fill="none" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
            <text x="524" y="214" textAnchor="middle" fontSize="13" fontWeight="700" fill="#047857">
              {t(lang, 'स्पिकर (Speaker)', 'Speaker')}
            </text>
            <text x="524" y="234" textAnchor="middle" fontSize="10.5" fill="#065F46">
              {t(lang, 'आउटपुट: आवाज सुनाउँछ', 'Output: Plays Sound')}
            </text>
            <text x="524" y="250" textAnchor="middle" fontSize="10" fill="#065F46">
              {t(lang, '(Audio / Music Output)', '(Audio & Lessons)')}
            </text>
          </svg>
        );

      case 'windows_desktop':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Windows Desktop र Icons', 'Windows Desktop and Icons')}>
            <rect width="640" height="300" rx="16" fill="#0F172A" />
            {/* Screen Wallpaper */}
            <rect x="18" y="18" width="604" height="232" rx="10" fill="#0EA5E9" />
            <circle cx="480" cy="120" r="95" fill="#38BDF8" opacity="0.45" />
            {/* Desktop Icons */}
            {[
              { y: 36, labelNe: 'This PC', labelEn: 'This PC', color: '#FDE047' },
              { y: 92, labelNe: 'गृहकार्य', labelEn: 'Homework', color: '#FBBF24' },
              { y: 148, labelNe: 'Recycle Bin', labelEn: 'Recycle Bin', color: '#CBD5E1' },
            ].map((ic) => (
              <g key={ic.labelEn}>
                <rect x="38" y={ic.y} width="38" height="30" rx="5" fill={ic.color} stroke="#0F172A" strokeWidth="1.5" />
                <text x="57" y={ic.y + 44} textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">
                  {t(lang, ic.labelNe, ic.labelEn)}
                </text>
              </g>
            ))}
            {/* Open Window */}
            <rect x="200" y="42" width="290" height="156" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <rect x="200" y="42" width="290" height="28" rx="8" fill="#1E3A8A" />
            <text x="216" y="60" fontSize="11" fontWeight="700" fill="#FFFFFF">
              {t(lang, 'मेरो फाइल विन्डो (Window)', 'My Document Window')}
            </text>
            <circle cx="448" cy="56" r="5" fill="#FBBF24" />
            <circle cx="464" cy="56" r="5" fill="#22C55E" />
            <circle cx="480" cy="56" r="5" fill="#EF4444" />
            <rect x="218" y="84" width="254" height="16" rx="4" fill="#E2E8F0" />
            <rect x="218" y="110" width="210" height="12" rx="4" fill="#CBD5E1" />
            <rect x="218" y="132" width="174" height="12" rx="4" fill="#CBD5E1" />
            <text x="345" y="180" textAnchor="middle" fontSize="11" fontWeight="600" fill="#2563EB">
              {t(lang, 'Minimize (_) • Maximize (□) • Close (×)', 'Minimize (_) • Maximize (□) • Close (×)')}
            </text>

            {/* Taskbar */}
            <rect x="18" y="250" width="604" height="34" rx="6" fill="#1E293B" />
            <rect x="28" y="256" width="64" height="22" rx="5" fill="#2563EB" />
            <text x="60" y="271" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFF">
              {t(lang, '⊞ Start', '⊞ Start')}
            </text>
            <rect x="104" y="257" width="140" height="20" rx="10" fill="#334155" />
            <text x="174" y="271" textAnchor="middle" fontSize="9.5" fill="#CBD5E1">
              {t(lang, 'खोज्नुहोस् (Search)', 'Type here to search')}
            </text>
            <text x="360" y="271" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#93C5FD">
              {t(lang, 'टास्कबार (Taskbar)', 'Taskbar')}
            </text>
            <rect x="522" y="256" width="90" height="22" rx="5" fill="#334155" />
            <text x="567" y="271" textAnchor="middle" fontSize="10" fontWeight="700" fill="#F8FAFC">
              {t(lang, '🔊 १०:३० AM', '🔊 10:30 AM')}
            </text>
          </svg>
        );

      case 'files_folders':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'फाइल र फोल्डर संरचना', 'Files and Folders Structure')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="30" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'फाइल (Files) र फोल्डर (Folders) को व्यवस्थित संरचना', 'Organized Structure of Folders & Files')}
            </text>
            {/* Root Folder */}
            <path d="M242 54 L298 54 L310 66 L398 66 L398 112 L242 112 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            <text x="320" y="95" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">
              {t(lang, '📁 कक्षा ४ (Main Folder)', '📁 Class 4 (Main Folder)')}
            </text>
            {/* Branches */}
            <line x1="320" y1="112" x2="320" y2="140" stroke="#64748B" strokeWidth="2.5" />
            <line x1="120" y1="140" x2="520" y2="140" stroke="#64748B" strokeWidth="2.5" />
            <line x1="120" y1="140" x2="120" y2="162" stroke="#64748B" strokeWidth="2.5" />
            <line x1="320" y1="140" x2="320" y2="162" stroke="#64748B" strokeWidth="2.5" />
            <line x1="520" y1="140" x2="520" y2="162" stroke="#64748B" strokeWidth="2.5" />

            {/* Subfolder 1 */}
            <rect x="38" y="162" width="164" height="114" rx="10" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
            <text x="120" y="184" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">
              {t(lang, '📂 नोट्स (Notes)', '📂 Notes Folder')}
            </text>
            <rect x="56" y="198" width="128" height="28" rx="6" fill="#FFFFFF" stroke="#3B82F6" />
            <text x="120" y="216" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1D4ED8">📄 lesson1.docx</text>
            <rect x="56" y="234" width="128" height="28" rx="6" fill="#FFFFFF" stroke="#3B82F6" />
            <text x="120" y="252" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1D4ED8">📄 homework.txt</text>

            {/* Subfolder 2 */}
            <rect x="238" y="162" width="164" height="114" rx="10" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
            <text x="320" y="184" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#065F46">
              {t(lang, '📂 चित्रहरू (Pictures)', '📂 Pictures Folder')}
            </text>
            <rect x="256" y="198" width="128" height="28" rx="6" fill="#FFFFFF" stroke="#10B981" />
            <text x="320" y="216" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#047857">🖼️ flag.png</text>
            <rect x="256" y="234" width="128" height="28" rx="6" fill="#FFFFFF" stroke="#10B981" />
            <text x="320" y="252" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#047857">🖼️ paint_house.jpg</text>

            {/* Subfolder 3 */}
            <rect x="438" y="162" width="164" height="114" rx="10" fill="#EEF2FF" stroke="#6366F1" strokeWidth="2" />
            <text x="520" y="184" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#3730A3">
              {t(lang, '🗑️ Recycle Bin', '🗑️ Recycle Bin')}
            </text>
            <rect x="456" y="198" width="128" height="28" rx="6" fill="#FFFFFF" stroke="#6366F1" />
            <text x="520" y="216" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#4338CA">
              {t(lang, 'मेटिएको फाइल यहाँ बस्छ', 'Holds Deleted Files')}
            </text>
            <rect x="456" y="234" width="128" height="28" rx="6" fill="#DCFCE7" stroke="#22C55E" />
            <text x="520" y="252" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#15803D">
              {t(lang, '↩️ Restore गर्न मिल्छ', '↩️ Can Restore Anytime')}
            </text>
          </svg>
        );

      case 'paint_tools':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Paint उपकरणहरू', 'Paint Drawing Tools')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            {/* Paint Toolbar */}
            <rect x="20" y="18" width="600" height="62" rx="10" fill="#E0E7FF" stroke="#818CF8" strokeWidth="2" />
            <text x="36" y="38" fontSize="12" fontWeight="700" fill="#312E81">
              {t(lang, 'Paint टुलबार (Tools & Colors)', 'Paint Toolbar (Tools, Shapes & Colors)')}
            </text>
            {[
              { x: 36, lbl: t(lang, '✏️ पेन्सिल', '✏️ Pencil'), bg: '#FFFFFF' },
              { x: 122, lbl: t(lang, '🖌️ ब्रस', '🖌️ Brush'), bg: '#FFFFFF' },
              { x: 196, lbl: t(lang, '🪣 रङ भर्ने', '🪣 Fill'), bg: '#FFFFFF' },
              { x: 280, lbl: t(lang, '🧽 इरेजर', '🧽 Eraser'), bg: '#FFFFFF' },
              { x: 362, lbl: t(lang, '⬜ आकृति', '⬜ Shapes'), bg: '#FFFFFF' },
            ].map((tool) => (
              <g key={tool.lbl}>
                <rect x={tool.x} y="46" width="76" height="24" rx="6" fill={tool.bg} stroke="#6366F1" />
                <text x={tool.x + 38} y="62" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1E1B4B">{tool.lbl}</text>
              </g>
            ))}
            {['#EF4444','#F59E0B','#22C55E','#3B82F6','#8B5CF6','#111827'].map((c, i) => (
              <circle key={c} cx={468 + i * 24} cy="58" r="9" fill={c} stroke="#FFF" strokeWidth="2" />
            ))}
            {/* Drawing Canvas */}
            <rect x="20" y="92" width="600" height="190" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
            {/* Sky & Sun */}
            <circle cx="520" cy="138" r="24" fill="#FACC15" />
            {/* Mountains */}
            <polygon points="40,262 150,145 260,262" fill="#93C5FD" />
            <polygon points="180,262 300,130 420,262" fill="#60A5FA" />
            {/* Cute House */}
            <rect x="380" y="188" width="110" height="74" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
            <polygon points="366,188 435,142 504,188" fill="#EF4444" />
            <rect x="422" y="218" width="26" height="44" fill="#92400E" />
            <rect x="392" y="202" width="20" height="20" fill="#38BDF8" stroke="#0284C7" />
            <text x="152" y="276" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
              {t(lang, 'क्यान्भास (Drawing Canvas)', 'Drawing Canvas Area')}
            </text>
          </svg>
        );

      case 'word_processor':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Word Processing कागजात', 'Word Processing Document')}>
            <rect width="640" height="300" rx="16" fill="#EFF6FF" />
            {/* Ribbon */}
            <rect x="20" y="16" width="600" height="58" rx="10" fill="#1D4ED8" />
            <text x="36" y="36" fontSize="12" fontWeight="700" fill="#FFFFFF">
              {t(lang, 'Word Processing टुलबार — Formatting Tools', 'Word Processor Ribbon — Formatting Tools')}
            </text>
            {[
              { x: 36, txt: 'B', w: 30 },
              { x: 74, txt: 'I', w: 30 },
              { x: 112, txt: 'U', w: 30 },
              { x: 156, txt: 'A+ Size', w: 66 },
              { x: 232, txt: t(lang, '≡ बायाँ', '≡ Left'), w: 62 },
              { x: 302, txt: t(lang, '☰ बीच', '☰ Center'), w: 68 },
              { x: 380, txt: t(lang, '• सूची', '• Bullets'), w: 64 },
              { x: 454, txt: t(lang, '🖼️ चित्र', '🖼️ Picture'), w: 70 },
              { x: 534, txt: t(lang, '🖨️ Print', '🖨️ Print'), w: 70 },
            ].map((btn) => (
              <g key={btn.txt}>
                <rect x={btn.x} y="44" width={btn.w} height="22" rx="5" fill="#EFF6FF" />
                <text x={btn.x + btn.w / 2} y="59" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1E3A8A">{btn.txt}</text>
              </g>
            ))}
            {/* Document Paper */}
            <rect x="84" y="88" width="472" height="196" rx="6" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="2" />
            <text x="320" y="118" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1E3A8A">
              {t(lang, 'मेरो विद्यालय (Bold + Center शीर्षक)', 'My Smart School (Bold + Centered Title)')}
            </text>
            <line x1="150" y1="125" x2="490" y2="125" stroke="#2563EB" strokeWidth="2" />
            <text x="112" y="152" fontSize="12" fill="#334155">
              {t(lang, '१. Word Processor मा हामी निवेदन, निबन्ध र प्रश्नपत्र तयार गर्छौँ।', '1. We create letters, essays, and reports in a Word Processor.')}
            </text>
            <text x="112" y="176" fontSize="12" fontStyle="italic" fill="#0F766E">
              {t(lang, '२. Italic र रङ (Font Color) ले महत्त्वपूर्ण वाक्य आकर्षक बनाउँछ।', '2. Italic and Font Color highlight important lines cleanly.')}
            </text>
            <rect x="112" y="194" width="120" height="62" rx="8" fill="#DBEAFE" stroke="#60A5FA" />
            <text x="172" y="230" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1D4ED8">
              {t(lang, '🖼️ राखिएको चित्र', '🖼️ Inserted Image')}
            </text>
            <text x="252" y="216" fontSize="11.5" fill="#334155">
              {t(lang, '• सुरक्षित गर्न: Ctrl + S', '• Save Document: Ctrl + S')}
            </text>
            <text x="252" y="238" fontSize="11.5" fill="#334155">
              {t(lang, '• छाप्न: Ctrl + P (Print Preview)', '• Print Document: Ctrl + P (Print Preview)')}
            </text>
          </svg>
        );

      case 'spreadsheet_grid':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Spreadsheet तालिका र सूत्र', 'Spreadsheet Grid and Formulas')}>
            <rect width="640" height="300" rx="16" fill="#ECFDF5" />
            {/* Formula Bar */}
            <rect x="20" y="16" width="600" height="36" rx="8" fill="#065F46" />
            <rect x="30" y="23" width="54" height="22" rx="4" fill="#A7F3D0" />
            <text x="57" y="38" textAnchor="middle" fontSize="11" fontWeight="700" fill="#064E3B">B5</text>
            <text x="98" y="38" fontSize="12" fontWeight="700" fill="#D1FAE5">fx</text>
            <rect x="120" y="23" width="486" height="22" rx="4" fill="#FFFFFF" />
            <text x="132" y="38" fontSize="12" fontWeight="700" fill="#047857">=SUM(B2:B4)</text>

            {/* Grid Table */}
            <rect x="20" y="64" width="600" height="190" rx="8" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
            {/* Column Header */}
            <rect x="20" y="64" width="600" height="30" fill="#D1FAE5" />
            {['', 'A (Subject)', 'B (Marks)', 'C (Formula)', 'D (Result)'].map((col, idx) => {
              const xs = [20, 66, 224, 344, 494];
              const ws = [46, 158, 120, 150, 126];
              return (
                <g key={col}>
                  <rect x={xs[idx]} y="64" width={ws[idx]} height="30" fill="none" stroke="#6EE7B7" />
                  <text x={xs[idx] + ws[idx] / 2} y="83" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">{col}</text>
                </g>
              );
            })}
            {[
              ['1', t(lang, 'विषय', 'Subject'), t(lang, 'अङ्क', 'Marks'), t(lang, 'प्रयोग सूत्र', 'Formula'), t(lang, 'नतिजा', 'Output')],
              ['2', t(lang, 'गणित (Math)', 'Math'), '88', '=B2', '88'],
              ['3', t(lang, 'विज्ञान (Science)', 'Science'), '92', '=MAX(B2:B4)', '92'],
              ['4', t(lang, 'कम्प्युटर', 'Computer'), '95', '=AVERAGE(B2:B4)', '91.67'],
              ['5', t(lang, 'जम्मा (Total)', 'Total'), '=SUM(B2:B4)', '=SUM(B2:B4)', '275'],
            ].map((row, rIdx) => {
              const y = 94 + rIdx * 32;
              const xs = [20, 66, 224, 344, 494];
              const ws = [46, 158, 120, 150, 126];
              const isTotal = rIdx === 4;
              return (
                <g key={row[0]}>
                  {row.map((val, cIdx) => (
                    <g key={`${rIdx}-${cIdx}`}>
                      <rect
                        x={xs[cIdx]}
                        y={y}
                        width={ws[cIdx]}
                        height="32"
                        fill={isTotal ? '#FEF3C7' : cIdx === 0 ? '#F1F5F9' : '#FFFFFF'}
                        stroke="#A7F3D0"
                      />
                      <text
                        x={xs[cIdx] + ws[cIdx] / 2}
                        y={y + 20}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={isTotal || cIdx === 0 ? '700' : '500'}
                        fill={isTotal ? '#B45309' : '#1E293B'}
                      >
                        {val}
                      </text>
                    </g>
                  ))}
                </g>
              );
            })}
            <text x="320" y="278" textAnchor="middle" fontSize="11" fontWeight="600" fill="#065F46">
              {t(lang, 'Column (A,B,C) + Row (1,2,3) मिलेर Cell Address (जस्तै B2) बन्छ। सूत्र सधैँ = बाट सुरु हुन्छ।', 'Column (A,B,C) + Row (1,2,3) make a Cell Address (like B2). Every formula starts with =.')}
            </text>
          </svg>
        );

      case 'internet_browser':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Internet र Web Browser', 'Internet and Web Browser')}>
            <rect width="640" height="300" rx="16" fill="#F0F9FF" />
            {/* Browser Frame */}
            <rect x="24" y="18" width="592" height="242" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
            {/* Top Bar */}
            <rect x="24" y="18" width="592" height="34" rx="12" fill="#0369A1" />
            <circle cx="44" cy="35" r="5" fill="#F87171" />
            <circle cx="60" cy="35" r="5" fill="#FBBF24" />
            <circle cx="76" cy="35" r="5" fill="#4ADE80" />
            <rect x="96" y="24" width="164" height="24" rx="6" fill="#FFFFFF" />
            <text x="178" y="40" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0369A1">
              {t(lang, '🌐 सिकाइ वेबपेज (Tab)', '🌐 Learning Tab')}
            </text>
            {/* Address Bar */}
            <rect x="24" y="52" width="592" height="38" fill="#E0F2FE" />
            <text x="42" y="75" fontSize="14" fontWeight="700" fill="#0369A1">←  →  ↻</text>
            <rect x="110" y="59" width="484" height="24" rx="12" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="128" y="75" fontSize="11" fontWeight="700" fill="#15803D">🔒 https://</text>
            <text x="196" y="75" fontSize="11" fill="#0F172A">www.mysmartschool.edu.np</text>
            <text x="515" y="75" fontSize="10" fontWeight="700" fill="#0284C7">
              {t(lang, 'Address Bar', 'Address Bar')}
            </text>
            {/* Search Box inside Page */}
            <text x="320" y="130" textAnchor="middle" fontSize="18" fontWeight="800" fill="#0284C7">
              {t(lang, '🔍 सुरक्षित Search Engine', '🔍 Safe Search Engine')}
            </text>
            <rect x="130" y="144" width="380" height="34" rx="17" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
            <text x="154" y="165" fontSize="11.5" fill="#475569">
              {t(lang, 'कक्षा ६ कम्प्युटर नोट्स र अनलाइन सुरक्षा...', 'Class 6 Computer notes & online safety...')}
            </text>
            {/* Safety Tips */}
            <rect x="52" y="196" width="170" height="48" rx="8" fill="#DCFCE7" stroke="#22C55E" />
            <text x="137" y="216" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803D">🔒 HTTPS सुरक्षित</text>
            <text x="137" y="233" textAnchor="middle" fontSize="10" fill="#166534">{t(lang, 'ताला चिन्ह जाँच्नुहोस्', 'Check padlock icon')}</text>

            <rect x="236" y="196" width="170" height="48" rx="8" fill="#FEF3C7" stroke="#F59E0B" />
            <text x="321" y="216" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309">🔑 बलियो Password</text>
            <text x="321" y="233" textAnchor="middle" fontSize="10" fill="#92400E">{t(lang, 'अरूलाई कहिल्यै नदिनुहोस्', 'Never share with strangers')}</text>

            <rect x="420" y="196" width="170" height="48" rx="8" fill="#FEE2E2" stroke="#EF4444" />
            <text x="505" y="216" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B91C1C">🚫 शंकास्पद Link</text>
            <text x="505" y="233" textAnchor="middle" fontSize="10" fill="#991B1B">{t(lang, 'अपरिचित Link नखोल्नुहोस्', 'Avoid unknown links')}</text>
            <text x="320" y="284" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0369A1">
              {t(lang, 'वेब ब्राउजरले URL मार्फत सुरक्षित रूपमा वेबसाइट खोल्दछ।', 'A Web Browser opens websites safely using a URL in the Address Bar.')}
            </text>
          </svg>
        );

      case 'network_diagram':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'कम्प्युटर नेटवर्क चित्र', 'Computer Network Diagram')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="28" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'कम्प्युटर नेटवर्क: LAN, Switch, Router र Internet', 'Computer Network: LAN, Switch, Router & Internet')}
            </text>
            {/* Connections */}
            <line x1="125" y1="95" x2="265" y2="152" stroke="#3B82F6" strokeWidth="3" />
            <line x1="125" y1="215" x2="265" y2="164" stroke="#3B82F6" strokeWidth="3" />
            <line x1="335" y1="158" x2="410" y2="158" stroke="#10B981" strokeWidth="3.5" />
            <line x1="488" y1="142" x2="545" y2="95" stroke="#8B5CF6" strokeWidth="3" strokeDasharray="6 4" />
            <line x1="488" y1="174" x2="545" y2="215" stroke="#F59E0B" strokeWidth="3" />

            {/* PC 1 */}
            <rect x="44" y="64" width="84" height="62" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
            <text x="86" y="92" textAnchor="middle" fontSize="20">💻</text>
            <text x="86" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1E3A8A">PC 1 (LAN)</text>
            {/* PC 2 */}
            <rect x="44" y="184" width="84" height="62" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
            <text x="86" y="212" textAnchor="middle" fontSize="20">🖥️</text>
            <text x="86" y="234" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1E3A8A">PC 2 (LAN)</text>

            {/* Switch */}
            <rect x="242" y="128" width="96" height="60" rx="10" fill="#1E293B" />
            <text x="290" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="#38BDF8">Switch</text>
            <text x="290" y="174" textAnchor="middle" fontSize="9.5" fill="#CBD5E1">{t(lang, 'LAN जोड्छ', 'Connects LAN')}</text>

            {/* Router */}
            <rect x="404" y="124" width="96" height="68" rx="12" fill="#065F46" />
            <text x="452" y="154" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">📡 Router</text>
            <text x="452" y="174" textAnchor="middle" fontSize="9.5" fill="#A7F3D0">{t(lang, 'बाटो देखाउँछ', 'Routes Packets')}</text>

            {/* Internet Cloud */}
            <rect x="524" y="58" width="96" height="68" rx="22" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
            <text x="572" y="88" textAnchor="middle" fontSize="18">☁️</text>
            <text x="572" y="110" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#5B21B6">Internet (WAN)</text>

            {/* Server */}
            <rect x="524" y="184" width="96" height="64" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <text x="572" y="212" textAnchor="middle" fontSize="18">🗄️</text>
            <text x="572" y="234" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">Web Server</text>

            <text x="320" y="280" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
              {t(lang, 'LAN (विद्यालय कोठा) → Switch → Router → WAN (विश्वव्यापी Internet)', 'LAN (School Lab) → Switch → Router → WAN (Global Internet)')}
            </text>
          </svg>
        );

      case 'programming_flowchart':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Programming Flowchart चिन्हहरू', 'Programming Flowchart Symbols')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="26" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'प्रोग्रामिङ फ्लोचार्ट (Flowchart) चिन्ह र प्रवाह', 'Programming Flowchart Symbols & Logic Flow')}
            </text>
            {/* Start Oval */}
            <rect x="255" y="40" width="130" height="32" rx="16" fill="#10B981" />
            <text x="320" y="60" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFF">{t(lang, 'START (सुरु)', 'START')}</text>
            <line x1="320" y1="72" x2="320" y2="92" stroke="#334155" strokeWidth="2.5" />

            {/* Input Parallelogram */}
            <polygon points="240,92 420,92 400,126 220,126" fill="#3B82F6" />
            <text x="320" y="113" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#FFF">
              {t(lang, 'Input: अङ्क (Marks)', 'Input: Marks')}
            </text>
            <line x1="320" y1="126" x2="320" y2="146" stroke="#334155" strokeWidth="2.5" />

            {/* Decision Diamond */}
            <polygon points="320,146 408,184 320,222 232,184" fill="#F59E0B" />
            <text x="320" y="188" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#FFF">Marks ≥ 40 ?</text>

            {/* Yes branch */}
            <line x1="408" y1="184" x2="472" y2="184" stroke="#16A34A" strokeWidth="2.5" />
            <text x="438" y="177" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#16A34A">{t(lang, 'हो (Yes)', 'Yes')}</text>
            <rect x="472" y="166" width="138" height="36" rx="6" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
            <text x="541" y="188" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803D">{t(lang, 'Print: PASS ✅', 'Print: PASS ✅')}</text>

            {/* No branch */}
            <line x1="232" y1="184" x2="168" y2="184" stroke="#DC2626" strokeWidth="2.5" />
            <text x="202" y="177" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#DC2626">{t(lang, 'होइन (No)', 'No')}</text>
            <rect x="30" y="166" width="138" height="36" rx="6" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2" />
            <text x="99" y="188" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B91C1C">{t(lang, 'Print: Try Again', 'Print: Try Again')}</text>

            {/* End Oval */}
            <line x1="320" y1="222" x2="320" y2="246" stroke="#334155" strokeWidth="2.5" />
            <rect x="255" y="246" width="130" height="32" rx="16" fill="#EF4444" />
            <text x="320" y="266" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFF">{t(lang, 'STOP (अन्त्य)', 'STOP')}</text>
          </svg>
        );

      case 'scratch_blocks':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Scratch ब्लक कोडिङ', 'Scratch Block Coding')}>
            <rect width="640" height="300" rx="16" fill="#FFFBEB" />
            <text x="320" y="28" textAnchor="middle" fontSize="15" fontWeight="700" fill="#78350F">
              {t(lang, 'Scratch ब्लक कोडिङ र स्प्राइट स्टेज (Stage)', 'Scratch Visual Blocks & Sprite Stage')}
            </text>
            {/* Blocks Area */}
            <rect x="24" y="44" width="320" height="236" rx="12" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="2" />
            <rect x="44" y="62" width="244" height="34" rx="12" fill="#F59E0B" />
            <text x="60" y="84" fontSize="12" fontWeight="700" fill="#FFF">🚩 {t(lang, 'जब हरियो झण्डा थिचिन्छ', 'when green flag clicked')}</text>

            <rect x="44" y="102" width="244" height="34" rx="8" fill="#8B5CF6" />
            <text x="60" y="124" fontSize="12" fontWeight="700" fill="#FFF">💬 {t(lang, 'भन "नमस्ते नेपाल!" २ सेकेन्ड', 'say "Namaste!" for 2 secs')}</text>

            <rect x="44" y="142" width="244" height="96" rx="8" fill="#F97316" />
            <text x="60" y="164" fontSize="12" fontWeight="700" fill="#FFF">🔁 {t(lang, 'दोहोर्‍याऊ (repeat 4)', 'repeat 4 times')}</text>
            <rect x="66" y="174" width="204" height="26" rx="6" fill="#3B82F6" />
            <text x="80" y="191" fontSize="11" fontWeight="700" fill="#FFF">➡️ {t(lang, 'अगाडि सर 30 steps', 'move 30 steps')}</text>
            <rect x="66" y="204" width="204" height="26" rx="6" fill="#3B82F6" />
            <text x="80" y="221" fontSize="11" fontWeight="700" fill="#FFF">↻ {t(lang, 'घुम 90 degrees', 'turn right 90 degrees')}</text>

            {/* Stage */}
            <rect x="364" y="44" width="252" height="236" rx="12" fill="#EFF6FF" stroke="#60A5FA" strokeWidth="2" />
            <text x="490" y="68" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E40AF">
              {t(lang, 'स्टेज (Stage Output)', 'Interactive Stage Output')}
            </text>
            <rect x="430" y="114" width="120" height="92" fill="none" stroke="#3B82F6" strokeWidth="3" strokeDasharray="6 4" />
            <circle cx="490" cy="160" r="24" fill="#F97316" />
            <text x="490" y="167" textAnchor="middle" fontSize="22">🐱</text>
            <rect x="430" y="78" width="122" height="26" rx="12" fill="#FFFFFF" stroke="#93C5FD" />
            <text x="491" y="95" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1D4ED8">
              {t(lang, 'नमस्ते नेपाल!', 'Namaste Nepal!')}
            </text>
            <text x="490" y="252" textAnchor="middle" fontSize="10.5" fill="#1E3A8A">
              {t(lang, 'स्प्राइटले वर्गाकार बाटो बनाउँछ', 'Sprite draws a square path')}
            </text>
          </svg>
        );

      case 'html_css_example':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'HTML र CSS उदाहरण', 'HTML and CSS Example')}>
            <rect width="640" height="300" rx="16" fill="#0F172A" />
            <text x="320" y="28" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#F8FAFC">
              {t(lang, 'HTML (संरचना) + CSS (डिजाइन) = सुन्दर वेबपेज', 'HTML (Structure) + CSS (Design) = Web Page')}
            </text>
            {/* Code Panel */}
            <rect x="22" y="44" width="320" height="236" rx="10" fill="#1E293B" stroke="#334155" strokeWidth="2" />
            <text x="38" y="68" fontSize="11" fontWeight="700" fill="#38BDF8">index.html</text>
            <text x="38" y="94" fontSize="12" fontFamily="monospace" fill="#F472B6">&lt;style&gt;</text>
            <text x="48" y="114" fontSize="11.5" fontFamily="monospace" fill="#A5F3FC">h1 &#123; color: #1d4ed8; &#125;</text>
            <text x="48" y="132" fontSize="11.5" fontFamily="monospace" fill="#A5F3FC">p &#123; color: #334155; &#125;</text>
            <text x="38" y="150" fontSize="12" fontFamily="monospace" fill="#F472B6">&lt;/style&gt;</text>
            <text x="38" y="180" fontSize="12" fontFamily="monospace" fill="#4ADE80">&lt;h1&gt;My Smart School&lt;/h1&gt;</text>
            <text x="38" y="204" fontSize="12" fontFamily="monospace" fill="#FDE047">&lt;p&gt;Learning HTML &amp; CSS!&lt;/p&gt;</text>
            <text x="38" y="228" fontSize="12" fontFamily="monospace" fill="#93C5FD">&lt;button&gt;Start&lt;/button&gt;</text>

            {/* Arrow */}
            <text x="358" y="168" textAnchor="middle" fontSize="22" fontWeight="700" fill="#38BDF8">⇒</text>

            {/* Browser Preview */}
            <rect x="376" y="44" width="242" height="236" rx="10" fill="#FFFFFF" />
            <rect x="376" y="44" width="242" height="28" rx="10" fill="#E2E8F0" />
            <text x="497" y="62" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">
              {t(lang, '🌐 ब्राउजर Output', '🌐 Browser Output')}
            </text>
            <text x="497" y="122" textAnchor="middle" fontSize="18" fontWeight="800" fill="#1D4ED8">My Smart School</text>
            <text x="497" y="152" textAnchor="middle" fontSize="12" fill="#334155">Learning HTML &amp; CSS!</text>
            <rect x="444" y="176" width="106" height="32" rx="8" fill="#2563EB" />
            <text x="497" y="196" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">Start</text>
            <text x="497" y="252" textAnchor="middle" fontSize="10" fill="#64748B">
              {t(lang, 'ट्यागले सामग्री र CSS ले रङ/आकार दिन्छ', 'Tags build content; CSS styles it')}
            </text>
          </svg>
        );

      case 'python_code_example':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Python कोड उदाहरण', 'Python Code Example')}>
            <rect width="640" height="300" rx="16" fill="#0F172A" />
            <text x="320" y="28" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#FDE047">
              {t(lang, 'पाइथन (Python) प्रोग्राम र Console Output', 'Python Program & Console Output')}
            </text>
            {/* Editor */}
            <rect x="22" y="44" width="346" height="236" rx="10" fill="#1E293B" stroke="#3B82F6" strokeWidth="2" />
            <text x="38" y="68" fontSize="11" fontWeight="700" fill="#60A5FA">main.py</text>
            <text x="38" y="96" fontSize="12" fontFamily="monospace" fill="#94A3B8"># Variable &amp; Loop</text>
            <text x="38" y="118" fontSize="12" fontFamily="monospace" fill="#F8FAFC">name = <tspan fill="#4ADE80">"Aarav"</tspan></text>
            <text x="38" y="140" fontSize="12" fontFamily="monospace" fill="#F8FAFC">marks = <tspan fill="#FBBF24">[85, 90, 95]</tspan></text>
            <text x="38" y="164" fontSize="12" fontFamily="monospace" fill="#C084FC">print<tspan fill="#F8FAFC">(f"Hello &#123;name&#125;!")</tspan></text>
            <text x="38" y="188" fontSize="12" fontFamily="monospace" fill="#C084FC">print<tspan fill="#F8FAFC">("Total:", sum(marks))</tspan></text>
            <text x="38" y="212" fontSize="12" fontFamily="monospace" fill="#38BDF8">for <tspan fill="#F8FAFC">i in range(1, 4):</tspan></text>
            <text x="58" y="234" fontSize="12" fontFamily="monospace" fill="#C084FC">print<tspan fill="#F8FAFC">("Step", i)</tspan></text>

            {/* Console Output */}
            <rect x="388" y="44" width="230" height="236" rx="10" fill="#020617" stroke="#22C55E" strokeWidth="2" />
            <text x="404" y="68" fontSize="11" fontWeight="700" fill="#4ADE80">
              {t(lang, '▶ Console Output', '▶ Console Output')}
            </text>
            <text x="404" y="102" fontSize="12.5" fontFamily="monospace" fill="#E2E8F0">Hello Aarav!</text>
            <text x="404" y="128" fontSize="12.5" fontFamily="monospace" fill="#E2E8F0">Total: 270</text>
            <text x="404" y="154" fontSize="12.5" fontFamily="monospace" fill="#86EFAC">Step 1</text>
            <text x="404" y="178" fontSize="12.5" fontFamily="monospace" fill="#86EFAC">Step 2</text>
            <text x="404" y="202" fontSize="12.5" fontFamily="monospace" fill="#86EFAC">Step 3</text>
            <text x="503" y="254" textAnchor="middle" fontSize="10" fill="#94A3B8">
              {t(lang, 'Python ल्याबमा आफैँ चलाउनुहोस्', 'Run live in our Python Lab')}
            </text>
          </svg>
        );

      case 'cpu_architecture':
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'CPU Architecture', 'CPU Architecture')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="26" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0F172A">
              {t(lang, 'CPU आन्तरिक संरचना (Von Neumann Architecture)', 'CPU Internal Architecture (ALU, CU & Memory)')}
            </text>
            {/* Input */}
            <rect x="20" y="114" width="112" height="68" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
            <text x="76" y="144" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E3A8A">{t(lang, 'Input Unit', 'Input Unit')}</text>
            <text x="76" y="164" textAnchor="middle" fontSize="10" fill="#1D4ED8">{t(lang, 'किबोर्ड / माउस', 'Keyboard / Mouse')}</text>
            <path d="M132 148 L168 148" stroke="#2563EB" strokeWidth="3.5" />
            <polygon points="166,141 178,148 166,155" fill="#2563EB" />

            {/* CPU Container */}
            <rect x="180" y="42" width="280" height="232" rx="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
            <text x="320" y="64" textAnchor="middle" fontSize="13" fontWeight="800" fill="#92400E">
              Central Processing Unit (CPU)
            </text>
            <rect x="200" y="76" width="240" height="46" rx="8" fill="#1E293B" />
            <text x="320" y="96" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FBBF24">Control Unit (CU)</text>
            <text x="320" y="113" textAnchor="middle" fontSize="10" fill="#CBD5E1">{t(lang, 'निर्देशन नियन्त्रण र समन्वय', 'Directs & coordinates signals')}</text>

            <rect x="200" y="132" width="240" height="46" rx="8" fill="#2563EB" />
            <text x="320" y="152" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">ALU (Arithmetic Logic Unit)</text>
            <text x="320" y="169" textAnchor="middle" fontSize="10" fill="#DBEAFE">{t(lang, 'गणितीय (+, -, ×, ÷) र तार्किक कार्य', 'Math (+, -, ×, ÷) & Logic')}</text>

            <rect x="200" y="188" width="240" height="72" rx="8" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
            <text x="320" y="210" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">
              {t(lang, 'Memory (Registers + RAM + ROM)', 'Memory (Registers + RAM + ROM)')}
            </text>
            <text x="320" y="230" textAnchor="middle" fontSize="10" fill="#047857">
              {t(lang, 'तत्काल डाटा भण्डारण • Secondary Storage: SSD/HDD', 'Fast temporary data • Secondary: SSD / HDD')}
            </text>

            {/* Output */}
            <path d="M460 148 L496 148" stroke="#059669" strokeWidth="3.5" />
            <polygon points="494,141 506,148 494,155" fill="#059669" />
            <rect x="508" y="114" width="112" height="68" rx="10" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
            <text x="564" y="144" textAnchor="middle" fontSize="12" fontWeight="700" fill="#15803D">{t(lang, 'Output Unit', 'Output Unit')}</text>
            <text x="564" y="164" textAnchor="middle" fontSize="10" fill="#166534">{t(lang, 'मोनिटर / प्रिन्टर', 'Monitor / Printer')}</text>
          </svg>
        );

      case 'database_sql_cyber_ai':
      default:
        return (
          <svg viewBox="0 0 640 300" className="w-full h-auto" role="img" aria-label={t(lang, 'Database SQL, Cyber Security र AI', 'Database SQL, Cyber Security and AI')}>
            <rect width="640" height="300" rx="16" fill="#F8FAFC" />
            <text x="320" y="28" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#0F172A">
              {t(lang, 'आधुनिक प्रविधि: Database (SQL), Cyber Security र AI', 'Modern Computing: Database (SQL), Cyber Security & AI')}
            </text>
            {/* SQL DB */}
            <rect x="20" y="48" width="192" height="226" rx="12" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2" />
            <text x="116" y="72" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#1D4ED8">🗄️ Database &amp; SQL</text>
            <rect x="34" y="84" width="164" height="82" rx="6" fill="#FFFFFF" stroke="#93C5FD" />
            <rect x="34" y="84" width="164" height="22" fill="#DBEAFE" />
            <text x="64" y="99" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1E3A8A">ID (PK)</text>
            <text x="118" y="99" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1E3A8A">Name</text>
            <text x="172" y="99" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1E3A8A">Class</text>
            <text x="64" y="124" textAnchor="middle" fontSize="10" fill="#334155">101</text>
            <text x="118" y="124" textAnchor="middle" fontSize="10" fill="#334155">Sita</text>
            <text x="172" y="124" textAnchor="middle" fontSize="10" fill="#334155">10</text>
            <text x="64" y="148" textAnchor="middle" fontSize="10" fill="#334155">102</text>
            <text x="118" y="148" textAnchor="middle" fontSize="10" fill="#334155">Bikash</text>
            <text x="172" y="148" textAnchor="middle" fontSize="10" fill="#334155">10</text>
            <rect x="34" y="180" width="164" height="78" rx="6" fill="#1E293B" />
            <text x="44" y="202" fontSize="10" fontFamily="monospace" fill="#4ADE80">SELECT name</text>
            <text x="44" y="220" fontSize="10" fontFamily="monospace" fill="#38BDF8">FROM students</text>
            <text x="44" y="238" fontSize="10" fontFamily="monospace" fill="#FDE047">WHERE class = 10;</text>

            {/* Cyber Security */}
            <rect x="224" y="48" width="192" height="226" rx="12" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
            <text x="320" y="72" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#047857">🛡️ Cyber Security</text>
            <circle cx="320" cy="126" r="34" fill="#D1FAE5" stroke="#059669" strokeWidth="3" />
            <text x="320" y="136" textAnchor="middle" fontSize="28">🔒</text>
            <text x="320" y="184" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">{t(lang, '• बलियो Password + 2FA', '• Strong Password + 2FA')}</text>
            <text x="320" y="206" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">{t(lang, '• Phishing बाट सावधान', '• Avoid Phishing Links')}</text>
            <text x="320" y="228" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">{t(lang, '• Encryption र Backup', '• Encryption & Backup')}</text>
            <text x="320" y="250" textAnchor="middle" fontSize="10" fill="#047857">{t(lang, 'सुरक्षित डिजिटल नागरिकता', 'Safe Digital Citizenship')}</text>

            {/* AI Basics */}
            <rect x="428" y="48" width="192" height="226" rx="12" fill="#F5F3FF" stroke="#8B5CF6" strokeWidth="2" />
            <text x="524" y="72" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#6D28D9">🤖 AI Basics</text>
            <rect x="454" y="88" width="140" height="32" rx="8" fill="#DDD6FE" />
            <text x="524" y="108" textAnchor="middle" fontSize="11" fontWeight="700" fill="#4C1D95">{t(lang, '१. डाटा (Data)', '1. Training Data')}</text>
            <text x="524" y="136" textAnchor="middle" fontSize="14" fill="#7C3AED">↓</text>
            <rect x="454" y="144" width="140" height="32" rx="8" fill="#C4B5FD" />
            <text x="524" y="164" textAnchor="middle" fontSize="11" fontWeight="700" fill="#4C1D95">{t(lang, '२. Pattern सिकाइ', '2. Machine Learning')}</text>
            <text x="524" y="192" textAnchor="middle" fontSize="14" fill="#7C3AED">↓</text>
            <rect x="454" y="200" width="140" height="36" rx="8" fill="#7C3AED" />
            <text x="524" y="222" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">{t(lang, '३. स्मार्ट निर्णय / उत्तर', '3. Smart Prediction')}</text>
            <text x="524" y="256" textAnchor="middle" fontSize="10" fill="#5B21B6">{t(lang, 'जिम्मेवार र नैतिक AI प्रयोग', 'Responsible & Ethical AI')}</text>
          </svg>
        );
    }
  };

  return (
    <figure
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden ${
        compact ? 'p-2' : 'p-3 sm:p-4'
      }`}
    >
      <div className="w-full overflow-hidden rounded-xl">{renderSvg()}</div>
      {caption && (
        <figcaption className="mt-2.5 text-center text-xs sm:text-sm font-medium text-slate-600">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
