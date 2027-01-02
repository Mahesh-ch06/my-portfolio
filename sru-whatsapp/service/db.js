import {readFile, readdir} from 'node:fs/promises';
import pg from 'pg';

const SCHEMA = 'whatsapp';
const HERE = new URL('./migrations/', import.meta.url);

// Row ids and counts stay far below 2^53, so they can be plain numbers.
pg.types.setTypeParser(pg.types.builtins.INT8, Number);
pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number);
pg.types.setTypeParser(pg.types.builtins.DATE, (day) => day);

/** Needed for a database reached over the internet. Inside Render's private network there is no certificate. */
function encryption(url) {
  const {hostname, searchParams} = new URL(url);
  if (searchParams.get('sslmode') === 'disable' || !hostname.includes('.') || /^(?:localhost|127\.0\.0\.1)$/.test(hostname)) return false;
  return {rejectUnauthorized: searchParams.get('sslmode') === 'verify-full'};
}

/**
 * The database. `q` runs one statement and gives its rows, `one` the first row or null, and `tx` runs several
 * statements that all count or none do.
 */
export function connect(url, {size = 15, log = () => {}} = {}) {
  const address = new URL(url);
  const ssl = encryption(url);
  address.searchParams.delete('sslmode');
  const pool = new pg.Pool({
    connectionString: address.href, ssl, max: size, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 30_000,
    options: `-c search_path=${SCHEMA} -c statement_timeout=60000 -c idle_in_transaction_session_timeout=60000`, application_name: 'sru-whatsapp',
  });
  pool.on('error', (error) => log('database_connection_lost', {reason: error.code || error.name}));

  const on = (client) => ({
    q: async (text, values) => (await client.query(text, values)).rows,
    one: async (text, values) => (await client.query(text, values)).rows[0] ?? null,
    count: async (text, values) => (await client.query(text, values)).rowCount,
  });

  return {
    ...on(pool),
    async tx(work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work(on(client));
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
    waiting: () => pool.waitingCount,
  };
}

/** Brings the tables up to date, one file at a time. Two servers starting together wait for each other. */
export async function migrate(db, {log = () => {}} = {}) {
  const files = (await readdir(HERE)).filter((file) => file.endsWith('.sql')).sort();
  await db.q(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`);
  return db.tx(async (t) => {
    await t.q('SELECT pg_advisory_xact_lock(727001)');
    await t.q('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())');
    const done = new Set((await t.q('SELECT name FROM migrations')).map((row) => row.name));
    const fresh = files.filter((file) => !done.has(file));
    for (const file of fresh) {
      await t.q(await readFile(new URL(file, HERE), 'utf8'));
      await t.q('INSERT INTO migrations (name) VALUES ($1)', [file]);
      log('migrated', {file});
    }
    return fresh;
  });
}
