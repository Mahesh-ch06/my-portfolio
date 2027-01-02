// Words the bridge itself adds around SRU Buddy's answers. The Telugu, Hindi and Tamil lines are copied from SRU
// Buddy's own reviewed translations. A line with no reviewed translation stays in English.
const STRINGS = {
  "en-Latn": {
    "request": "Request a call",
    "dismiss": "Not now",
    "change": "Different number",
    "callOn": "Our admissions team can call you on the number ending in {last4}.",
    "checkOn": "A counsellor can check with SR University and call you on the number ending in {last4} as soon as there’s an update.",
    "name": "Your name",
    "mobile": "Mobile number",
    "question": "Your question",
    "askPhone": "Please type the 10-digit mobile number the counsellor should call.",
    "badPhone": "Please enter a valid 10-digit mobile number.",
    "askName": "How can I address you?",
    "later": "Maybe later",
    "error": "Something went wrong. Please try again.",
    "useNumber": "Use {number}",
    "choose": "See options",
    "more": "More options",
    "pick": "Choose an option:",
    "unavailable": "Sorry, I couldn’t get that answer just now. Please send your question again in a minute.",
    "voice": "I can’t listen to voice notes yet. Please type your question and I’ll answer it.",
    "media": "I can’t open photos, files or other attachments yet. Please type your question and I’ll answer it.",
    "declined": "No call was requested.",
    "privacy": "Saving your number does not request a callback.",
    "connecting": "Your call request is saved too, so a counsellor will call you even if nobody is free right now.",
    "intro": "👋 Hi{name}! I’m *SRU Buddy*, SR University’s AI assistant. Ask me anything in English, తెలుగు or हिंदी."
  },
  "te-Telu": {
    "request": "కాల్ కోరండి",
    "dismiss": "ఇప్పుడు వద్దు",
    "change": "వేరే నంబర్ ఇవ్వండి",
    "callOn": "మా అడ్మిషన్స్ బృందం చివర్లో {last4} ఉన్న మీ నంబర్‌కు కాల్ చేయగలదు.",
    "checkOn": "SR University నుంచి సమాచారం అందగానే కౌన్సెలర్ చివర్లో {last4} ఉన్న మీ నంబర్‌కు కాల్ చేయగలరు.",
    "name": "మీ పేరు",
    "mobile": "మొబైల్ నంబర్",
    "question": "మీ ప్రశ్న",
    "askPhone": "10 అంకెల మొబైల్ నంబర్",
    "badPhone": "దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి.",
    "askName": "మిమ్మల్ని ఏ పేరుతో పిలవాలి?",
    "later": "తర్వాత చూడవచ్చు",
    "error": "ఏదో పొరపాటు జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి.",
    "declined": "కాల్ అభ్యర్థన పంపలేదు.",
    "privacy": "నంబర్ సేవ్ చేసినంత మాత్రాన కాల్ అభ్యర్థన పంపబడదు."
  },
  "te-Latn": {
    "request": "Call korandi",
    "dismiss": "Ippudu vaddu",
    "change": "Vere number ivvandi",
    "callOn": "Maa admissions team chivarlo {last4} unna mee number ki call cheyagaladu.",
    "checkOn": "SR University nunchi samacharam andagaane counsellor chivarlo {last4} unna mee number ki call cheyagalaru.",
    "name": "Mee peru",
    "mobile": "Mobile number",
    "question": "Mee prashna",
    "askPhone": "10 ankela mobile number",
    "badPhone": "Dayachesi saraina 10 ankela mobile number ivvandi.",
    "askName": "Mimmalni emani pilavaali?",
    "later": "Tharvatha chudam",
    "error": "Edho problem vachindi. Please malli try cheyandi.",
    "declined": "Call request pampaledu.",
    "privacy": "Number save chesthe call request velladu."
  },
  "hi-Deva": {
    "request": "कॉल का अनुरोध करें",
    "dismiss": "अभी नहीं",
    "change": "दूसरा नंबर दें",
    "callOn": "हमारी प्रवेश टीम आपको उस नंबर पर कॉल कर सकती है जिसके आखिरी चार अंक {last4} हैं।",
    "checkOn": "SR University से अपडेट मिलते ही काउंसलर आपको उस नंबर पर कॉल कर सकते हैं जिसके आखिरी चार अंक {last4} हैं।",
    "name": "आपका नाम",
    "mobile": "मोबाइल नंबर",
    "question": "आपका सवाल",
    "askPhone": "10 अंकों का मोबाइल नंबर",
    "badPhone": "कृपया 10 अंकों का सही मोबाइल नंबर लिखें।",
    "askName": "मैं आपको किस नाम से बुलाऊँ?",
    "later": "शायद बाद में",
    "error": "कुछ गड़बड़ हो गई। कृपया फिर से कोशिश करें।",
    "declined": "कॉल का अनुरोध नहीं भेजा गया।",
    "privacy": "नंबर सेव करने से कॉल का अनुरोध नहीं जाएगा।"
  },
  "hi-Latn": {
    "dismiss": "Abhi nahi",
    "change": "Doosra number dein",
    "callOn": "Hamari admission team aapke {last4} par khatam hone wale number par call kar sakti hai.",
    "checkOn": "SR University se update milte hi counsellor aapke {last4} par khatam hone wale number par call kar sakte hain.",
    "name": "Aapka naam",
    "mobile": "Mobile number",
    "question": "Aapka sawaal",
    "askPhone": "10 ankon ka mobile number",
    "badPhone": "Kripya 10 ankon ka sahi mobile number likhein.",
    "askName": "Aapko kis naam se bulaun?",
    "later": "Baad mein",
    "error": "Kuch galat ho gaya. Phir se try karein.",
    "declined": "Call ka anurodh nahi bheja gaya.",
    "privacy": "Number save karne se call ki request nahi jaayegi."
  },
  "ta-Taml": {
    "request": "அழைப்பைக் கோருங்கள்",
    "dismiss": "இப்போது வேண்டாம்",
    "name": "உங்கள் பெயர்",
    "mobile": "கைபேசி எண்",
    "askPhone": "10 இலக்க கைபேசி எண்",
    "askName": "உங்களை எப்படி அழைக்கலாம்?",
    "later": "அப்புறம் பார்க்கலாம்",
    "error": "ஏதோ தவறு நடந்துவிட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.",
    "privacy": "எண்ணைச் சேமிப்பதால் அழைப்புக் கோரிக்கை அனுப்பப்படாது."
  },
  "ta-Latn": {
    "request": "Azhaippai koravum",
    "dismiss": "Ippodhu vendaam",
    "name": "Ungal peyar",
    "mobile": "Mobile enn",
    "askPhone": "10 ilakka mobile enn",
    "askName": "Ungalai eppadi azhaikkalaam?",
    "later": "Aprom paarkalam",
    "error": "Yedho problem aayiduchu. Dhayavu seidhu thirumbavum try pannunga.",
    "privacy": "Ennai semippadhaal azhaippu korikkai anuppappadaadhu."
  }
};

/** The reviewed wording for the language SRU Buddy answered in, e.g. {language: 'te', script: 'Latn'}. */
export function strings(language) {
  return {...STRINGS['en-Latn'], ...STRINGS[`${language?.language}-${language?.script}`]};
}

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
