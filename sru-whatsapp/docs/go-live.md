# From the code to live students

Nothing here starts by itself. Each step can be undone, and students only get answers after step 7.

## 1. Render

1. Render → **New → Blueprint** → choose this repository. Render reads `render.yaml` and shows one project, `sru-whatsapp`, with one server and one database. Both are on the free plan.
2. It asks for the secrets. They can stay empty: the service starts without them.
3. **Apply**. When the server is live, open `https://sru-whatsapp.onrender.com/health`. It shows `"status":"ok"`, `"database":true`, and `"sending":false` until Meta is connected.

If Render gave the server another name, the new address must be put in two places of SRU Buddy: `VITE_WHATSAPP_API_URL`, and `connect-src` in `render.yaml` and `frontend/vercel.json`.

The tables are made at the first start (see [database](#database)).

## 2. The CRM section

1. Render → **srubuddy** (the website) → Environment → add `VITE_WHATSAPP_API_URL` = `https://sru-whatsapp.onrender.com` → deploy.
2. Sign in to the CRM as a Super Admin. **WhatsApp Business** is in the menu. Nobody else sees it.

Templates, segments, campaigns and automations can be prepared now. Nothing is sent before Meta is connected.

## 3. Meta's values

In Render → sru-whatsapp → Environment. Never by mail or chat.

| Variable | Where it is |
| --- | --- |
| `WHATSAPP_ACCESS_TOKEN` | Business Settings → System users → an admin system user → Generate token. Expiry **Never**, permissions `whatsapp_business_messaging` and `whatsapp_business_management`. The token on the API Setup page ends within a day; don't use it. |
| `WHATSAPP_PHONE_NUMBER_ID` | App dashboard → WhatsApp → API Setup |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | The same page |
| `WHATSAPP_APP_SECRET` | App dashboard → App settings → Basic |
| `WHATSAPP_VERIFY_TOKEN` | A long random word you make up. The same one goes into Meta in step 4. |
| `WHATSAPP_TEST_RECIPIENT` | Your own number and a few staff numbers, with 91, separated by commas |

Save. Render restarts the server. CRM → WhatsApp Business → **Integrations** shows what is connected, and what is still missing.

## 4. The webhook

App dashboard → WhatsApp → Configuration:

* Callback URL: `https://sru-whatsapp.onrender.com/webhook` (Integrations has a Copy button)
* Verify token: the word from step 3
* Subscribe to **messages** and **message_template_status_update**

From this moment Meta sends the messages here, and the earlier version on Vercel gets none. Setting the old address again moves them back.

## 5. Meta's side of the account

* Business verification is done (Business Settings → Security Centre). Without it Meta limits how many students can be written to.
* A payment method is on the WhatsApp account. Without it no campaign or template goes out (code 131042 or 141006).
* The display name "SRU Buddy from SR University" is approved, and the picture is set in WhatsApp Manager.
* Integrations → **What students see first** → put the description and the starter questions on the number.
* Each template is opened in CRM → Message Templates, read, and sent for review. Telugu and Hindi texts are read by someone who speaks the language first. Only approved ones can be used.

## 6. Try it with the test numbers

- [ ] "Hi" gets the greeting, and the name is asked once
- [ ] A course, marks and board give the right scholarship and semester fees (compare with the website)
- [ ] A question in Telugu or Hindi is answered in that language
- [ ] "Talk to a counsellor" shows up under Counsellor Handover
- [ ] **Take over** in the Live Inbox: SRU Buddy is silent, and your message arrives. **Give back**: it answers again
- [ ] "STOP" ends updates, and the student is left out of the next campaign
- [ ] A campaign to a segment with only your own number: estimate, confirmation, delivered, read, reply
- [ ] Settings: the month's budget (it starts at 0, and with 0 no paid campaign can go out), the campaign limit, quiet hours, and the rates compared with Meta's own price list

## 7. Open it to everyone

1. Change the plans of the server and the database in Render to paid ones (`starter` and `basic-256mb`, in `render.yaml` too).
2. Set `WHATSAPP_AUDIENCE` to `everyone`. Save.
3. Watch **Integrations** and **AI Conversations** for the first days.
4. When all is well for a week, delete the earlier version on Vercel.

## Going back

| What is wrong | What to do |
| --- | --- |
| A new version | Render → sru-whatsapp → Events → an earlier deploy → **Rollback**. The tables only ever get additions, so older versions go on working. |
| WhatsApp as a whole | Remove `WHATSAPP_AUDIENCE`: only the test numbers get answers. Or set Meta's callback URL back to the earlier address. |
| One campaign | Campaigns → **Pause** or **Cancel**. Messages that left can't be called back. |
| The CRM section | Remove `VITE_WHATSAPP_API_URL` from the website and deploy. The CRM is as it was. |
| One chat goes wrong | Live Inbox → **Take over**. SRU Buddy is silent there until you give the chat back. |

SRU Buddy's website, chat, voice assistant and CRM don't depend on this service. When it is off, they go on.

## Database

PostgreSQL 16, schema `whatsapp`. `service/migrations/*.sql` run at the start, in order, each once and in a transaction, with a lock so that two servers don't run them together. Which ones have run is in `whatsapp.migrations`. A change to the tables is a new file with the next number; a file that has run is never edited.

A paid database on Render can be taken back to an earlier moment: Render → sru-whatsapp-db → Recovery. How many days back depends on the plan, and the page shows it. Before a larger change, make an export there too. The free database has no recovery.

Messages are deleted after the number of days in Settings (two years at the start), and the audit log after three years.

## More students than one server can take

One server answered 1,000 students who wrote in the same moment (see the README). Beyond that, add a second service from the same repository with `SERVICE_ROLE=worker` and set the first one to `web`. They share the database, which hands each student to one of them at a time. Redis is not needed.
