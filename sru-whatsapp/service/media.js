import {createHash} from 'node:crypto';
import {found, Refused} from './check.js';

const MB = 1_048_576;
/** What WhatsApp takes, known by the first bytes of the file and not by its name. */
const KINDS = [
  {kind: 'image', mime: 'image/jpeg', most: 5 * MB, test: (d) => d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff, ends: /\.jpe?g$/i},
  {kind: 'image', mime: 'image/png', most: 5 * MB, test: (d) => d.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), ends: /\.png$/i},
  {kind: 'video', mime: 'video/mp4', most: 16 * MB, test: (d) => d.subarray(4, 8).toString('latin1') === 'ftyp', ends: /\.mp4$/i},
  {kind: 'document', mime: 'application/pdf', most: 16 * MB, test: (d) => d.subarray(0, 5).toString('latin1') === '%PDF-', ends: /\.pdf$/i},
];
export const MAX_UPLOAD = 16 * MB + 65_536;
const KEPT = 25; // days. Meta deletes an upload after 30.

export function createMedia({db, meta}) {
  const media = {
    list: ({kind = null} = {}) => db.q(`SELECT id, name, kind, mime, size, created_by, created_at FROM media
      WHERE deleted_at IS NULL AND ($1::text IS NULL OR kind = $1) ORDER BY id DESC LIMIT 500`, [kind]),

    async add(name, data, actor) {
      const type = KINDS.find((one) => one.test(data));
      if (!type) throw new Refused(415, 'Use a JPG or PNG picture, an MP4 video or a PDF file.');
      if (data.length > type.most) throw new Refused(413, `This ${type.kind === 'image' ? 'picture' : 'file'} is too large. WhatsApp takes at most ${type.most / MB} MB.`);
      const sha256 = createHash('sha256').update(data).digest('hex');
      const same = await db.one('SELECT id, name, kind, mime, size, created_by, created_at FROM media WHERE sha256 = $1 AND deleted_at IS NULL', [sha256]);
      if (same) return {...same, existed: true};
      const clean = (name || 'file').replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, '').slice(0, 120).trim() || 'file';
      const full = type.ends.test(clean) ? clean : `${clean.replace(/\.\w{1,5}$/, '')}.${{'image/jpeg': 'jpg', 'image/png': 'png', 'video/mp4': 'mp4', 'application/pdf': 'pdf'}[type.mime]}`;
      return db.one(`INSERT INTO media (name, kind, mime, size, sha256, data, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, name, kind, mime, size, created_by, created_at`, [full, type.kind, type.mime, data.length, sha256, data, actor]);
    },

    file: async (id) => found(await db.one('SELECT name, kind, mime, data, sha256 FROM media WHERE id = $1', [id]), 'This file'),

    /** Meta's own id for the file. It is uploaded once and used for everyone. */
    async onMeta(id) {
      const row = found(await db.one('SELECT id, kind, name, meta_id, meta_at > now() - make_interval(days => $2) AS fresh FROM media WHERE id = $1 AND deleted_at IS NULL', [id, KEPT]), 'This file');
      if (row.meta_id && row.fresh) return {id: row.meta_id, kind: row.kind, name: row.name};
      const file = await media.file(id);
      const sent = await meta.upload(file);
      if (!sent.id) throw new Refused(502, `WhatsApp did not take the file: ${sent.words || 'please try again.'}`);
      await db.q('UPDATE media SET meta_id = $2, meta_at = now() WHERE id = $1', [id, sent.id]);
      return {id: sent.id, kind: row.kind, name: row.name};
    },

    async remove(id) {
      const used = await db.one(`SELECT name FROM campaigns WHERE media_id = $1 AND status IN ('draft', 'scheduled', 'preparing', 'running', 'paused') LIMIT 1`, [id])
        || await db.one(`SELECT name FROM templates WHERE content->'header'->>'media_id' = $1::text LIMIT 1`, [String(id)]);
      if (used) throw new Refused(409, `“${used.name}” still uses this file.`);
      found(await db.one('UPDATE media SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL RETURNING id', [id]), 'This file');
      // The chats that show it keep working. A file nobody was sent is removed for good.
      await db.q('DELETE FROM media WHERE id = $1 AND NOT EXISTS (SELECT FROM messages WHERE media_id = $1) AND NOT EXISTS (SELECT FROM campaigns WHERE media_id = $1)', [id]);
    },
  };
  return media;
}
