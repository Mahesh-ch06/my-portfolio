# SRU Buddy on WhatsApp

Students message the WhatsApp number and *SRU Buddy from SR University* answers. This project holds no facts and no AI
key. It passes each message to SRU Buddy and shows the reply the WhatsApp way, so the website and WhatsApp always give
the same facts, fees and scholarships, and an improvement to SRU Buddy reaches WhatsApp by itself.

## How a message travels

```
WhatsApp ─► api/whatsapp.js ─► queue ─► api/answer.js ─► SRU Buddy
             checks Meta's      keeps    one student at       │
             signature, says    it until a time, in order     ▼
             "got it" at once   answered            text, buttons, lists, pictures ─► WhatsApp
```

1. `api/whatsapp.js` checks that Meta sent the message, encrypts it, puts it in Vercel's queue and answers Meta at once.
2. `api/answer.js` takes it from the queue. Only the queue can call it. When SRU Buddy or Meta is down for a moment, or
   the server stops halfway, the queue hands the message back after 10 seconds, then 20, 30 and so on. After the fourth
   try without an answer, the student is told that something went wrong. An answer that Meta refuses is sent up to eight
   times, over about five minutes: Meta sometimes refuses a valid token for a while (code 10 or 131005).
3. Every message is answered once: repeats from WhatsApp are dropped by their ID, and SRU Buddy gets the same `turn_key`
   for a retry, so it gives the same answer instead of counting a second message.
4. If the queue itself is down, the message is answered directly, as a fallback.

| File | Does |
| --- | --- |
| `lib/webhook.js` | Meta's signature, who may chat, the queue, delivery reports |
| `lib/conversation.js` | One chat turn: welcome, name, held questions, taps, call requests |
| `lib/input.js` | The few things recognised here: a first "hi", a name that was asked for, "ok" to a button, "stop" |
| `lib/buddy.js`, `lib/whatsapp.js` | Talk to SRU Buddy and to WhatsApp |
| `lib/format.js`, `lib/cards.js`, `lib/menu.js` | Turn answers and cards into WhatsApp text, buttons, lists, links and pictures |
| `lib/store.js` | Encrypted one-day memory of which conversation a chat is in, and the locks |
| `lib/strings.js` | The words the bridge adds itself, in each language |
| `lib/templates.js` | The message templates, and what Meta's review form needs |
| `lib/setup.js` | The WhatsApp profile and the starters above the keyboard |

## Settings

See `.env.example`. They belong in the Vercel project's environment variables, for Production. Never commit them.

## Meta

1. In the Meta app, add WhatsApp and the phone number. Copy the phone number ID and the app secret into Vercel.
2. Create a **permanent** token: Business settings → System users → Generate token, expiry *Never*, with
   `whatsapp_business_messaging` and `whatsapp_business_management`. The token on the API setup page expires within a day.
3. Deploy. Then set the webhook to `https://<project address>/api/whatsapp` with the same verify token, and subscribe
   to `messages`.
4. The display name and the picture are set in WhatsApp Manager. Meta reviews the name.

A production deployment writes the description, category, website and starters from `lib/setup.js` to the number when
they differ, and logs what they were. Change them there, not in WhatsApp Manager.

## Templates

A reply needs no template. One is needed to write to a student first, or more than 24 hours after their last message.
Nothing sends them yet: that needs a record of who agreed to be written to. `lib/templates.js` holds all ten, and the
tests check them against Meta's rules. Each production deployment logs their state at Meta. To send the ones Meta has
not seen for review, set `WHATSAPP_TEMPLATES` to `submit` for one deployment. An approved text is changed by raising its
`version`, which makes a new template and leaves the old one working.

## Test

```bash
npm test
```

The conversation scenarios in `evals/` run the real bridge against a local copy of SRU Buddy, with a stand-in for
WhatsApp. They refuse the live SRU Buddy, where they would create students and pay for model answers.

```bash
BUDDY_API_URL=http://127.0.0.1:8099 npm run scenarios
```

Add `-- --show` to read the chats, or a few words of a name to run only those.

## Deploy

```bash
npx vercel --prod
```

Deploy from this folder, or from the whole repository with the Vercel project's Root Directory set to `sru-whatsapp`.
The build runs the tests, then checks the settings, the token and the webhook, and stops when the bot could not answer.
The version that is live stays live when a build fails. After changing a setting in Vercel, redeploy.

## Go back to an earlier version

Vercel → project → Deployments → the earlier deployment → ⋯ → Instant Rollback. It takes effect at once. Messages that are
already in the queue finish on the version that took them.

## Moving to the university's number

1. Replace the four `WHATSAPP_` values from Meta in Vercel, redeploy, and set the webhook as above.
2. Put a few staff numbers in `WHATSAPP_TEST_RECIPIENT` and try it.
3. Raise SRU Buddy's message limits per address. To it, all WhatsApp students together look like one visitor, so they
   share those limits.
4. Set `WHATSAPP_AUDIENCE` to `everyone` and redeploy.

Changing the app secret or the number starts every student on a fresh SRU Buddy chat.

## Logs

`ref` is the same for every line of one message. Messages, names and numbers are never logged.

| Line | Means |
| --- | --- |
| `received` | Meta delivered a student's message; `queued=true` when the queue has it |
| `reply_ready` | The reply is written; `buddy_ms` is the time SRU Buddy took |
| `submitted`, `not_submitted` | Meta accepted the reply, or not all of it |
| `sent`, `delivered`, `read` | Meta's own reports on the reply |
| `not_delivered` | Meta could not deliver it; `code` is Meta's error code |
| `will_retry`, `gave_up`, `turn_failed` | The queue will bring the message back, or has stopped trying |
| `buddy_failed`, `send_failed`, `queue_failed` | SRU Buddy, Meta or the queue refused or did not answer |
| `duplicate`, `too_old`, `not_a_tester`, `bad_signature` | Left unanswered on purpose |
| `card_not_shown` | SRU Buddy sent a kind of card that `lib/cards.js` doesn't know yet |

`send_failed status=401 code=190` means the access token has expired.
