import {getCache} from '@vercel/functions';
import {QueueClient} from '@vercel/queue';
import {readConfig} from '../lib/config.js';
import {createHandlers, retry} from '../lib/webhook.js';

const {work} = createHandlers({...readConfig(), cache: getCache()});

/** Answers one queued message. Only Vercel's queue can call this. A crash or a fault gives the message back to it. */
export const POST = new QueueClient().handleCallback((body, {deliveryCount}) => work(body, deliveryCount), {
  visibilityTimeoutSeconds: 60, retry,
});
