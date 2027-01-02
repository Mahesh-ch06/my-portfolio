# SRU Buddy on WhatsApp

Students message the university's WhatsApp number and *SRU Buddy from SR University* answers. Staff work with the chats, contacts, templates and campaigns in the SRU Buddy CRM, under **WhatsApp Business**.

This service holds no facts about the university and no AI key. Every answer comes from SRU Buddy, and every scholarship and fee from its calculator. Here the answers get their WhatsApp form: most are 4 to 7 lines and none is longer than 9, with the rest behind **More details**.

```
student ─► WhatsApp ─► Meta ─► POST /webhook ─► database ─► worker ─► SRU Buddy
                                 checks the       keeps it    one student at a time,
                                 signature        until done  in the order they wrote
student ◄─ WhatsApp ◄─ Meta ◄──────────────────────────────── text, buttons, lists, pictures

staff ─► CRM (SRU Buddy, University-AI repository) ─► /manage/v1 ─► database
                                                       asks SRU Buddy who this is: Super Admin only
```

One Node server does the web requests and the work in the background. PostgreSQL holds everything, the queue too, so a restart or a crash loses nothing: what was not finished is picked up again.

* **[From the code to live students](docs/go-live.md)**: Render, Meta, the webhook, the test list, opening it, going back.
* The CRM pages are in the SRU Buddy repository, `frontend/src/components/admin/whatsapp/`, described in its `docs/139-whatsapp-business.md`.

## Files

| Where | What |
| --- | --- |
| `service/server.js`, `service.js`, `env.js` | Start, stop, and the settings |
| `service/inbound.js`, `jobs.js`, `replies.js`, `outbox.js` | A message comes in, waits in the queue, is answered, and is sent and followed until it is read |
| `service/app.js` | Every address the CRM calls. `access.js` lets in Super Admins and writes the audit log |
| `service/inbox.js`, `contacts.js`, `audience.js`, `sheets.js` | Live inbox, students, segments, Excel and CSV |
| `service/templates.js`, `campaigns.js`, `money.js`, `automations.js` | Templates and their rules, campaigns, budget and estimates, automations |
| `service/reports.js`, `system.js`, `clock.js` | Figures, connections, and the work that is due at a time |
| `service/migrations/` | The tables |
| `lib/conversation.js`, `journey.js`, `input.js` | One turn of a chat: greeting, name, course, marks, scholarship, fees |
| `lib/voice.js`, `brief.js`, `format.js`, `cards.js`, `menu.js`, `strings.js` | How it is said on WhatsApp |
| `lib/buddy.js` | Talks to SRU Buddy |

## Run it on your computer

Node 24 and PostgreSQL 16.

```bash
npm ci
```

```bash
APP_ENV=development DATABASE_URL=postgres://localhost/sru_whatsapp npm start
```

Without an access token it uses a stand-in for WhatsApp: messages are "sent" and "read", and nothing leaves the computer. In production the stand-in can't be used. All settings are in `.env.example`.

## Tests

```bash
TEST_DATABASE_URL=postgres://localhost/postgres npm test
```

The tests make databases of their own, named `wa_test_…`, and remove them. Without `TEST_DATABASE_URL`, those that need one are skipped.

`evals/` holds longer checks with made-up students. They refuse the live SRU Buddy.

| | |
| --- | --- |
| `BUDDY_API_URL=http://127.0.0.1:8099 npm run scenarios` | 270 chats against a local SRU Buddy: facts, languages, length, order |
| `node evals/load.js chats` | 1,000 students write at once |
| `node evals/load.js campaign` | A campaign at full speed while students chat |
| `node evals/load.js size` | 100,000 students and 600,000 messages in the database |

## Rules that are in the code

* A campaign, an automation or a reminder goes only to students who agreed, and never to one who wrote STOP.
* A paid campaign needs the number of students and the cost to be confirmed by a person, and stays within the month's budget. The budget starts at 0.
* More than 24 hours after a student's last message, only an approved template can be sent. Meta's daily and per-second limits are kept.
* While a person has a chat, SRU Buddy says nothing in it.
* A message is sent once. When Meta gives no answer, it is marked as unclear and not repeated.
* The log has no message, name or phone number in it.

## Log

`[whatsapp] event key=value`. The ones that need a look:

| Line | Means |
| --- | --- |
| `not_set_up` | A setting is missing. The line names it. |
| `start_failed`, `health_database` | The database can't be reached. The service keeps trying. |
| `send_refused code=190` | The access token has ended. Make a permanent one (docs/go-live.md, step 3). |
| `campaign_not_started` | It was due, but the budget, the template or the audience no longer fits. The campaign page gives the reason. |
| `jobs_recovered` | A server stopped in the middle of its work, and another one goes on with it. |

## The earlier version on Vercel

It is still in this folder and stays until the service on Render has been tried: `api/`, `scripts/`, `public/`, `vercel.json`, `lib/webhook.js`, `lib/whatsapp.js`, `lib/setup.js` and `lib/templates.js`. Both versions share the conversation code in `lib/`. Meta's callback URL decides which one gets the messages. The service on Render needs none of these files, and no Vercel package.
