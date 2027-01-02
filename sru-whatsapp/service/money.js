import {DEFAULTS} from './preferences.js';

const IST_MONTH = `date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'`;
const IST_DAY = `date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata'`;
/** Meta's steps for how many students a business may write to first in 24 hours. */
const TIERS = {TIER_50: 50, TIER_250: 250, TIER_1K: 1000, TIER_2K: 2000, TIER_10K: 10_000, TIER_100K: 100_000, TIER_UNLIMITED: Infinity};

/** What messages cost and how many may still go out. Amounts are our estimate in rupees until Meta confirms them. */
export function createMoney({db, prefs, meta}) {
  let tier = {value: null, until: 0};

  const money = {
    rate: async (category) => {
      const rates = await prefs.get();
      return {marketing: rates.rateMarketing, utility: rates.rateUtility, authentication: rates.rateAuthentication, service: rates.rateService}[String(category || '').toLowerCase()] ?? DEFAULTS.rateMarketing;
    },

    spent: async (on = db) => on.one(`SELECT coalesce(sum(cost) FILTER (WHERE sent_at >= ${IST_DAY}), 0) AS today, coalesce(sum(cost), 0) AS month FROM messages WHERE cost > 0 AND sent_at >= ${IST_MONTH}`),

    /** The month's budget, what of it is used, and whether staff should be warned. */
    async budget() {
      const [{today, month}, settings] = await Promise.all([money.spent(), prefs.get({fresh: true})]);
      const {monthlyBudget, alertAt, campaignLimit} = settings;
      return {today, month, monthlyBudget, campaignLimit, alertAt, left: Math.max(0, monthlyBudget - month), alert: monthlyBudget > 0 && month * 100 >= monthlyBudget * alertAt};
    },

    /** Meta's own limit for the account, or null while it is not known. */
    async tier() {
      if (Date.now() > tier.until) {
        const answer = await meta.number().catch(() => null);
        const name = answer?.body?.whatsapp_business_manager_messaging_limit;
        tier = {value: TIERS[typeof name === 'object' ? name?.tier : name] ?? null, until: Date.now() + (answer?.ok ? 3_600_000 : 300_000)};
      }
      return tier.value;
    },

    /** How many more students can be written to first in this 24 hours: the lower of our limit and Meta's. */
    async room() {
      const [{dailyLimit}, limit, used] = await Promise.all([prefs.get(), money.tier(),
        db.one(`SELECT count(DISTINCT contact_id) AS used FROM messages WHERE kind = 'template' AND direction = 'out' AND sent_at > now() - interval '24 hours'`)]);
      const most = Math.min(dailyLimit, limit ?? Infinity);
      return {most, used: used.used, left: Math.max(0, most - used.used), meta: limit === Infinity ? 'unlimited' : limit};
    },
  };
  return money;
}
