# MY SMART SCHOOL — 100% Offline Windows Desktop Edition

एक **100% ऑफलाइन (Offline-Only)** डिजिटल टेक्स्टबुक लाइब्रेरी और स्टडी स्टूडियो जिसे बिना इंटरनेट, बिना Firebase और बिना किसी क्लाउड API के किसी भी Windows कंप्यूटर पर `.exe` के रूप में चलाया जा सकता है।

## मुख्य विशेषताएँ (100% Offline)
- **शून्य इंटरनेट / Zero Cloud**: कोई Firebase, कोई Google Login, कोई Gemini API या बाहरी CDN नहीं। Electron स्तर पर सभी `http://` और `https://` अनुरोध भी ब्लॉक रहते हैं।
- **लोकल डेटाबेस (IndexedDB)**: सभी PDF किताबें, चैप्टर, बुकमार्क, हाइलाइट, होमवर्क, टेस्ट स्कोर और अकाउंट इस कंप्यूटर पर लोकल सेव होते हैं।
- **Parent / Admin और Student लॉगिन**: लोकल PIN लॉगिन और पहली बार सेटअप।
- **ऑफलाइन AI टीचर (BM25 + Multilingual Engine)**: अपलोड की गई किताबों से सीधे पेज और चैप्टर रेफ़रेंस के साथ English, Nepali और Hindi में उत्तर, सारांश, शॉर्ट नोट्स और परीक्षा प्रश्न।
- **डिजिटल PDF रीडर**: ज़ूम, फुल-स्क्रीन (`F11`), बुकमार्क, हाइलाइट, आखिरी पढ़े गए पेज से Resume, Reflow Text Reader, स्कैन किए गए पेजों के लिए मैन्युअल टेक्स्ट एडिटर, और ऑफलाइन Read Aloud।
- **लोकल बैकअप और रीस्टोर**: एक क्लिक में पूरा डेटा (और PDF किताबें) `.json` फाइल में बैकअप लें और किसी भी कंप्यूटर पर रीस्टोर करें।

---

## Windows `.exe` कैसे बनाएं (How to Build Offline `.exe`)

1. अपने Windows कंप्यूटर में **Node.js (LTS)** इंस्टॉल करें।
2. इस प्रोजेक्ट फोल्डर को डाउनलोड/एक्सट्रैक्ट करें।
3. फोल्डर में मौजूद **`BUILD_OFFLINE_EXE.bat`** फाइल पर डबल-क्लिक करें (या टर्मिनल में नीचे के कमांड चलाएं):

```bash
npm install
npm run build:exe
```

4. बिल्ड पूरा होने के बाद `release\MY-SMART-SCHOOL-Setup-<version>.exe` branded Windows installer बनेगा (Desktop और Start Menu shortcuts सहित)।

एक बार `.exe` बन जाने के बाद इसे किसी भी ऑफलाइन Windows कंप्यूटर में कॉपी करके बिना इंटरनेट के चलाया जा सकता है।

## APK और EXE के स्वचालित अपडेट

`main` branch पर हर push के बाद GitHub Actions अपने-आप Android APK और Windows installer बनाकर GitHub Releases में प्रकाशित करता है। APK का download नाम `MY-SMART-SCHOOL.apk` है; हर build की version और Release tag unique run number रखती है। किसी tagged `v*` release को push करने पर भी दोनों installers बनते हैं।
