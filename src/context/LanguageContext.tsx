import React, { createContext, useContext, useEffect, useState } from 'react';

export type SiteLanguageCode =
  | 'en'
  | 'hi'
  | 'bn'
  | 'ta'
  | 'te'
  | 'mr'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa';

export interface SiteLanguageOption {
  code: SiteLanguageCode;
  nativeLabel: string;
  englishLabel: string;
  bcp47: string;
}

export const SITE_LANGUAGES: SiteLanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', bcp47: 'en-IN' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', bcp47: 'hi-IN' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', bcp47: 'bn-IN' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', bcp47: 'ta-IN' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', bcp47: 'te-IN' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi', bcp47: 'mr-IN' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati', bcp47: 'gu-IN' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada', bcp47: 'kn-IN' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam', bcp47: 'ml-IN' },
  { code: 'pa', nativeLabel: 'ਪੰਜਾਬੀ', englishLabel: 'Punjabi', bcp47: 'pa-IN' }
];

const STORAGE_KEY = 'culturelens_site_lang_v1';

const TRANSLATIONS: Record<SiteLanguageCode, Record<string, string>> = {
  en: {
    'nav.diary': 'Diary',
    'nav.atlas': 'Atlas',
    'nav.calendar': 'Calendar',
    'nav.contribute': 'Contribute',
    'nav.signIn': 'Sign In',
    'nav.fieldGuide': 'Field Guide',
    'nav.journalSub': 'FIELD JOURNAL · VOL. IV',
    'hero.headlineStart': 'Every tradition has a',
    'hero.headlineHighlight': 'living story.',
    'hero.lead': 'Discover India’s regional festivals, sacred groves, and oral histories — preserved with local communities.',
    'hero.quote': '“Verified with temple custodians, oral historians & regional almanacs.”',
    'hero.searchPlaceholder': 'Search field notes by ritual, state, or Indic script (e.g. बिहू, Theyyam)...',
    'hero.indexSearch': 'Index Search ↗',
    'hero.openMap': 'Open Cartographic Map',
    'hero.almanacBtn': 'Ritu & Festival Almanac',
    'hero.contributeBtn': 'Contribute a Field Note',
    'hero.recentHeading': 'Recent Field Entries by Region',
    'hero.almanacHeading': 'Field Almanac & Festival Themes',
    'cat.all': 'All',
    'cat.harvest': 'Harvest',
    'cat.sacred_grove': 'Nature',
    'cat.folk_dance': 'Folk Dance',
    'cat.lunar_tithi': 'Temple',
    'cat.desert_craft': 'Craft Fairs',
    'atlas.kicker': 'THE CULTURAL ATLAS · HAVERSINE & GEOHASH INDEX',
    'atlas.title': 'Interactive Heritage Map',
    'atlas.nearMe': 'Near Me',
    'calendar.title': 'Cultural Calendar',
    'calendar.subtitle': 'India’s regional celebrations by Ritu season & lunar phase',
    'contribute.title': 'Share & Preserve Living Heritage',
    'contribute.subtitle': 'Record oral histories, upload festival photographs, and browse local written chronicles',
    'contribute.addTab': 'Add Contribution',
    'contribute.contributorsTab': 'Contributors',
    'contribute.formatVoice': 'Voice Story',
    'contribute.formatPhoto': 'Photograph',
    'contribute.formatChronicle': 'Written Chronicle'
  },
  hi: {
    'nav.diary': 'डायरी',
    'nav.atlas': 'मानचित्र',
    'nav.calendar': 'पंचांग',
    'nav.contribute': 'योगदान',
    'nav.signIn': 'साइन इन',
    'nav.fieldGuide': 'मार्गदर्शिका',
    'nav.journalSub': 'सांस्कृतिक पत्रिका · खंड IV',
    'hero.headlineStart': 'हर परंपरा की अपनी एक',
    'hero.headlineHighlight': 'जीवंत कथा है।',
    'hero.lead': 'भारत के क्षेत्रीय उत्सवों, पवित्र उपवनों और मौखिक इतिहास की खोज करें — स्थानीय समुदायों के साथ संरक्षित।',
    'hero.quote': '“मंदिर संरक्षकों, मौखिक इतिहासकारों और क्षेत्रीय पंचांगों द्वारा प्रमाणित।”',
    'hero.searchPlaceholder': 'रीति, राज्य या पर्व से खोजें (जैसे बिहू, दुर्गा पूजा, थेय्यम)...',
    'hero.indexSearch': 'खोज सूचकांक ↗',
    'hero.openMap': 'सांस्कृतिक मानचित्र खोलें',
    'hero.almanacBtn': 'ऋतु और उत्सव पंचांग',
    'hero.contributeBtn': 'लोक कथा जोड़ें',
    'hero.recentHeading': 'क्षेत्र के अनुसार हालिया प्रविष्टियाँ',
    'hero.almanacHeading': 'क्षेत्रीय पंचांग और उत्सव विषय',
    'cat.all': 'सभी',
    'cat.harvest': 'फसल उत्सव',
    'cat.sacred_grove': 'प्रकृति',
    'cat.folk_dance': 'लोक नृत्य',
    'cat.lunar_tithi': 'मंदिर तिथि',
    'cat.desert_craft': 'शिल्प मेले',
    'atlas.kicker': 'सांस्कृतिक एटलस · दूरी और जियोहैश सूचकांक',
    'atlas.title': 'इंटरैक्टिव विरासत मानचित्र',
    'atlas.nearMe': 'मेरे पास',
    'calendar.title': 'सांस्कृतिक कैलेंडर',
    'calendar.subtitle': 'ऋतु चक्र और चंद्र तिथि के अनुसार भारतीय क्षेत्रीय उत्सव',
    'contribute.title': 'जीवंत विरासत साझा करें और सहेजें',
    'contribute.subtitle': 'लोक कथाएँ रिकॉर्ड करें, उत्सव की तस्वीरें जोड़ें और लिखित इतिहास देखें',
    'contribute.addTab': 'योगदान जोड़ें',
    'contribute.contributorsTab': 'योगदानकर्ता',
    'contribute.formatVoice': 'ध्वनि कथा',
    'contribute.formatPhoto': 'फ़ोटोग्राफ़',
    'contribute.formatChronicle': 'लिखित वृत्तांत'
  },
  bn: {
    'nav.diary': 'ডায়েরি',
    'nav.atlas': 'মানচিত্র',
    'nav.calendar': 'পঞ্জিকা',
    'nav.contribute': 'অবদান',
    'nav.signIn': 'সাইন ইন',
    'nav.fieldGuide': 'গাইড',
    'nav.journalSub': 'সাংস্কৃতিক সাময়িকী · খণ্ড IV',
    'hero.headlineStart': 'প্রতিটি ঐতিহ্যেরই রয়েছে এক',
    'hero.headlineHighlight': 'জীবন্ত গল্প।',
    'hero.lead': 'ভারতের আঞ্চলিক উৎসব, পবিত্র বনভূমি এবং মৌখিক ইতিহাস আবিষ্কার করুন — স্থানীয় সম্প্রদায়ের সাথে সংরক্ষিত।',
    'hero.quote': '“মন্দিরের সেবাইত, লোককথাবিদ ও আঞ্চলিক পঞ্জিকা দ্বারা যাচাইকৃত।”',
    'hero.searchPlaceholder': 'উৎসব, রাজ্য বা ঐতিহ্য খুঁজুন (যেমন দুর্গা পূজা, বিহু)...',
    'hero.indexSearch': 'অনুসন্ধান ↗',
    'hero.openMap': 'মানচিত্র দেখুন',
    'hero.almanacBtn': 'ঋতু ও উৎসব পঞ্জিকা',
    'hero.contributeBtn': 'গল্প যোগ করুন',
    'hero.recentHeading': 'অঞ্চলভিত্তিক সাম্প্রতিক নথি',
    'hero.almanacHeading': 'উৎসব পঞ্জিকা ও বিষয়বস্তু',
    'cat.all': 'সব',
    'cat.harvest': 'নবান্ন',
    'cat.sacred_grove': 'প্রকৃতি',
    'cat.folk_dance': 'লোকনৃত্য',
    'cat.lunar_tithi': 'মন্দির তিথি',
    'cat.desert_craft': 'শিল্প মেলা',
    'atlas.kicker': 'সাংস্কৃতিক মানচিত্র · জিওহ্যাশ সূচক',
    'atlas.title': 'ঐতিহ্য মানচিত্র',
    'atlas.nearMe': 'আমার কাছে',
    'calendar.title': 'সাংস্কৃতিক পঞ্জিকা',
    'calendar.subtitle': 'ঋতু ও চন্দ্র তিথি অনুযায়ী ভারতের আঞ্চলিক উৎসব',
    'contribute.title': 'জীবন্ত ঐতিহ্য সংরক্ষণ করুন',
    'contribute.subtitle': 'লোককথা রেকর্ড করুন, ছবি আপলোড করুন এবং লিখিত ইতিহাস সংরক্ষণ করুন',
    'contribute.addTab': 'অবদান রাখুন',
    'contribute.contributorsTab': 'অবদানকারী',
    'contribute.formatVoice': 'অডিও গল্প',
    'contribute.formatPhoto': 'আলোকচিত্র',
    'contribute.formatChronicle': 'লিখিত বিবরণ'
  },
  ta: {
    'nav.diary': 'நாட்குறிப்பு',
    'nav.atlas': 'வரைபடம்',
    'nav.calendar': 'நாட்காட்டி',
    'nav.contribute': 'பங்களி',
    'nav.signIn': 'உள்நுழைக',
    'nav.fieldGuide': 'வழிகாட்டி',
    'nav.journalSub': 'பண்பாட்டு இதழ் · தொகுதி IV',
    'hero.headlineStart': 'ஒவ்வொரு மரபிற்கும் ஒரு',
    'hero.headlineHighlight': 'உயிர்ப்பான கதை உண்டு.',
    'hero.lead': 'இந்தியாவின் வட்டாரத் திருவிழாக்கள், புனிதத் தோப்புகள் மற்றும் வாய்மொழி வரலாற்றைக் கண்டறியுங்கள்.',
    'hero.quote': '“கோவில் காப்பாளர்கள் மற்றும் உள்ளூர் வரலாற்றாசிரியர்களால் சரிபார்க்கப்பட்டது.”',
    'hero.searchPlaceholder': 'திருவிழா, மாநிலம் மூலம் தேடுங்கள் (எ.கா. பொங்கல், தெய்யம்)...',
    'hero.indexSearch': 'தேடுக ↗',
    'hero.openMap': 'வரைபடத்தைத் திறக்கவும்',
    'hero.almanacBtn': 'திருவிழா நாட்காட்டி',
    'hero.contributeBtn': 'கதையைப் பகிரவும்',
    'hero.recentHeading': 'வட்டாரப் பதிவுகள்',
    'hero.almanacHeading': 'பருவகாலத் திருவிழா கருப்பொருள்கள்',
    'cat.all': 'அனைத்தும்',
    'cat.harvest': 'அறுவடை',
    'cat.sacred_grove': 'இயற்கை',
    'cat.folk_dance': 'நாட்டுப்புற நடனம்',
    'cat.lunar_tithi': 'கோவில் திதி',
    'cat.desert_craft': 'கைவினைத் திருவிழா',
    'atlas.kicker': 'பண்பாட்டு வரைபடம் · புவியியல் குறியீடு',
    'atlas.title': 'மரபு வரைபடம்',
    'atlas.nearMe': 'என் அருகில்',
    'calendar.title': 'பண்பாட்டு நாட்காட்டி',
    'calendar.subtitle': 'பருவம் மற்றும் நிலவு திதி அடிப்படையில் இந்தியத் திருவிழாக்கள்',
    'contribute.title': 'வாழும் மரபைப் பாதுகாப்போம்',
    'contribute.subtitle': 'வாய்மொழிக் கதைகளைப் பதிவு செய்யுங்கள், புகைப்படங்களைச் சேருங்கள்',
    'contribute.addTab': 'பங்களிப்பு சேர்க்க',
    'contribute.contributorsTab': 'பங்களிப்பாளர்கள்',
    'contribute.formatVoice': 'குரல் பதிவு',
    'contribute.formatPhoto': 'புகைப்படம்',
    'contribute.formatChronicle': 'எழுத்து வரலாறு'
  },
  te: {
    'nav.diary': 'డైరీ',
    'nav.atlas': 'అట్లాస్',
    'nav.calendar': 'క్యాలెండర్',
    'nav.contribute': 'సహకరించండి',
    'nav.signIn': 'సైన్ ఇన్',
    'nav.fieldGuide': 'గైడ్',
    'nav.journalSub': 'సాంస్కృతిక పత్రిక · IV',
    'hero.headlineStart': 'ప్రతి సంప్రదాయానికి ఒక',
    'hero.headlineHighlight': 'సజీవ కథ ఉంది.',
    'hero.lead': 'భారతదేశ ప్రాంతీయ పండుగలు, పవిత్ర వనాలు మరియు మౌఖిక చరిత్రను అన్వేషించండి.',
    'hero.quote': '“స్థానిక చరిత్రకారులు మరియు పంచాంగకర్తలచే ధృవీకరించబడింది.”',
    'hero.searchPlaceholder': 'పండుగ లేదా ప్రాంతం ద్వారా వెతకండి...',
    'hero.indexSearch': 'వెతకండి ↗',
    'hero.openMap': 'మ్యాప్ చూడండి',
    'hero.almanacBtn': 'పండుగల పంచాంగం',
    'hero.contributeBtn': 'కథను పంచుకోండి',
    'hero.recentHeading': 'ప్రాంతాల వారీగా కథనాలు',
    'hero.almanacHeading': 'పండుగ అంశాలు',
    'cat.all': 'అన్నీ',
    'cat.harvest': 'పంట పండుగలు',
    'cat.sacred_grove': 'ప్రకృతి',
    'cat.folk_dance': 'జానపద నృత్యం',
    'cat.lunar_tithi': 'ఆలయ తిథి',
    'cat.desert_craft': 'హస్తకళా మేళా',
    'atlas.kicker': 'సాంస్కృతిక అట్లాస్ · భౌగోళిక సూచిక',
    'atlas.title': 'వారసత్వ మ్యాప్',
    'atlas.nearMe': 'నా సమీపంలో',
    'calendar.title': 'సాంస్కృతిక క్యాలెండర్',
    'calendar.subtitle': 'ఋతువు మరియు తిథి ఆధారంగా భారతీయ వేడుకలు',
    'contribute.title': 'సజీవ వారసత్వాన్ని భద్రపరచండి',
    'contribute.subtitle': 'కథలను రికార్డ్ చేయండి, ఫోటోలను మరియు రచనలను జోడించండి',
    'contribute.addTab': 'కథనం జోడించండి',
    'contribute.contributorsTab': 'సహకారులు',
    'contribute.formatVoice': 'వాయిస్ కథ',
    'contribute.formatPhoto': 'ఫోటోగ్రాఫ్',
    'contribute.formatChronicle': 'లిఖిత చరిత్ర'
  },
  mr: {
    'nav.diary': 'दैनंदिनी',
    'nav.atlas': 'नकाशा',
    'nav.calendar': 'दिनदर्शिका',
    'nav.contribute': 'सहभाग',
    'nav.signIn': 'साइन इन',
    'nav.fieldGuide': 'मार्गदर्शक',
    'nav.journalSub': 'सांस्कृतिक दैनंदिनी · IV',
    'hero.headlineStart': 'प्रत्येक परंपरेची एक',
    'hero.headlineHighlight': 'जिवंत गोष्ट असते.',
    'hero.lead': 'भारतातील प्रादेशिक सण, देवराया आणि मौखिक इतिहास स्थानिक समुदायांसह जाणून घ्या.',
    'hero.quote': '“मंदिर विश्वस्त आणि लोकइतिहासकारांकडून प्रमाणित.”',
    'hero.searchPlaceholder': 'सण, राज्य किंवा परंपरा शोधा...',
    'hero.indexSearch': 'शोधा ↗',
    'hero.openMap': 'नकाशा उघडा',
    'hero.almanacBtn': 'ऋतू व सण पंचांग',
    'hero.contributeBtn': 'लोककथा नोंदवा',
    'hero.recentHeading': 'विभागानुसार अलीकडील नोंदी',
    'hero.almanacHeading': 'सण विषय आणि पंचांग',
    'cat.all': 'सर्व',
    'cat.harvest': 'कापणी',
    'cat.sacred_grove': 'निसर्ग',
    'cat.folk_dance': 'लोकनृत्य',
    'cat.lunar_tithi': 'मंदिर तिथी',
    'cat.desert_craft': 'हस्तकला जत्रा',
    'atlas.kicker': 'सांस्कृतिक नकाशा · भौगोलिक निर्देशांक',
    'atlas.title': 'वारसा नकाशा',
    'atlas.nearMe': 'माझ्या जवळ',
    'calendar.title': 'सांस्कृतिक दिनदर्शिका',
    'calendar.subtitle': 'ऋतू आणि तिथीनुसार भारतीय प्रादेशिक सण',
    'contribute.title': 'जिवंत वारसा जतन करा',
    'contribute.subtitle': 'लोककथा ध्वनीमुद्रित करा, छायाचित्रे जोडा आणि लेखन जतन करा',
    'contribute.addTab': 'नोंद जोडा',
    'contribute.contributorsTab': 'सहकारी',
    'contribute.formatVoice': 'ध्वनी कथा',
    'contribute.formatPhoto': 'छायाचित्र',
    'contribute.formatChronicle': 'लिखित इतिहास'
  },
  gu: {
    'nav.diary': 'ડાયરી',
    'nav.atlas': 'નકશો',
    'nav.calendar': 'કેલેન્ડર',
    'nav.contribute': 'યોગદાન',
    'nav.signIn': 'સાઇન ઇન',
    'nav.fieldGuide': 'માર્ગદર્શિકા',
    'nav.journalSub': 'સાંસ્કૃતિક નોંધપોથી · IV',
    'hero.headlineStart': 'દરેક પરંપરાની પોતાની એક',
    'hero.headlineHighlight': 'જીવંત કથા છે.',
    'hero.lead': 'ભારતના પ્રાદેશિક ઉત્સવો, પવિત્ર વનો અને મૌખિક ઇતિહાસને સ્થાનિક સમુદાયો સાથે જાણો.',
    'hero.quote': '“લોકઇતિહાસકારો અને પ્રાદેશિક પંચાંગ દ્વારા પ્રમાણિત.”',
    'hero.searchPlaceholder': 'ઉત્સવ અથવા રાજ્ય દ્વારા શોધો (દા.ત. રણ ઉત્સવ)...',
    'hero.indexSearch': 'શોધો ↗',
    'hero.openMap': 'નકશો ખોલો',
    'hero.almanacBtn': 'ઋતુ અને ઉત્સવ પંચાંગ',
    'hero.contributeBtn': 'લોકકથા ઉમેરો',
    'hero.recentHeading': 'પ્રદેશ મુજબ તાજેતરની નોંધો',
    'hero.almanacHeading': 'ઉત્સવ વિષયો',
    'cat.all': 'બધા',
    'cat.harvest': 'લણણી',
    'cat.sacred_grove': 'પ્રકૃતિ',
    'cat.folk_dance': 'લોકનૃત્ય',
    'cat.lunar_tithi': 'મંદિર તિથિ',
    'cat.desert_craft': 'હસ્તકલા મેળો',
    'atlas.kicker': 'સાંસ્કૃતિક નકશો · જીઓહેશ ઇન્ડેક્સ',
    'atlas.title': 'વારસાગત નકશો',
    'atlas.nearMe': 'મારી નજીક',
    'calendar.title': 'સાંસ્કૃતિક કેલેન્ડર',
    'calendar.subtitle': 'ઋતુ અને તિથિ અનુસાર ભારતીય ઉત્સવો',
    'contribute.title': 'જીવંત વારસો સાચવો',
    'contribute.subtitle': 'વાર્તાઓ રેકોર્ડ કરો, ફોટા અને લેખો ઉમેરો',
    'contribute.addTab': 'યોગદાન ઉમેરો',
    'contribute.contributorsTab': 'યોગદાનકર્તાઓ',
    'contribute.formatVoice': 'અવાજ વાર્તા',
    'contribute.formatPhoto': 'ફોટોગ્રાફ',
    'contribute.formatChronicle': 'લેખિત ઇતિહાસ'
  },
  kn: {
    'nav.diary': 'ದಿನಚರಿ',
    'nav.atlas': 'ನಕ್ಷೆ',
    'nav.calendar': 'ಪಂಚಾಂಗ',
    'nav.contribute': 'ಕೊಡುಗೆ',
    'nav.signIn': 'ಸೈನ್ ಇನ್',
    'nav.fieldGuide': 'ಮಾರ್ಗದರ್ಶಿ',
    'nav.journalSub': 'ಸಾಂಸ್ಕೃತಿಕ ದಿನಚರಿ · IV',
    'hero.headlineStart': 'ಪ್ರತಿಯೊಂದು ಸಂಪ್ರದಾಯಕ್ಕೂ ಒಂದು',
    'hero.headlineHighlight': 'ಜೀವಂತ ಕಥೆ ಇದೆ.',
    'hero.lead': 'ಭಾರತದ ಪ್ರಾದೇಶಿಕ ಉತ್ಸವಗಳು, ಪವಿತ್ರ ವನಗಳು ಮತ್ತು ಮೌಖಿಕ ಇತಿಹಾಸವನ್ನು ಅನ್ವೇಷಿಸಿ.',
    'hero.quote': '“ಸ್ಥಳೀಯ ಇತಿಹಾಸಕಾರರು ಮತ್ತು ಪಂಚಾಂಗಗಳಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿದೆ.”',
    'hero.searchPlaceholder': 'ಹಬ್ಬ ಅಥವಾ ರಾಜ್ಯದಿಂದ ಹುಡುಕಿ...',
    'hero.indexSearch': 'ಹುಡುಕಿ ↗',
    'hero.openMap': 'ನಕ್ಷೆ ತೆರೆಯಿರಿ',
    'hero.almanacBtn': 'ಉತ್ಸವ ಪಂಚಾಂಗ',
    'hero.contributeBtn': 'ಕಥೆ ಸೇರಿಸಿ',
    'hero.recentHeading': 'ಪ್ರಾದೇಶಿಕ ದಾಖಲೆಗಳು',
    'hero.almanacHeading': 'ಉತ್ಸವದ ವಿಷಯಗಳು',
    'cat.all': 'ಎಲ್ಲಾ',
    'cat.harvest': 'ಸುಗ್ಗಿ',
    'cat.sacred_grove': 'ಪ್ರಕೃತಿ',
    'cat.folk_dance': 'ಜಾನಪದ ನೃತ್ಯ',
    'cat.lunar_tithi': 'ದೇವಾಲಯ ತಿಥಿ',
    'cat.desert_craft': 'ಕರಕುಶಲ ಮೇಳ',
    'atlas.kicker': 'ಸಾಂಸ್ಕೃತಿಕ ನಕ್ಷೆ · ಭೌಗೋಳಿಕ ಸೂಚ್ಯಂಕ',
    'atlas.title': 'ಪರಂಪರೆ ನಕ್ಷೆ',
    'atlas.nearMe': 'ನನ್ನ ಹತ್ತಿರ',
    'calendar.title': 'ಸಾಂಸ್ಕೃತಿಕ ಪಂಚಾಂಗ',
    'calendar.subtitle': 'ಋತು ಮತ್ತು ತಿಥಿ ಆಧಾರಿತ ಭಾರತೀಯ ಹಬ್ಬಗಳು',
    'contribute.title': 'ಜೀವಂತ ಪರಂಪರೆಯನ್ನು ಸಂರಕ್ಷಿಸಿ',
    'contribute.subtitle': 'ಕಥೆಗಳನ್ನು ಧ್ವನಿಮುದ್ರಿಸಿ, ಫೋಟೋ ಮತ್ತು ಲೇಖನಗಳನ್ನು ಸೇರಿಸಿ',
    'contribute.addTab': 'ಕೊಡುಗೆ ಸೇರಿಸಿ',
    'contribute.contributorsTab': 'ಕೊಡುಗೆದಾರರು',
    'contribute.formatVoice': 'ಧ್ವನಿ ಕಥೆ',
    'contribute.formatPhoto': 'ಛಾಯಾಚಿತ್ರ',
    'contribute.formatChronicle': 'ಲಿಖಿತ ದಾಖಲೆ'
  },
  ml: {
    'nav.diary': 'ഡയറി',
    'nav.atlas': 'ഭൂപടം',
    'nav.calendar': 'കലണ്ടർ',
    'nav.contribute': 'പങ്കുവയ്ക്കുക',
    'nav.signIn': 'സൈൻ ഇൻ',
    'nav.fieldGuide': 'വഴികാട്ടി',
    'nav.journalSub': 'സാംസ്കാരിക ജേർണൽ · IV',
    'hero.headlineStart': 'ഓരോ പാരമ്പര്യത്തിനും ഒരു',
    'hero.headlineHighlight': 'ജീവിക്കുന്ന കഥയുണ്ട്.',
    'hero.lead': 'ഇന്ത്യയിലെ പ്രാദേശിക ഉത്സവങ്ങളും കാവുകളും വാമൊഴി ചരിത്രങ്ങളും അടുത്തറിയൂ.',
    'hero.quote': '“പ്രാദേശിക ചരിത്രകാരന്മാരും കലാകാരന്മാരും സാക്ഷ്യപ്പെടുത്തിയത്.”',
    'hero.searchPlaceholder': 'ഉത്സവം അല്ലെങ്കിൽ സംസ്ഥാനം തിരയുക (ഉദാ. തെയ്യം, ഓണം)...',
    'hero.indexSearch': 'തിരയുക ↗',
    'hero.openMap': 'ഭൂപടം തുറക്കുക',
    'hero.almanacBtn': 'ഉത്സവ കലണ്ടർ',
    'hero.contributeBtn': 'കഥ ചേർക്കുക',
    'hero.recentHeading': 'പ്രാദേശിക കുറിപ്പുകൾ',
    'hero.almanacHeading': 'ഉത്സവ വിഷയങ്ങൾ',
    'cat.all': 'എല്ലാം',
    'cat.harvest': 'വിളവെടുപ്പ്',
    'cat.sacred_grove': 'പ്രകൃതി',
    'cat.folk_dance': 'നാടോടി നൃത്തം',
    'cat.lunar_tithi': 'ക്ഷേത്ര തിഥി',
    'cat.desert_craft': 'കൈത്തൊഴിൽ മേള',
    'atlas.kicker': 'സാംസ്കാരിക ഭൂപടം · ജിയോഹാഷ് സൂചിക',
    'atlas.title': 'പൈതൃക ഭൂപടം',
    'atlas.nearMe': 'എന്റെ അടുത്ത്',
    'calendar.title': 'സാംസ്കാരിക കലണ്ടർ',
    'calendar.subtitle': 'ഋതുക്കളും തിഥിയും അനുസരിച്ചുള്ള ഇന്ത്യൻ ഉത്സവങ്ങൾ',
    'contribute.title': 'ജീവിക്കുന്ന പൈതൃകം സംരക്ഷിക്കാം',
    'contribute.subtitle': 'വാമൊഴിക്കഥകൾ റെക്കോർഡ് ചെയ്യുക, ചിത്രങ്ങളും കുറിപ്പുകളും ചേർക്കുക',
    'contribute.addTab': 'കുറിപ്പ് ചേർക്കുക',
    'contribute.contributorsTab': 'പങ്കാളികൾ',
    'contribute.formatVoice': 'ശബ്ദകഥ',
    'contribute.formatPhoto': 'ചിത്രം',
    'contribute.formatChronicle': 'ലിഖിത ചരിത്രം'
  },
  pa: {
    'nav.diary': 'ਡਾਇਰੀ',
    'nav.atlas': 'ਨਕਸ਼ਾ',
    'nav.calendar': 'ਕੈਲੰਡਰ',
    'nav.contribute': 'ਯੋਗਦਾਨ',
    'nav.signIn': 'ਸਾਈਨ ਇਨ',
    'nav.fieldGuide': 'ਗਾਈਡ',
    'nav.journalSub': 'ਸੱਭਿਆਚਾਰਕ ਰਸਾਲਾ · IV',
    'hero.headlineStart': 'ਹਰ ਪਰੰਪਰਾ ਦੀ ਆਪਣੀ ਇੱਕ',
    'hero.headlineHighlight': 'ਜੀਵੰਤ ਕਹਾਣੀ ਹੈ।',
    'hero.lead': 'ਭਾਰਤ ਦੇ ਖੇਤਰੀ ਤਿਉਹਾਰਾਂ, ਪਵਿੱਤਰ ਜੰਗਲਾਂ ਅਤੇ ਲੋਕ ਇਤਿਹਾਸ ਦੀ ਖੋਜ ਕਰੋ।',
    'hero.quote': '“ਸਥਾਨਕ ਇਤਿਹਾਸਕਾਰਾਂ ਅਤੇ ਭਾਈਚਾਰਿਆਂ ਵੱਲੋਂ ਪ੍ਰਮਾਣਿਤ।”',
    'hero.searchPlaceholder': 'ਤਿਉਹਾਰ ਜਾਂ ਰਾਜ ਖੋਜੋ (ਜਿਵੇਂ ਵਿਸਾਖੀ, ਲੋਹੜੀ)...',
    'hero.indexSearch': 'ਖੋਜੋ ↗',
    'hero.openMap': 'ਨਕਸ਼ਾ ਖੋਲ੍ਹੋ',
    'hero.almanacBtn': 'ਤਿਉਹਾਰ ਕੈਲੰਡਰ',
    'hero.contributeBtn': 'ਕਹਾਣੀ ਸਾਂਝੀ ਕਰੋ',
    'hero.recentHeading': 'ਖੇਤਰ ਅਨੁਸਾਰ ਤਾਜ਼ਾ ਇੰਦਰਾਜ਼',
    'hero.almanacHeading': 'ਤਿਉਹਾਰਾਂ ਦੇ ਵਿਸ਼ੇ',
    'cat.all': 'ਸਭ',
    'cat.harvest': 'ਵਾਢੀ',
    'cat.sacred_grove': 'ਕੁਦਰਤ',
    'cat.folk_dance': 'ਲੋਕ ਨਾਚ',
    'cat.lunar_tithi': 'ਮੰਦਰ ਤਿਥੀ',
    'cat.desert_craft': 'ਸ਼ਿਲਪ ਮੇਲੇ',
    'atlas.kicker': 'ਸੱਭਿਆਚਾਰਕ ਨਕਸ਼ਾ · ਜਿਓਹੈਸ਼ ਸੂਚੀ',
    'atlas.title': 'ਵਿਰਾਸਤ ਨਕਸ਼ਾ',
    'atlas.nearMe': 'ਮੇਰੇ ਨੇੜੇ',
    'calendar.title': 'ਸੱਭਿਆਚਾਰਕ ਕੈਲੰਡਰ',
    'calendar.subtitle': 'ਰੁੱਤਾਂ ਅਤੇ ਚੰਦਰ ਤਿਥੀ ਅਨੁਸਾਰ ਭਾਰਤੀ ਤਿਉਹਾਰ',
    'contribute.title': 'ਜੀਵੰਤ ਵਿਰਾਸਤ ਨੂੰ ਸੰਭਾਲੋ',
    'contribute.subtitle': 'ਲੋਕ ਕਹਾਣੀਆਂ ਰਿਕਾਰਡ ਕਰੋ, ਤਸਵੀਰਾਂ ਅਤੇ ਲਿਖਤਾਂ ਸ਼ਾਮਲ ਕਰੋ',
    'contribute.addTab': 'ਯੋਗਦਾਨ ਪਾਓ',
    'contribute.contributorsTab': 'ਯੋਗਦਾਨੀ',
    'contribute.formatVoice': 'ਆਵਾਜ਼ ਕਹਾਣੀ',
    'contribute.formatPhoto': 'ਤਸਵੀਰ',
    'contribute.formatChronicle': 'ਲਿਖਤੀ ਇਤਿਹਾਸ'
  }
};

interface LanguageContextValue {
  lang: SiteLanguageCode;
  setLang: (code: SiteLanguageCode) => void;
  t: (key: string, fallback?: string) => string;
  currentLanguageInfo: SiteLanguageOption;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SiteLanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as SiteLanguageCode | null;
      if (saved && TRANSLATIONS[saved]) return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'en';
  });

  const setLang = (next: SiteLanguageCode) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const t = (key: string, fallback?: string): string => {
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key;
  };

  const currentLanguageInfo =
    SITE_LANGUAGES.find((item) => item.code === lang) || SITE_LANGUAGES[0];

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, currentLanguageInfo }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      t: (key: string, fallback?: string) => TRANSLATIONS.en[key] || fallback || key,
      currentLanguageInfo: SITE_LANGUAGES[0]
    };
  }
  return ctx;
}
