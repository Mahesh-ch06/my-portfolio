/**
 * The message templates for writing to a student first, or more than 24 hours after their last message. Ordinary
 * replies never use one. Meta has to approve each template in each language before it can be sent.
 *
 * A changed text needs a new `version`: Meta then reviews it as `<name>_v2` while the approved one stays in use.
 * Category: UTILITY answers something the student asked for or has open with SRU. Everything else is MARKETING, needs
 * the student's agreement, and carries the "Stop messages" button.
 */
export const SITE = 'https://srubuddy.in/';
const APPLY = 'https://admission.sru.edu.in/';
const FOOTER = 'SRU Buddy from SR University';
const STOP = {en: 'Stop messages', te: 'మెసేజ్‌లు ఆపండి', hi: 'मैसेज बंद करें'};

export const TEMPLATES = {
  sru_welcome: {
    version: 1, category: 'MARKETING', example: {name: 'Mahesh'},
    text: {
      en: 'Hi {name}, welcome to SR University! 👋\n\nI’m *SRU Buddy from SR University*, your AI-powered university guide. Ask me about programmes, scholarships, placements or campus life.',
      te: 'నమస్తే {name}, SR University కి స్వాగతం! 👋\n\nనేను *SRU Buddy from SR University*, మీ AI యూనివర్సిటీ గైడ్. కోర్సులు, స్కాలర్‌షిప్‌లు, ప్లేస్‌మెంట్లు, క్యాంపస్ జీవితం గురించి నన్ను అడగండి.',
      hi: 'नमस्ते {name}, SR University में आपका स्वागत है! 👋\n\nमैं *SRU Buddy from SR University* हूँ, आपका AI यूनिवर्सिटी गाइड। कोर्स, स्कॉलरशिप, प्लेसमेंट या कैंपस लाइफ़ के बारे में मुझसे पूछिए।',
    },
    replies: {en: ['Explore programmes', 'Placements'], te: ['కోర్సులు', 'ప్లేస్‌మెంట్లు'], hi: ['कोर्स', 'प्लेसमेंट']},
  },
  sru_admission_enquiry: {
    version: 1, category: 'UTILITY', example: {name: 'Mahesh', programme: 'B.Tech CSE'},
    text: {
      en: 'Hi {name}, we have received your admission enquiry for *{programme}* at SR University.\n\nReply here if you would like to change anything or ask a question.',
      te: 'నమస్తే {name}, SR University లో *{programme}* కోసం మీ అడ్మిషన్ ఎంక్వైరీ మాకు అందింది.\n\nఏదైనా మార్చాలన్నా, అడగాలన్నా ఇక్కడే రిప్లై ఇవ్వండి.',
      hi: 'नमस्ते {name}, SR University में *{programme}* के लिए आपकी एडमिशन पूछताछ हमें मिल गई है।\n\nकुछ बदलना हो या पूछना हो तो यहीं जवाब दें।',
    },
  },
  sru_scholarship_summary: {
    version: 1, category: 'UTILITY', example: {name: 'Mahesh', programme: 'B.Tech CSE', scholarship: '₹34,000 a year', fee: '₹3,06,000 a year'},
    text: {en: 'Hi {name}, here is the scholarship estimate you asked for.\n\nProgramme: *{programme}*\nEstimated scholarship: *{scholarship}*\nEstimated tuition after it: *{fee}*\n\nThis is an estimate. SR University confirms the final fee at admission.'},
    replies: {en: ['Change my details']},
  },
  sru_counsellor_callback: {
    version: 1, category: 'UTILITY', example: {name: 'Mahesh', last4: '3210', topic: 'hostel rooms'},
    text: {
      en: 'Hi {name}, your callback request about *{topic}* has been recorded. Our admissions counsellor will call the number ending in {last4}.\n\nReply here to change the number or cancel the request.',
      te: 'నమస్తే {name}, *{topic}* గురించి మీ కాల్ అభ్యర్థన నమోదైంది. మా అడ్మిషన్స్ కౌన్సెలర్ చివర్లో {last4} ఉన్న నంబర్‌కు కాల్ చేస్తారు.\n\nనంబర్ మార్చాలన్నా, రద్దు చేయాలన్నా ఇక్కడే రిప్లై ఇవ్వండి.',
      hi: 'नमस्ते {name}, *{topic}* के बारे में आपका कॉल अनुरोध दर्ज हो गया है। हमारे एडमिशन काउंसलर {last4} पर खत्म होने वाले नंबर पर कॉल करेंगे।\n\nनंबर बदलने या अनुरोध रद्द करने के लिए यहीं जवाब दें।',
    },
  },
  sru_application_update: {
    version: 1, category: 'UTILITY', example: {name: 'Mahesh', application: 'SRU27-1042', status: 'Documents verified'},
    text: {en: 'Hi {name}, your SR University application *{application}* has a new status: *{status}*.\n\nReply here if you have a question about it.'},
    link: {text: 'View application', url: APPLY},
  },
  sru_campus_visit: {
    version: 1, category: 'UTILITY', example: {name: 'Mahesh', date: 'Saturday, 16 January', time: '10:30 AM'},
    text: {en: 'Hi {name}, the admissions team has confirmed your visit to SR University.\n\nDate: *{date}*\nTime: *{time}*\nPlace: Ananthasagar, Hasanparthy, Warangal 506371\n\nTo change it, call the campus visit desk on 833 100 4040.'},
    link: {text: 'Visit details', url: 'https://sru.edu.in/visit-us'},
  },
  sru_admission_reminder: {
    version: 1, category: 'MARKETING', example: {name: 'Mahesh', programme: 'B.Tech CSE', date: '31 January'},
    text: {en: 'Hi {name}, applications for *{programme}* at SR University are open until *{date}*.\n\nI can check your eligibility and scholarship here before you apply.'},
    replies: {en: ['Check eligibility']},
    link: {text: 'Apply online', url: APPLY},
  },
  sru_document_update: {
    version: 1, category: 'UTILITY', example: {name: 'Mahesh', document: 'Intermediate marks memo', application: 'SRU27-1042'},
    text: {
      en: 'Hi {name}, your SR University application {application} still needs this document: *{document}*.\n\nPlease add it on the admissions page. Do not send documents in this chat.',
      te: 'నమస్తే {name}, మీ SR University అప్లికేషన్ {application} కు ఈ డాక్యుమెంట్ ఇంకా కావాలి: *{document}*.\n\nదయచేసి అడ్మిషన్స్ పేజీలో జత చేయండి. డాక్యుమెంట్లను ఈ చాట్‌లో పంపవద్దు.',
      hi: 'नमस्ते {name}, आपके SR University आवेदन {application} के लिए यह दस्तावेज़ अभी चाहिए: *{document}*.\n\nकृपया इसे एडमिशन पेज पर जोड़ें। दस्तावेज़ इस चैट में न भेजें।',
    },
    link: {text: 'Add document', url: APPLY},
  },
  sru_enquiry_followup: {
    version: 1, category: 'MARKETING', example: {name: 'Mahesh', topic: 'B.Tech CSE'},
    text: {en: 'Hi {name}, you asked us about *{topic}* at SR University and agreed to hear from us.\n\nWould you like to continue, or talk to an admissions counsellor?'},
    replies: {en: ['Continue', 'Talk to a counsellor']},
  },
  sru_feedback: {
    version: 1, category: 'UTILITY', example: {name: 'Mahesh'},
    text: {en: 'Hi {name}, thank you for chatting with SRU Buddy. Did you get the answer you needed?\n\nYour reply helps SR University improve this service.'},
    replies: {en: ['Yes, I did', 'Not yet']},
  },
};

const KEY = /\{(\w+)\}/g;
export const metaName = (name) => (TEMPLATES[name].version > 1 ? `${name}_v${TEMPLATES[name].version}` : name);

/** The variables of one text in order. Meta numbers them. */
function numbered(text) {
  const keys = [];
  const body = text.replace(KEY, (_, key) => {
    if (!keys.includes(key)) keys.push(key);
    return `{{${keys.indexOf(key) + 1}}}`;
  });
  return {keys, body};
}

function buttonsOf(template, language) {
  const replies = [...(template.replies?.[language] || []), ...(template.category === 'MARKETING' ? [STOP[language]] : [])];
  return [...replies.map((text) => ({type: 'QUICK_REPLY', text})), ...(template.link ? [{type: 'URL', ...template.link}] : [])];
}

/** Every template as Meta's review form wants it. */
export const definitions = () => Object.entries(TEMPLATES).flatMap(([name, template]) => Object.entries(template.text).map(([language, text]) => {
  const {keys, body} = numbered(text);
  const buttons = buttonsOf(template, language);
  return {
    name: metaName(name), language, category: template.category,
    components: [
      {type: 'BODY', text: body, example: {body_text: [keys.map((key) => template.example[key])]}},
      {type: 'FOOTER', text: FOOTER},
      ...(buttons.length ? [{type: 'BUTTONS', buttons}] : []),
    ],
  };
}));

/**
 * One template filled in, ready to send. A language without its own text falls back to English. Null when a value is
 * missing: a half-filled message is worse than none. The caller makes sure it is approved and the student agreed.
 */
export function templateMessage(name, language, values) {
  const template = TEMPLATES[name];
  if (!template) return null;
  const code = template.text[language] ? language : 'en';
  const {keys} = numbered(template.text[code]);
  const given = keys.map((key) => String(values?.[key] ?? '').replace(/\s+/g, ' ').trim());
  if (given.some((value) => !value)) return null;
  return {type: 'template', template: {
    name: metaName(name), language: {code}, components: [{type: 'body', parameters: given.map((text) => ({type: 'text', text}))}],
  }};
}
