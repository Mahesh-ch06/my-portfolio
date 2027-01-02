/** The profile students see when they open the chat's details. The name and picture are set in WhatsApp Manager. */
export const PROFILE = {
  description: 'Your AI-powered guide to SR University. Explore programmes, admissions, scholarships, placements and campus life.',
  vertical: 'EDU',
  websites: ['https://srubuddy.in/'],
};

/** Shown above the keyboard to someone who has not written yet. Meta allows four, without emoji. */
export const STARTERS = ['Explore programmes at SR University', 'Fees and scholarships', 'Placements at SR University', 'Campus and hostel life'];

const sites = (list) => (Array.isArray(list) ? list : []).map((url) => String(url).replace(/\/*$/, '/'));
/** What Meta has for the number now, in the same form as PROFILE. */
export const profileOf = (now = {}) => ({description: now.description || '', vertical: now.vertical || '', websites: sites(now.websites)});
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
