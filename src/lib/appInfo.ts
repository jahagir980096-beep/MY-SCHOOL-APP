export interface AppMainFeatureItem {
  number: number;
  title: string;
  description: string;
}

declare global {
  const __APP_VERSION__: string;
  const __APP_BUILD_NUMBER__: string;
  const __APP_GITHUB_REPO__: string;
}

const injectedVersion =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.1.10';

const injectedBuildNumber =
  typeof __APP_BUILD_NUMBER__ !== 'undefined' && __APP_BUILD_NUMBER__
    ? __APP_BUILD_NUMBER__
    : '2083.100';

export const APP_INFO = {
  appName: 'MY SMART SCHOOL',
  edition: 'नेपाल पाठ्यक्रम · व्यक्तिगत विद्यार्थी अध्ययन संस्करण (कक्षा १–कक्षा १०)',
  developerCredit: 'Created by Developer Jahagir',
  developerName: 'Jahagir',
  developerContact: '+977 9800961009',
  developerPhoneHref: 'tel:+9779800961009',
  version: injectedVersion,
  buildNumber: injectedBuildNumber,
  aboutDescription:
    'MY SMART SCHOOL बालबालिकाको व्यक्तिगत अध्ययनका लागि बनाइएको एउटा Learning Application हो। यसको मद्दतले विद्यार्थीहरूले आफ्ना किताबहरू पढ्न, लेख्ने अभ्यास गर्न, प्रश्नहरूको उत्तर दिन, गृहकार्य गर्न र आफ्नो पढाइको प्रगति हेर्न सक्छन्। अभिभावकले आवश्यकता अनुसार कक्षा १ देखि कक्षा १० सम्म अलग-अलग कक्षा, विषय, किताब र PDF-to-Text Digital Books थपेर सुरक्षित रूपमा व्यवस्थापन गर्न सक्नुहुन्छ।',
} as const;

export const APP_MAIN_FEATURES: readonly AppMainFeatureItem[] = [
  {
    number: 1,
    title: 'My Books',
    description: 'आफ्ना किताबहरू पढ्ने, Digital Text View मा बुझ्ने र विषयअनुसार व्यवस्थित राख्ने।',
  },
  {
    number: 2,
    title: 'PDF Library',
    description: 'Single & Multiple PDF Upload, नेपाली Preeti-to-Unicode सहयोग, Original PDF View, Zoom, Search, Download र Print।',
  },
  {
    number: 3,
    title: 'Digital Teacher',
    description: 'नेपाली र अङ्ग्रेजीमा पढाइ सहायता, प्रश्न-उत्तर र स्पष्ट Voice Support।',
  },
  {
    number: 4,
    title: 'Writing Canvas',
    description: 'मोबाइल र कम्प्युटरमा अक्षर र अङ्क लेख्ने तथा अभ्यास गर्ने सुविधा।',
  },
  {
    number: 5,
    title: 'Study Notes',
    description: 'आफ्ना नोटहरू बनाउने, हेर्ने र सुरक्षित राख्ने।',
  },
  {
    number: 6,
    title: 'Question & Answer',
    description: 'किताबका पाठहरूबाट Parent-Approved Q&A, दोहोर्याइ (Revision) र अभ्यास।',
  },
  {
    number: 7,
    title: 'Homework Practice',
    description: 'पाठअनुसार गृहकार्य (Homework) र नियमित अभ्यास गर्ने।',
  },
  {
    number: 8,
    title: 'Quiz & Test',
    description: 'MCQ, True/False र Chapter Quiz बाट आफ्नो सिकाइको स्तर जाँच्ने।',
  },
  {
    number: 9,
    title: 'My Progress',
    description: 'प्रत्येक कक्षा (कक्षा १ देखि कक्षा १० सम्म) को छुट्टाछुट्टै पढाइ प्रगति र इतिहास हेर्ने।',
  },
  {
    number: 10,
    title: 'My Stars',
    description: 'पढाइका उपलब्धिहरू र प्रोत्साहन ताराहरू हेर्ने।',
  },
  {
    number: 11,
    title: 'Parent Dashboard',
    description: 'Parent Control Center: Classes, Subjects, Books, Q&A Approval, Security र Settings व्यवस्थापन।',
  },
  {
    number: 12,
    title: 'Nepali Calendar',
    description: 'विक्रम संवत (BS) र AD पात्रो।',
  },
  {
    number: 13,
    title: 'Offline Learning',
    description: 'इन्टरनेटबिना नै किताब, नोट र Offline Queue सहित अध्ययन सुविधाहरूको प्रयोग।',
  },
  {
    number: 14,
    title: 'Backup & Restore',
    description: 'Parent Verification सहित सबै Classes, Books र PDF हरूको सुरक्षित Backup र Restore।',
  },
  {
    number: 15,
    title: 'Parent Password Security',
    description: 'बलियो Parent Password, Security Question / Recovery Code र सहज Child Mode को सुरक्षित व्यवस्था।',
  },
  {
    number: 16,
    title: 'Offline Updates',
    description: 'Parent Password Verification सहित ZIP र Windows EXE Update को सुविधा।',
  },
  {
    number: 17,
    title: 'नेपाली कक्षा प्रणाली (कक्षा १–कक्षा १०)',
    description: 'कक्षा १ देखि कक्षा १० सम्म अलग-अलग कक्षा, विषय, किताब, पूर्ण कम्प्युटर पाठ्यक्रम (१०० अध्याय, ११ ल्याब, Typing Master) र सुरक्षित Archive व्यवस्थापन।',
  },
  {
    number: 18,
    title: 'PDF-to-Text Smart Books',
    description: 'नेपाली र अङ्ग्रेजी PDF लाई सफा Digital Text, Chapters, OCR र मूल चित्रसहित Smart Book मा बदल्ने।',
  },
  {
    number: 19,
    title: 'अम्मा पारा (३०औँ पारा · Offline)',
    description: 'सूरह अन-नबा (७८) देखि सूरह अन-नास (११४) सम्म सम्पूर्ण ३७ सूरह (५६४ आयत) प्रामाणिक अरबी तश्कील र नेपाली अनुवादसहित।',
  },
];
