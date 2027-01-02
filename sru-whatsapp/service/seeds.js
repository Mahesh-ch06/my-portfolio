const APPLY = 'https://admission.sru.edu.in/';
const VISIT = 'https://sru.edu.in/visit-us';
const BY = 'Starter set';

const L = {
  scholarship: {en: 'Check scholarship', te: 'స్కాలర్‌షిప్ చూడండి'}, fees: {en: 'Show semester fees', te: 'సెమిస్టర్ ఫీజు'}, counsellor: {en: 'Talk to a counsellor', te: 'కౌన్సెలర్‌తో మాట్లాడాలి'},
  stop: {en: 'Stop messages', te: 'మెసేజ్‌లు ఆపండి'}, apply: {en: 'Apply online', te: 'ఆన్‌లైన్‌లో అప్లై చేయండి'}, finish: {en: 'Continue application', te: 'అప్లికేషన్ కొనసాగించండి'},
  visit: {en: 'Visit details', te: 'విజిట్ వివరాలు'}, site: {en: 'Open admissions site', te: 'అడ్మిషన్స్ వెబ్‌సైట్'}, events: {en: 'Tell me more', te: 'ఇంకా చెప్పండి'},
};
const tap = (action, ask) => ({type: 'reply', action, text: L[action === 'ask' ? 'events' : action], ...(ask && {ask})});
const go = (text, url) => ({type: 'url', text: L[text], url});

/** Drafts to begin with, in English and Telugu. They are never sent to Meta by themselves: staff check and submit them. */
const TEMPLATES = [
  {name: 'sru_admissions_open', category: 'MARKETING', purpose: 'Admissions', buttons: [tap('scholarship'), tap('stop'), go('apply', APPLY)],
    en: 'Hi {{student_name}}, admissions for {{admission_year}} are open at SR University.\n\nTell me which course you like, and I’ll check your scholarship and semester fee.',
    te: 'నమస్తే {{student_name}}, SR University లో {{admission_year}} అడ్మిషన్లు ప్రారంభమయ్యాయి.\n\nమీకు నచ్చిన కోర్సు చెప్పండి. మీ స్కాలర్‌షిప్, సెమిస్టర్ ఫీజు చూసి చెప్తాను.'},
  {name: 'sru_scholarship_followup', category: 'MARKETING', purpose: 'Scholarships', buttons: [tap('fees'), tap('counsellor'), tap('stop')],
    en: 'Hi {{student_name}}, your estimated scholarship for {{course_short}} is {{scholarship_amount}} of the tuition fee. Your Semester 1 fee would be {{semester_fee}}.\n\nThis is an estimate. SR University confirms the final amount at admission.',
    te: 'నమస్తే {{student_name}}, {{course_short}} కోసం మీ అంచనా స్కాలర్‌షిప్ ట్యూషన్ ఫీజులో {{scholarship_amount}}. మొదటి సెమిస్టర్ ఫీజు సుమారు {{semester_fee}} అవుతుంది.\n\nఇది అంచనా మాత్రమే. తుది మొత్తాన్ని అడ్మిషన్ సమయంలో SR University నిర్ధారిస్తుంది.'},
  {name: 'sru_application_incomplete', category: 'UTILITY', purpose: 'Application reminders', buttons: [tap('counsellor'), go('finish', APPLY)],
    en: 'Hi {{student_name}}, your SR University application {{application_id}} is not complete yet.\n\nYou can finish it online. Reply here if you need help with any step.',
    te: 'నమస్తే {{student_name}}, మీ SR University అప్లికేషన్ {{application_id}} ఇంకా పూర్తి కాలేదు.\n\nదాన్ని ఆన్‌లైన్‌లో పూర్తి చేయవచ్చు. సహాయం కావాలంటే ఇక్కడే రిప్లై ఇవ్వండి.'},
  {name: 'sru_deadline_reminder', category: 'MARKETING', purpose: 'Application reminders', samples: {last_date: '31 January 2027'}, buttons: [tap('scholarship'), tap('stop'), go('apply', APPLY)],
    en: 'Hi {{student_name}}, the last date to apply for {{course_name}} at SR University is {{last_date}}.\n\nI can check your eligibility and scholarship here before you apply.',
    te: 'నమస్తే {{student_name}}, SR University లో {{course_name}} కోసం అప్లై చేయడానికి చివరి తేదీ {{last_date}}.\n\nఅప్లై చేసే ముందు మీ అర్హత, స్కాలర్‌షిప్ ఇక్కడే చూడవచ్చు.'},
  {name: 'sru_campus_visit', category: 'UTILITY', purpose: 'Campus visits', samples: {visit_date: 'Saturday, 16 January', visit_time: '10:30 AM'}, buttons: [go('visit', VISIT)],
    en: 'Hi {{student_name}}, this is a reminder of your visit to SR University on {{visit_date}} at {{visit_time}}.\n\nPlace: Ananthasagar, Hasanparthy, Warangal 506371.\nTo change your visit, call 833 100 4040.',
    te: 'నమస్తే {{student_name}}, {{visit_date}} న {{visit_time}} కి మీ SR University క్యాంపస్ విజిట్ ఉందని గుర్తు చేస్తున్నాం.\n\nచిరునామా: అనంతసాగర్, హసన్‌పర్తి, వరంగల్ 506371.\nమార్చుకోవాలంటే 833 100 4040 కి కాల్ చేయండి.'},
  {name: 'sru_event_invite', category: 'MARKETING', purpose: 'Events', samples: {event_name: 'Open Day', event_date: '16 January'}, buttons: [tap('ask', 'Tell me about events at SRU'), tap('stop')],
    en: 'Hi {{student_name}}, you are invited to {{event_name}} at SR University on {{event_date}}.\n\nReply here if you have any question about it.',
    te: 'నమస్తే {{student_name}}, {{event_date}} న SR University లో జరిగే {{event_name}} కి మీకు ఆహ్వానం.\n\nదీని గురించి ఏదైనా అడగాలంటే ఇక్కడే రిప్లై ఇవ్వండి.'},
  {name: 'sru_fee_reminder', category: 'UTILITY', purpose: 'Fee reminders', samples: {amount_due: '₹1,41,500', due_date: '31 January 2027'}, buttons: [tap('counsellor'), go('site', APPLY)],
    en: 'Hi {{student_name}}, your semester fee of {{amount_due}} for {{course_name}} is due on {{due_date}}.\n\nPlease pay only on the university’s official website. Reply here if you have a question.',
    te: 'నమస్తే {{student_name}}, {{course_name}} కోసం మీ సెమిస్టర్ ఫీజు {{amount_due}} చెల్లించడానికి గడువు {{due_date}}.\n\nయూనివర్సిటీ అధికారిక వెబ్‌సైట్‌లో మాత్రమే చెల్లించండి. ఏదైనా అడగాలంటే ఇక్కడే రిప్లై ఇవ్వండి.'},
  {name: 'sru_enquiry_followup', category: 'MARKETING', purpose: 'Enquiry follow-ups', buttons: [tap('scholarship'), tap('counsellor'), tap('stop')],
    en: 'Hi {{student_name}}, you asked about {{course_name}} at SR University.\n\nShall we continue? I can help with your scholarship, semester fees and placements.',
    te: 'నమస్తే {{student_name}}, మీరు SR University లో {{course_name}} గురించి అడిగారు.\n\nమళ్లీ కొనసాగిద్దామా? స్కాలర్‌షిప్, సెమిస్టర్ ఫీజు, ప్లేస్‌మెంట్ల గురించి చెప్పగలను.'},
  {name: 'sru_counsellor_callback', category: 'UTILITY', purpose: 'Enquiry follow-ups', buttons: [],
    en: 'Hi {{student_name}}, your request for a call from our admissions counsellor has been noted.\n\nReply here if you want to change the time or cancel the call.',
    te: 'నమస్తే {{student_name}}, మా అడ్మిషన్స్ కౌన్సెలర్ నుంచి కాల్ కోసం మీ అభ్యర్థన నమోదైంది.\n\nసమయం మార్చాలన్నా, రద్దు చేయాలన్నా ఇక్కడే రిప్లై ఇవ్వండి.'},
];

const wait = (hours, at) => ({type: 'wait', hours, ...(at && {at})});
const say = (message) => ({type: 'message', message});
const template = (name, variables = {}) => say({kind: 'template', template: name, variables});
const both = (text, te, labels) => ({text, translations: {te: {text: te, ...(labels && {labels})}}});
const ends = ['application:submitted', 'application:paid', 'application:admitted'];

/** Automations to begin with. All of them are switched off until staff have looked at them. */
const AUTOMATIONS = [
  {name: 'Welcome: help a new student choose', description: 'SRU Buddy greets every new student itself. This asks once more when no course was chosen within two hours.', trigger: {event: 'first_message'}, stops: ['programme'],
    steps: [wait(2), {type: 'condition', filters: {no_programme: true}, otherwise: 'stop'}, say({kind: 'text', ...both('Which course are you thinking about? Tell me its name, such as CSE or MBA, and I’ll check your scholarship.', 'మీరు ఏ కోర్సు గురించి ఆలోచిస్తున్నారు? CSE లేదా MBA లాగా పేరు చెప్పండి, మీ స్కాలర్‌షిప్ చూస్తాను.')})]},
  {name: 'New enquiry: acknowledge and tag', description: 'Marks students who have chosen a course, and tells them their enquiry is noted.', trigger: {event: 'programme'}, stops: ['person_requested'],
    steps: [{type: 'tag', tag: 'new enquiry'}, wait(1), say({kind: 'buttons', buttons: [{text: 'Talk to counsellor', action: 'counsellor'}, {text: 'Semester fees', action: 'fees'}], ...both('Your enquiry about {{course_short}} is noted. Ask me anything here, or speak to our admissions counsellor.', '{{course_short}} గురించి మీ ఎంక్వైరీ నమోదైంది. ఏదైనా ఇక్కడే అడగండి, లేదా మా అడ్మిషన్స్ కౌన్సెలర్‌తో మాట్లాడండి.', ['కౌన్సెలర్', 'సెమిస్టర్ ఫీజు'])})]},
  {name: 'Scholarship follow-up', description: 'Reminds a student of their estimate the next morning, and once more three days later.', trigger: {event: 'estimate'}, stops: [...ends, 'application:started', 'person_requested', 'message'],
    steps: [wait(24, '10:30'), template('sru_scholarship_followup'), wait(72, '10:30'), template('sru_enquiry_followup')]},
  {name: 'Incomplete application reminder', description: 'Two reminders to finish the application, then a task for a counsellor. Ends as soon as it is submitted.', trigger: {event: 'application', match: {to: 'incomplete'}}, stops: ends,
    steps: [wait(24, '10:30'), template('sru_application_incomplete'), wait(72, '10:30'), template('sru_application_incomplete'), wait(48), {type: 'reminder', text: 'The application is still incomplete after two reminders. Please call the student.'}]},
  {name: 'Deadline reminder', description: 'Add the tag “deadline reminder” to students who should hear about a last date. Enter the date in the message first.', trigger: {event: 'tagged', match: {tag: 'deadline reminder'}}, stops: ends, steps: [template('sru_deadline_reminder')]},
  {name: 'Payment reminder', description: 'Reminds students whose payment is due. Ends as soon as it is paid. Enter the amount and the date in the message first.', trigger: {event: 'application', match: {to: 'payment_due'}}, stops: ['application:paid', 'application:admitted'],
    steps: [wait(48, '10:30'), template('sru_fee_reminder'), wait(96, '10:30'), {type: 'reminder', text: 'The payment is still due after a reminder. Please call the student.'}]},
  {name: 'Campus visit details', description: 'Sends the visit desk’s details to students who asked about visiting the campus.', trigger: {event: 'interest', match: {topic: 'campus visit'}}, stops: ['person_requested'],
    steps: [{type: 'tag', tag: 'campus visit'}, wait(1), say({kind: 'link', link: {text: 'Visit details', url: VISIT}, ...both('Would you like to see the campus? The campus visit desk arranges a day and time for you: 833 100 4040.', 'క్యాంపస్ చూడాలనుకుంటున్నారా? క్యాంపస్ విజిట్ డెస్క్ మీకు తేదీ, సమయం ఇస్తుంది: 833 100 4040.', ['విజిట్ వివరాలు'])})]},
  {name: 'Counsellor request: nobody waits', description: 'Gives the team a task, and tells the student that the request is not forgotten.', trigger: {event: 'person_requested'}, stops: ['resolved'],
    steps: [{type: 'reminder', text: 'This student has asked for a counsellor.'}, wait(4), {type: 'condition', filters: {wants_person: true}, otherwise: 'stop'}, say({kind: 'text', ...both('Your request is with our admissions counsellors. Until they reach you, I can answer your questions here.', 'మీ అభ్యర్థన మా అడ్మిషన్స్ కౌన్సెలర్ల దగ్గర ఉంది. వారు సంప్రదించే వరకు మీ ప్రశ్నలకు నేను ఇక్కడ సమాధానం ఇస్తాను.')})]},
  {name: 'Event invitation', description: 'Add the tag “event” to students who should be invited. Enter the event and its date in the message first.', trigger: {event: 'tagged', match: {tag: 'event'}}, stops: [], steps: [template('sru_event_invite')]},
  {name: 'Send the brochure', description: 'Sends the university’s brochure to students who ask about courses. Add the PDF to the Media Library and choose it here first.', trigger: {event: 'interest', match: {topic: 'programmes'}}, stops: ['person_requested'],
    steps: [wait(1), say({kind: 'media', media_id: null, ...both('Here is the SR University brochure.', 'ఇది SR University బ్రోచర్.')})]},
  {name: 'Bring quiet students back', description: 'Writes once to students who agreed to updates and have been quiet for a week.', trigger: {event: 'quiet', hours: 168, filters: {consent: ['granted'], applications: ['none']}}, stops: ['message'], steps: [template('sru_enquiry_followup')]},
  {name: 'Ask for feedback', description: 'An hour after a chat was marked as resolved.', trigger: {event: 'resolved'}, stops: ['message'],
    steps: [wait(1), say({kind: 'buttons', buttons: [{text: 'Yes, it helped', action: 'ask'}, {text: 'I need more help', action: 'counsellor'}], ...both('Did we answer your question?', 'మీ ప్రశ్నకు సమాధానం దొరికిందా?', ['అవును, దొరికింది', 'ఇంకా సహాయం కావాలి'])})]},
  {name: 'Unfinished enquiry', description: 'Asks once more before the 24 hours for free replies end, when a student chose a course but has no estimate yet.', trigger: {event: 'quiet', hours: 20, filters: {has_estimate: false}}, stops: ['message'],
    steps: [say({kind: 'buttons', buttons: [{text: 'Check scholarship', action: 'scholarship'}, {text: 'Talk to counsellor', action: 'counsellor'}], ...both('Shall we check your scholarship for {{course_short}}? I only need your Intermediate marks.', '{{course_short}} కోసం మీ స్కాలర్‌షిప్ చూద్దామా? మీ ఇంటర్మీడియట్ మార్కులు చెప్తే చాలు.', ['స్కాలర్‌షిప్ చూడండి', 'కౌన్సెలర్'])})]},
];

const SEGMENTS = [
  ['Asked about scholarships', 'Students who asked about scholarships or have an estimate.', {asked_scholarship: true}],
  ['Application not finished', 'Started or incomplete applications.', {applications: ['started', 'incomplete']}],
  ['Very interested', 'Engagement of 60 or more.', {score_from: 60}],
  ['Quiet for 30 days', 'Wrote before, but not in the last 30 days.', {quiet_days: 30}],
];

/** Runs once for a new database. What staff delete afterwards stays deleted. */
export const seed = (db) => db.tx(async (t) => {
  await t.q('SELECT pg_advisory_xact_lock(727002)');
  if (await t.one(`SELECT 1 AS yes FROM settings WHERE name = 'starter_set'`)) return false;
  const ids = {};
  for (const one of TEMPLATES) {
    for (const language of ['en', 'te']) {
      const content = {header: null, body: one[language], footer: 'SRU Buddy from SR University', buttons: one.buttons.map((button) => ({...button, text: button.text[language]})), cards: [], samples: one.samples || {}};
      const row = await t.one(`INSERT INTO templates (name, language, category, purpose, content, created_by) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (name, language) DO UPDATE SET name = excluded.name RETURNING id, version`,
        [one.name, language, one.category, one.purpose, content, BY]);
      await t.q('INSERT INTO template_versions (template_id, version, category, content, actor) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING', [row.id, row.version, one.category, content, BY]);
      if (language === 'en') ids[one.name] = row.id;
    }
  }
  for (const {name, description, trigger, steps, stops} of AUTOMATIONS) {
    const ready = steps.map((step) => (step.message?.template ? {...step, message: {kind: 'template', template_id: ids[step.message.template], variables: step.message.variables}} : step));
    await t.q('INSERT INTO automations (name, description, trigger, steps, stops, created_by) VALUES ($1, $2, $3, $4, $5, $6)', [name, description, trigger, JSON.stringify(ready), stops, BY]);
  }
  for (const [name, description, filters] of SEGMENTS) await t.q('INSERT INTO segments (name, description, filters, created_by) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING', [name, description, filters, BY]);
  await t.q(`INSERT INTO settings (name, value, updated_by) VALUES ('starter_set', 'true', $1)`, [BY]);
  return true;
});
