import {getCache, waitUntil} from '@vercel/functions';
import {readConfig} from '../lib/config.js';
import {createHandlers} from '../lib/webhook.js';

export const {GET, POST} = createHandlers({...readConfig(), cache: getCache(), later: waitUntil});
