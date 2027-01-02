-- Everything the WhatsApp service keeps. It lives in its own schema and never touches SRU Buddy's tables.

CREATE TABLE contacts (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  wa_id            text NOT NULL UNIQUE CHECK (wa_id ~ '^[1-9][0-9]{7,14}$'),
  name             text,
  profile_name     text,                                  -- what WhatsApp shows; not confirmed by the student
  language         text,
  script           text,
  programme        text,
  programme_key    text,                                  -- SRU Buddy's own key, e.g. btech_cse
  specialisation   text,
  academic         jsonb NOT NULL DEFAULT '{}',           -- percent, board, entrance scores: as the student gave them
  scholarship      jsonb NOT NULL DEFAULT '{}',           -- the last estimate from SRU Buddy's calculator
  hostel           boolean,
  transport        boolean,
  district         text,
  state            text,
  academic_year    text,
  application_id   text,
  application_status text NOT NULL DEFAULT 'none' CHECK (application_status IN ('none', 'started', 'incomplete', 'submitted', 'payment_due', 'paid', 'admitted')),
  counsellor_name  text,
  stage            text NOT NULL DEFAULT 'new' CHECK (stage IN ('new', 'contacted', 'counselled', 'interested', 'applied', 'enrolled', 'lost', 'rejected', 'do_not_contact')),
  lead_id          uuid,                                  -- the same student in SRU Buddy's CRM
  lead_synced_at   timestamptz,
  tags             text[] NOT NULL DEFAULT '{}',
  interests        text[] NOT NULL DEFAULT '{}',
  sentiment        text,
  score            smallint NOT NULL DEFAULT 0,
  score_reasons    jsonb NOT NULL DEFAULT '[]',
  source           text NOT NULL DEFAULT 'whatsapp' CHECK (source IN ('whatsapp', 'crm', 'import', 'manual')),
  consent          text NOT NULL DEFAULT 'unknown' CHECK (consent IN ('unknown', 'granted', 'refused', 'withdrawn')),
  consent_at       timestamptz,
  consent_source   text,
  ai_enabled       boolean NOT NULL DEFAULT true,
  taken_by         text,                                  -- the staff member who answers instead of SRU Buddy
  handover         text CHECK (handover IN ('requested', 'taken', 'resolved')),
  handover_reason  text,
  handover_at      timestamptz,
  epoch            integer NOT NULL DEFAULT 0,            -- goes up when the number changes hands: a fresh SRU Buddy memory
  memory           jsonb NOT NULL DEFAULT '{}',           -- the open conversation: waiting question, menus, last topic
  unread           integer NOT NULL DEFAULT 0,
  last_message     text,
  last_direction   text,
  last_message_at  timestamptz,
  last_inbound_at  timestamptz,
  resolved_at      timestamptz,
  archived_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contacts_recent ON contacts (last_message_at DESC NULLS LAST, id DESC);
CREATE INDEX contacts_handover ON contacts (handover_at) WHERE handover IN ('requested', 'taken');
CREATE INDEX contacts_programme ON contacts (programme_key);
CREATE INDEX contacts_consent ON contacts (consent);
CREATE INDEX contacts_created ON contacts (created_at);
CREATE INDEX contacts_lead ON contacts (lead_id) WHERE lead_id IS NOT NULL;
CREATE INDEX contacts_tags ON contacts USING gin (tags);

CREATE TABLE media (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL,
  kind        text NOT NULL CHECK (kind IN ('image', 'video', 'document')),
  mime        text NOT NULL,
  size        integer NOT NULL,
  sha256      text NOT NULL,
  data        bytea NOT NULL,
  meta_id     text,                                       -- Meta keeps an upload for 30 days
  meta_at     timestamptz,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz
);
CREATE INDEX media_recent ON media (created_at DESC) WHERE deleted_at IS NULL;

CREATE TABLE templates (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL CHECK (name ~ '^[a-z0-9_]+$' AND length(name) <= 512),
  language    text NOT NULL,
  category    text NOT NULL CHECK (category IN ('MARKETING', 'UTILITY', 'AUTHENTICATION')),
  purpose     text,
  content     jsonb NOT NULL,                             -- header, body, footer, buttons, cards, samples
  status      text NOT NULL DEFAULT 'DRAFT',              -- DRAFT, or Meta's own word for it
  reason      text,
  quality     text,
  meta_id     text,
  version     integer NOT NULL DEFAULT 1,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  synced_at   timestamptz,
  UNIQUE (name, language)
);
CREATE TABLE template_versions (
  template_id bigint NOT NULL REFERENCES templates ON DELETE CASCADE,
  version     integer NOT NULL,
  category    text NOT NULL,
  content     jsonb NOT NULL,
  actor       text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (template_id, version)
);

CREATE TABLE segments (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL UNIQUE,
  description text,
  filters     jsonb NOT NULL DEFAULT '{}',
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE campaigns (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name         text NOT NULL,
  category     text NOT NULL DEFAULT 'MARKETING',
  template_id  bigint REFERENCES templates,
  content      jsonb,                                     -- the template as it was when the campaign was confirmed
  media_id     bigint REFERENCES media,
  variables    jsonb NOT NULL DEFAULT '{}',
  audience     jsonb NOT NULL DEFAULT '{}',
  status       text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'preparing', 'running', 'paused', 'completed', 'cancelled', 'failed')),
  note         text,                                      -- why it was paused or failed
  send_at      timestamptz,
  repeats      text CHECK (repeats IN ('daily', 'weekly', 'monthly')),
  repeat_until timestamptz,
  parent_id    bigint REFERENCES campaigns,
  estimate     jsonb,
  spend_limit  numeric(12, 2),
  goal         text,                                      -- what counts as a conversion
  confirmed_by text,
  confirmed_at timestamptz,
  created_by   text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  started_at   timestamptz,
  finished_at  timestamptz
);
CREATE INDEX campaigns_active ON campaigns (status, send_at) WHERE status IN ('scheduled', 'preparing', 'running');

CREATE TABLE messages (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  contact_id   bigint NOT NULL REFERENCES contacts ON DELETE CASCADE,
  direction    text NOT NULL CHECK (direction IN ('in', 'out')),
  author       text NOT NULL CHECK (author IN ('student', 'buddy', 'staff', 'campaign', 'automation')),
  actor        text,
  kind         text NOT NULL,
  body         text,
  payload      jsonb,                                     -- the message as WhatsApp has it
  media_id     bigint REFERENCES media,
  wamid        text UNIQUE,
  ref          text UNIQUE,                               -- ours: makes a repeated send harmless
  answers      bigint REFERENCES messages ON DELETE SET NULL,
  status       text NOT NULL CHECK (status IN ('received', 'queued', 'sending', 'sent', 'delivered', 'read', 'failed', 'cancelled')),
  error_code   integer,
  error        text,
  campaign_id  bigint REFERENCES campaigns,
  automation_id bigint,
  category     text,                                      -- Meta's price category
  billable     boolean,                                   -- as Meta reported it
  cost         numeric(10, 4),                            -- our estimate in rupees
  insight      jsonb,                                     -- topic, sentiment, answered: from rules, for the reports
  created_at   timestamptz NOT NULL DEFAULT now(),
  sent_at      timestamptz,
  delivered_at timestamptz,
  read_at      timestamptz,
  done_at      timestamptz                                -- a student's message that has its answer
);
CREATE INDEX messages_chat ON messages (contact_id, id DESC);
CREATE INDEX messages_time ON messages (created_at);
CREATE INDEX messages_campaign ON messages (campaign_id) WHERE campaign_id IS NOT NULL;
CREATE INDEX messages_priced ON messages (sent_at) WHERE cost > 0;
CREATE INDEX messages_templates ON messages (sent_at) WHERE kind = 'template';
CREATE INDEX messages_sending ON messages (created_at) WHERE status IN ('queued', 'sending');

CREATE TABLE campaign_recipients (
  campaign_id  bigint NOT NULL REFERENCES campaigns ON DELETE CASCADE,
  contact_id   bigint NOT NULL REFERENCES contacts ON DELETE CASCADE,
  status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'delivered', 'read', 'failed', 'skipped', 'unknown')),
  reason       text,
  values       jsonb NOT NULL DEFAULT '{}',
  attempts     smallint NOT NULL DEFAULT 0,
  next_at      timestamptz NOT NULL DEFAULT now(),
  message_id   bigint REFERENCES messages ON DELETE SET NULL,
  sent_at      timestamptz,
  replied_at   timestamptz,
  converted_at timestamptz,
  PRIMARY KEY (campaign_id, contact_id)
);
CREATE INDEX recipients_due ON campaign_recipients (campaign_id, next_at) WHERE status = 'pending';
CREATE INDEX recipients_contact ON campaign_recipients (contact_id, sent_at DESC);

-- The queue. A job is claimed for a limited time, so what a stopped server had begun is picked up again.
CREATE TABLE jobs (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind         text NOT NULL,
  lane         smallint NOT NULL DEFAULT 1,               -- 0 a student is waiting, 1 staff, 2 background
  chat         text,                                      -- one at a time for each chat, in order
  key          text UNIQUE,
  data         jsonb NOT NULL DEFAULT '{}',
  status       text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'failed')),
  attempts     smallint NOT NULL DEFAULT 0,
  run_at       timestamptz NOT NULL DEFAULT now(),
  lease_until  timestamptz,
  worker       text,
  error        text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jobs_due ON jobs (lane, id) WHERE status = 'queued';
CREATE INDEX jobs_chat ON jobs (chat, id) WHERE status IN ('queued', 'running');
CREATE INDEX jobs_leases ON jobs (lease_until) WHERE status = 'running';

CREATE TABLE automations (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL,
  description text,
  trigger     jsonb NOT NULL,                             -- {event, match, filters, hours}
  steps       jsonb NOT NULL DEFAULT '[]',
  stops       text[] NOT NULL DEFAULT '{}',               -- events that cancel what is still waiting
  enabled     boolean NOT NULL DEFAULT false,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE automation_runs (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  automation_id bigint NOT NULL REFERENCES automations ON DELETE CASCADE,
  contact_id    bigint NOT NULL REFERENCES contacts ON DELETE CASCADE,
  step          smallint NOT NULL DEFAULT 0,
  status        text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'done', 'stopped', 'failed')),
  due_at        timestamptz NOT NULL DEFAULT now(),
  reason        text,
  started_at    timestamptz NOT NULL DEFAULT now(),
  finished_at   timestamptz
);
CREATE UNIQUE INDEX runs_open ON automation_runs (automation_id, contact_id) WHERE status = 'waiting';
CREATE INDEX runs_due ON automation_runs (due_at) WHERE status = 'waiting';
CREATE INDEX runs_contact ON automation_runs (contact_id);

CREATE TABLE follow_ups (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  contact_id  bigint NOT NULL REFERENCES contacts ON DELETE CASCADE,
  due_at      timestamptz NOT NULL,
  kind        text NOT NULL CHECK (kind IN ('reminder', 'message')),
  note        text,
  message     jsonb,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'due', 'done', 'cancelled', 'failed')),
  reason      text,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX follow_ups_due ON follow_ups (due_at) WHERE status IN ('pending', 'due');

CREATE TABLE notes (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  contact_id bigint NOT NULL REFERENCES contacts ON DELETE CASCADE,
  body       text NOT NULL,
  actor      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notes_contact ON notes (contact_id, id DESC);

-- What happened to a student, for the timeline, the funnel and the automations.
CREATE TABLE events (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  contact_id bigint NOT NULL REFERENCES contacts ON DELETE CASCADE,
  type       text NOT NULL,
  detail     jsonb NOT NULL DEFAULT '{}',
  actor      text,
  at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX events_contact ON events (contact_id, id DESC);
CREATE INDEX events_type ON events (type, at);

CREATE TABLE imports (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  file       text NOT NULL,
  columns    jsonb NOT NULL,
  rows       jsonb,                                       -- emptied once the import is finished
  total      integer NOT NULL,
  status     text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'done', 'cancelled')),
  result     jsonb,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- What Meta reports as charged, kept apart from our own estimates.
CREATE TABLE charges (
  day       date NOT NULL,
  category  text NOT NULL,
  type      text NOT NULL,
  country   text NOT NULL DEFAULT '',
  volume    integer NOT NULL,
  cost      numeric(14, 4) NOT NULL,
  currency  text,
  synced_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, category, type, country)
);

CREATE TABLE settings (
  name       text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at      timestamptz NOT NULL DEFAULT now(),
  actor   text NOT NULL,
  action  text NOT NULL,
  target  text,
  outcome text NOT NULL DEFAULT 'ok',
  detail  jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX audit_recent ON audit (id DESC);
CREATE INDEX audit_actor ON audit (actor, id DESC);

-- One server at a time sends campaigns and looks at the clock. If it stops, another takes over when this runs out.
CREATE TABLE leases (
  name   text PRIMARY KEY,
  holder text NOT NULL,
  until  timestamptz NOT NULL
);

CREATE TABLE workers (
  id         text PRIMARY KEY,
  role       text NOT NULL,
  version    text,
  started_at timestamptz NOT NULL DEFAULT now(),
  seen_at    timestamptz NOT NULL DEFAULT now()
);
