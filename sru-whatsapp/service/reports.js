const IST = 'Asia/Kolkata';
const REACHED = `('sent', 'delivered', 'read')`;
const share = (part, whole) => (whole ? Math.round(part * 1000 / whole) / 10 : null); // null, never 0%, when there is nothing to measure

/** The figures of the CRM's pages. All of them are counted from what is stored; nothing is made up or filled in. */
export function createReports({db, money, prefs}) {
  const kept = new Map();
  /** Several people looking at the same page, or a page that refreshes, ask the database once. */
  const cached = (seconds, name, range, work) => {
    const key = `${name}:${range?.from?.getTime()}:${range?.until?.getTime()}:${range?.unit || ''}`;
    const old = kept.get(key);
    if (old && old.until > Date.now()) return old.value;
    const value = work();
    kept.set(key, {value, until: Date.now() + seconds * 1000});
    value.catch(() => kept.delete(key));
    if (kept.size > 200) for (const [each, one] of kept) if (one.until < Date.now()) kept.delete(each);
    return value;
  };

  async function totals({from, until}) {
    const [messages, people, asked, results, charged] = await Promise.all([
      db.one(`SELECT count(*) FILTER (WHERE direction = 'in') AS replies, count(*) FILTER (WHERE direction = 'out' AND status IN ${REACHED}) AS sent, count(*) FILTER (WHERE direction = 'out' AND status IN ('delivered', 'read')) AS delivered,
        count(*) FILTER (WHERE direction = 'out' AND status = 'read') AS read, count(*) FILTER (WHERE direction = 'out' AND status = 'failed') AS failed, count(DISTINCT contact_id) FILTER (WHERE direction = 'in') AS students,
        coalesce(sum(cost), 0) AS estimated, count(*) FILTER (WHERE author = 'buddy' AND status IN ${REACHED}) AS buddy, count(*) FILTER (WHERE author = 'staff' AND status IN ${REACHED}) AS staff FROM messages WHERE created_at >= $1 AND created_at < $2`, [from, until]),
      db.one(`SELECT count(*) AS contacts, count(*) FILTER (WHERE created_at >= $1) AS fresh FROM contacts WHERE created_at < $2`, [from, until]),
      db.one(`SELECT count(*) FILTER (WHERE type = 'person_requested') AS requests, count(DISTINCT contact_id) FILTER (WHERE EXISTS (SELECT FROM messages m WHERE m.contact_id = e.contact_id AND m.direction = 'in' AND m.created_at >= $1 AND m.created_at < $2)) AS students
        FROM events e WHERE type IN ('person_requested', 'taken_over') AND at >= $1 AND at < $2`, [from, until]),
      db.one('SELECT count(*) AS conversions FROM campaign_recipients WHERE converted_at >= $1 AND converted_at < $2', [from, until]),
      db.one(`SELECT coalesce(sum(cost), 0) AS cost, count(*) AS days, max(currency) AS currency, max(synced_at) AS synced_at FROM charges WHERE day >= ($1::timestamptz AT TIME ZONE '${IST}')::date AND day < ($2::timestamptz AT TIME ZONE '${IST}')::date`, [from, until]),
    ]);
    return {
      contacts: people.contacts, new_contacts: people.fresh, students: messages.students, sent: messages.sent, delivered: messages.delivered, read: messages.read, failed: messages.failed, replies: messages.replies,
      by_buddy: messages.buddy, by_staff: messages.staff, conversions: results.conversions, counsellor_requests: asked.requests,
      resolution: share(messages.students - asked.students, messages.students), estimated_cost: messages.estimated,
      confirmed_cost: charged.days ? charged.cost : null, confirmed_currency: charged.currency, confirmed_at: charged.synced_at,
    };
  }

  const reports = {
    overview: (range) => cached(20, 'overview', range, async () => {
      const length = range.until - range.from;
      const [now, before, active, campaigns, people] = await Promise.all([
        totals(range), totals({from: new Date(range.from - length), until: range.from}),
        db.one(`SELECT count(*) AS active FROM contacts WHERE last_inbound_at > now() - interval '24 hours'`),
        db.q(`SELECT id, name, status, send_at, started_at FROM campaigns WHERE status IN ('scheduled', 'preparing', 'running', 'paused') ORDER BY send_at LIMIT 5`),
        db.q(`SELECT id, name, profile_name, wa_id, programme, handover_reason, handover_at FROM contacts WHERE handover = 'requested' AND archived_at IS NULL ORDER BY handover_at LIMIT 5`),
      ]);
      return {now: {...now, active: active.active}, before, campaigns, waiting: people, budget: await money.budget()};
    }),

    series: (range) => cached(30, 'series', range, async () => {
      const unit = ['day', 'week', 'month'].includes(range.unit) ? range.unit : 'day';
      const at = (column) => `date_trunc('${unit}', ${column} AT TIME ZONE '${IST}')::date`;
      const [messages, fresh] = await Promise.all([
        db.q(`SELECT ${at('created_at')} AS day, count(*) FILTER (WHERE direction = 'in') AS replies, count(*) FILTER (WHERE direction = 'out' AND status IN ${REACHED}) AS sent, count(*) FILTER (WHERE direction = 'out' AND status IN ('delivered', 'read')) AS delivered,
          count(*) FILTER (WHERE direction = 'out' AND status = 'read') AS read, count(*) FILTER (WHERE direction = 'out' AND status = 'failed') AS failed, count(DISTINCT contact_id) FILTER (WHERE direction = 'in') AS students, coalesce(sum(cost), 0) AS cost
          FROM messages WHERE created_at >= $1 AND created_at < $2 GROUP BY 1`, [range.from, range.until]),
        db.q(`SELECT ${at('created_at')} AS day, count(*) AS contacts FROM contacts WHERE created_at >= $1 AND created_at < $2 GROUP BY 1`, [range.from, range.until]),
      ]);
      const days = await db.q(`SELECT generate_series(date_trunc('${unit}', $1::timestamptz AT TIME ZONE '${IST}'), ($2::timestamptz AT TIME ZONE '${IST}') - interval '1 second', '1 ${unit}')::date AS day`, [range.from, range.until]);
      const none = {replies: 0, sent: 0, delivered: 0, read: 0, failed: 0, students: 0, cost: 0, contacts: 0};
      return {unit, items: days.map(({day}) => ({day, ...none, ...messages.find((one) => one.day === day), ...fresh.find((one) => one.day === day)}))};
    }),

    /** What students ask about, in which language, from where and when. */
    students: (range) => cached(60, 'students', range, async () => {
      const wrote = `EXISTS (SELECT FROM messages m WHERE m.contact_id = c.id AND m.direction = 'in' AND m.created_at >= $1 AND m.created_at < $2)`;
      const by = (column, most = 12) => db.q(`SELECT ${column} AS value, count(*) AS count FROM contacts c WHERE ${wrote} GROUP BY 1 ORDER BY 2 DESC LIMIT ${most}`, [range.from, range.until]);
      const values = [range.from, range.until];
      const [programmes, languages, states, districts, sentiment, hours, topics] = await Promise.all([
        by('c.programme', 15), by('c.language'), by('c.state'), by('c.district'), by('c.sentiment', 5),
        db.q(`SELECT extract(isodow FROM created_at AT TIME ZONE '${IST}')::int AS day, extract(hour FROM created_at AT TIME ZONE '${IST}')::int AS hour, count(*) AS count FROM messages WHERE direction = 'in' AND created_at >= $1 AND created_at < $2 GROUP BY 1, 2`, values),
        db.q(`SELECT insight->>'topic' AS value, count(*) AS count, count(*) FILTER (WHERE insight->>'unanswered' = 'true') AS unanswered FROM messages WHERE direction = 'in' AND insight->>'topic' IS NOT NULL AND created_at >= $1 AND created_at < $2 GROUP BY 1 ORDER BY 2 DESC LIMIT 15`, values),
      ]);
      return {programmes, languages, states, districts, sentiment, hours, topics};
    }),

    /** Questions many students ask, and questions SRU Buddy could not answer. Both show what to add to its knowledge. */
    questions: (range) => cached(60, 'questions', range, async () => {
      const list = (test, least) => db.q(`SELECT min(body) AS question, count(*) AS count, count(DISTINCT contact_id) AS students, max(created_at) AS last_at, mode() WITHIN GROUP (ORDER BY insight->>'topic') AS topic
        FROM messages WHERE direction = 'in' AND kind = 'text' AND insight->>'asked' = 'true' AND ${test} AND length(body) BETWEEN 3 AND 300 AND created_at >= $1 AND created_at < $2
        GROUP BY regexp_replace(lower(trim(body)), '[^[:alnum:][:space:]]+', '', 'g') HAVING count(DISTINCT contact_id) >= ${least} ORDER BY 2 DESC, 4 DESC LIMIT 30`, [range.from, range.until]);
      const [frequent, unanswered] = await Promise.all([list('true', 2), list(`insight->>'unanswered' = 'true'`, 1)]);
      return {frequent, unanswered};
    }),

    funnel: (range) => cached(60, 'funnel', range, async () => {
      const row = await db.one(`WITH wrote AS (SELECT DISTINCT contact_id FROM messages WHERE direction = 'in' AND created_at >= $1 AND created_at < $2),
          did AS (SELECT e.contact_id, e.type, e.detail->>'to' AS state FROM events e JOIN wrote USING (contact_id) WHERE e.at >= $1 AND e.at < $2)
        SELECT (SELECT count(*) FROM wrote) AS wrote, count(DISTINCT contact_id) FILTER (WHERE type = 'programme') AS programme, count(DISTINCT contact_id) FILTER (WHERE type = 'estimate') AS estimate,
          count(DISTINCT contact_id) FILTER (WHERE type = 'application') AS started, count(DISTINCT contact_id) FILTER (WHERE type = 'application' AND state IN ('submitted', 'payment_due', 'paid', 'admitted')) AS submitted,
          count(DISTINCT contact_id) FILTER (WHERE type = 'application' AND state = 'admitted') AS admitted FROM did`, [range.from, range.until]);
      return [['Wrote on WhatsApp', row.wrote], ['Chose a programme', row.programme], ['Got a scholarship estimate', row.estimate], ['Started an application', row.started], ['Submitted it', row.submitted], ['Admitted', row.admitted]]
        .map(([step, count]) => ({step, count, share: share(count, row.wrote)}));
    }),

    campaigns: (range) => cached(30, 'campaigns', range, async () => (await db.q(`SELECT c.id, c.name, c.category, c.goal, c.status, c.started_at, t.name AS template, t.language, s.*, (SELECT coalesce(sum(cost), 0) FROM messages m WHERE m.campaign_id = c.id) AS cost
      FROM campaigns c LEFT JOIN templates t ON t.id = c.template_id CROSS JOIN LATERAL (SELECT count(*) AS total, count(*) FILTER (WHERE status IN ${REACHED}) AS sent, count(*) FILTER (WHERE status IN ('delivered', 'read')) AS delivered,
        count(*) FILTER (WHERE status = 'read') AS read, count(*) FILTER (WHERE status IN ('failed', 'unknown')) AS failed, count(*) FILTER (WHERE status = 'skipped') AS skipped, count(replied_at) AS replied, count(converted_at) AS converted FROM campaign_recipients r WHERE r.campaign_id = c.id) s
      WHERE c.started_at >= $1 AND c.started_at < $2 ORDER BY c.started_at DESC LIMIT 100`, [range.from, range.until])).map((row) => ({
      ...row, delivery_rate: share(row.delivered, row.sent), read_rate: share(row.read, row.delivered), reply_rate: share(row.replied, row.sent), conversion_rate: share(row.converted, row.sent),
    }))),

    /** What students wrote and what SRU Buddy made of it: topic, mood, and whether it had an answer. */
    async answers({from, until, topic = null, sentiment = null, unanswered = false, page = 1, size = 50}) {
      const rows = await db.q(`SELECT m.id, m.contact_id, c.name, c.profile_name, c.wa_id, left(m.body, 300) AS question, m.insight, m.created_at,
          (SELECT left(string_agg(a.body, E'\n' ORDER BY a.id), 600) FROM messages a WHERE a.answers = m.id AND a.author = 'buddy') AS answer
        FROM messages m JOIN contacts c ON c.id = m.contact_id WHERE m.direction = 'in' AND m.insight IS NOT NULL AND m.created_at >= $1 AND m.created_at < $2 AND ($3::text IS NULL OR m.insight->>'topic' = $3)
          AND ($4::text IS NULL OR m.insight->>'sentiment' = $4) AND (NOT $5 OR m.insight->>'unanswered' = 'true') ORDER BY m.id DESC LIMIT $6 OFFSET $7`, [from, until, topic, sentiment, unanswered, size + 1, (page - 1) * size]);
      return {items: rows.slice(0, size), more: rows.length > size, page};
    },

    /** Every message that went out, for the delivery report. */
    deliveries: ({from, until, status = null, author = null, page = 1, size = 50, all = false}) => db.q(`SELECT m.id, m.contact_id, c.name, c.profile_name, c.wa_id, m.author, m.actor, m.kind, left(m.body, 120) AS body, m.status, m.error, m.error_code, m.category, m.cost, m.created_at, m.sent_at, m.delivered_at, m.read_at, g.name AS campaign
      FROM messages m JOIN contacts c ON c.id = m.contact_id LEFT JOIN campaigns g ON g.id = m.campaign_id WHERE m.direction = 'out' AND m.created_at >= $1 AND m.created_at < $2 AND ($3::text[] IS NULL OR m.status = ANY($3)) AND ($4::text IS NULL OR m.author = $4)
      ORDER BY m.id DESC LIMIT $5 OFFSET $6`, [from, until, status, author, all ? 100_000 : size + 1, all ? 0 : (page - 1) * size]),
    failures: (range) => db.q(`SELECT error_code, min(error) AS error, count(*) AS count FROM messages WHERE direction = 'out' AND status = 'failed' AND created_at >= $1 AND created_at < $2 GROUP BY error_code ORDER BY 3 DESC LIMIT 12`, [range.from, range.until]),

    /** Money. What we work out ourselves and what Meta has confirmed are always separate figures. */
    billing: (range) => cached(30, 'billing', range, async () => {
      const values = [range.from, range.until];
      const days = [`($1::timestamptz AT TIME ZONE '${IST}')::date`, `($2::timestamptz AT TIME ZONE '${IST}')::date`];
      const [settings, budget, categories, daily, monthly, campaigns, confirmed, confirmedDays, answers, last] = await Promise.all([
        prefs.get(), money.budget(),
        db.q(`SELECT coalesce(category, 'service') AS category, count(*) AS messages, count(*) FILTER (WHERE cost > 0) AS charged, coalesce(sum(cost), 0) AS cost FROM messages WHERE direction = 'out' AND sent_at >= $1 AND sent_at < $2 AND status IN ${REACHED} GROUP BY 1 ORDER BY 4 DESC`, values),
        db.q(`SELECT (sent_at AT TIME ZONE '${IST}')::date AS day, sum(cost) AS cost FROM messages WHERE cost > 0 AND sent_at >= $1 AND sent_at < $2 GROUP BY 1 ORDER BY 1`, values),
        db.q(`SELECT to_char(sent_at AT TIME ZONE '${IST}', 'YYYY-MM') AS month, sum(cost) AS cost FROM messages WHERE cost > 0 AND sent_at > now() - interval '12 months' GROUP BY 1 ORDER BY 1`),
        db.q(`SELECT c.id, c.name, count(*) AS messages, sum(m.cost) AS cost FROM messages m JOIN campaigns c ON c.id = m.campaign_id WHERE m.cost > 0 AND m.sent_at >= $1 AND m.sent_at < $2 GROUP BY c.id ORDER BY 4 DESC LIMIT 50`, values),
        db.q(`SELECT category, type, max(currency) AS currency, sum(volume) AS volume, sum(cost) AS cost FROM charges WHERE day >= ${days[0]} AND day < ${days[1]} GROUP BY 1, 2 ORDER BY 5 DESC`, values),
        db.q(`SELECT day, sum(cost) AS cost FROM charges WHERE day >= ${days[0]} AND day < ${days[1]} GROUP BY 1 ORDER BY 1`, values),
        db.one(`SELECT count(DISTINCT answers) AS count FROM messages WHERE author = 'buddy' AND status IN ${REACHED} AND sent_at >= $1 AND sent_at < $2`, values),
        db.one('SELECT max(synced_at) AS at, max(currency) AS currency FROM charges'),
      ]);
      return {
        budget, categories, daily, monthly, campaigns, confirmed: {items: confirmed, days: confirmedDays, synced_at: last.at, currency: last.currency},
        ai: {answers: answers.count, each: settings.aiCost, cost: settings.aiCost === null ? null : Math.round(answers.count * settings.aiCost * 100) / 100},
        hosting: settings.hostingCost, rates: {marketing: settings.rateMarketing, utility: settings.rateUtility, authentication: settings.rateAuthentication, service: settings.rateService, free_service: settings.freeService, from: settings.ratesFrom, checked: settings.ratesCheckedOn},
      };
    }),
  };
  return reports;
}
