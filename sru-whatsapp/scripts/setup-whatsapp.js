// Runs after the check in a production deployment: the WhatsApp profile, the starters and the state of the templates.
// Nothing here can stop a deployment. WHATSAPP_TEMPLATES=submit sends the templates that Meta has not seen for review.
import {readConfig} from '../lib/config.js';
import {createGraph} from '../lib/graph.js';
import {setup} from '../lib/setup.js';

const {config, issues} = readConfig();
if (process.env.VERCEL_ENV === 'preview' || issues.length) {
  console.log('Skipped: the WhatsApp number is set up only from production.');
} else {
  try {
    await setup({graph: createGraph(config), phoneId: config.phoneId, submit: process.env.WHATSAPP_TEMPLATES === 'submit'});
  } catch (error) {
    console.warn(`Warning: the WhatsApp number could not be set up (${error.name}).`);
  }
}
