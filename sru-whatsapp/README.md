# SRU Buddy on WhatsApp

Students message the WhatsApp number and SRU Buddy answers. This project holds no answers and no AI key. It passes
each message to SRU Buddy and shows the reply the WhatsApp way, so both always give the same facts, fees and
languages, and an improvement to SRU Buddy reaches WhatsApp by itself.

```
WhatsApp ──► api/whatsapp.js ──► SRU Buddy ──► text, buttons and lists ──► WhatsApp
```

| File | Does |
| --- | --- |
| `lib/webhook.js` | Checks Meta's signature, and who may chat |
| `lib/conversation.js` | One chat turn: order, held questions, taps, call requests |
| `lib/buddy.js`, `lib/whatsapp.js` | Talk to SRU Buddy and to WhatsApp |
| `lib/format.js`, `lib/cards.js`, `lib/menu.js` | Turn answers and cards into WhatsApp text, buttons and lists |
| `lib/store.js` | Encrypted one-day memory of which conversation a chat is in |
| `lib/strings.js` | The few words the bridge adds itself |

## Settings

See `.env.example`. They belong in the Vercel project's environment variables, for Production.

## Check and deploy

```bash
npm install
```

```bash
npm test
```

```bash
npx vercel --prod
```

Deploy from this folder, or from the whole repository with the Vercel project's Root Directory set to `sru-whatsapp`.
The build first checks the settings and the access token, and stops when the bot could not answer. Its log also says
whether Meta lets the token send, and when a temporary token expires (`send_failed status=401 code=190` in the runtime
log means it has). After changing the token, redeploy.

## The student's name and number

Someone new is introduced to SRU Buddy with their WhatsApp profile name, so the chat never stops to ask for it. They
can correct it by typing "call me Ravi". Their number is only passed on when they tap the button that shows it, or
answer that button with "ok", and for a call only after they confirm the details.

## Moving to the university's number

1. In the university's Meta app, add the WhatsApp number and create a **permanent** system-user access token. The
   token shown on the API setup page expires within a day.
2. Replace the four `WHATSAPP_` values from Meta in Vercel and redeploy.
3. In Meta, set the webhook to `https://<project address>/api/whatsapp` with the same verify token, and subscribe to
   `messages`.
4. Put a few staff numbers in `WHATSAPP_TEST_RECIPIENT` and try it.
5. Make sure SRU Buddy's message limits allow for WhatsApp: all its students reach SRU Buddy from a few addresses.
6. Set `WHATSAPP_AUDIENCE` to `everyone` and redeploy.

Changing the app secret or the number starts every student on a fresh SRU Buddy chat.

## Log lines

`answered`, `not_answered`, `buddy_failed`, `send_failed`, `not_delivered`, `not_a_tester` and `card_not_shown` (SRU Buddy sent a kind
of card that `lib/cards.js` doesn't know yet). Messages, names and numbers are never logged.
