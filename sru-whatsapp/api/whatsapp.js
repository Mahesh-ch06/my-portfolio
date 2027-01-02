import {getCache, waitUntil} from '@vercel/functions';
import {QueueClient} from '@vercel/queue';
import {readConfig} from '../lib/config.js';
import {TOPIC, createHandlers} from '../lib/webhook.js';

const queue = new QueueClient();

/** Meta's webhook. It checks the message, puts it in the queue and answers at once. */
export const {GET, POST} = createHandlers({
  ...readConfig(), cache: getCache(), later: waitUntil,
  enqueue: (body, key) => queue.send(TOPIC, body, {idempotencyKey: key, retentionSeconds: 3600}),
});
