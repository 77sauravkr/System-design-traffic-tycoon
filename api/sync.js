/** Stores one encrypted blob per sync key. The server never sees the key or your progress, only data it cannot read.
 *  Needs a Postgres database (Vercel → Storage → Neon), which sets DATABASE_URL. Without it, it answers "not set up". */
import { createHash } from 'node:crypto';

const MAX_BLOB = 3e6;
const MAX_ROWS = 2000; // keeps one stranger from filling a free database
// The Android app. Other websites get no CORS headers, so a browser will not let them call this.
const APP = 'https://localhost';

async function postgres(url) {
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  await sql.query('CREATE TABLE IF NOT EXISTS tycoon_sync (id text PRIMARY KEY, rev integer NOT NULL, blob text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
  return {
    get: async (id) => (await sql.query('SELECT rev, blob FROM tycoon_sync WHERE id = $1', [id]))[0],
    insert: async (id, blob) =>
      (await sql.query(`INSERT INTO tycoon_sync (id, rev, blob) SELECT $1, 1, $2 WHERE (SELECT count(*) FROM tycoon_sync) < ${MAX_ROWS} ON CONFLICT (id) DO NOTHING RETURNING rev`, [id, blob])).length > 0,
    update: async (id, rev, blob) =>
      (await sql.query('UPDATE tycoon_sync SET rev = rev + 1, blob = $3, updated_at = now() WHERE id = $1 AND rev = $2 RETURNING rev', [id, rev, blob])).length > 0,
    remove: async (id) => void (await sql.query('DELETE FROM tycoon_sync WHERE id = $1', [id])),
  };
}

export function createHandler(store) {
  return async function handler(req, res) {
    const send = (status, body) => {
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.setHeader('cache-control', 'no-store');
      res.end(JSON.stringify(body));
    };
    if (req.headers.origin === APP) {
      res.setHeader('access-control-allow-origin', APP);
      res.setHeader('access-control-allow-headers', 'x-sync-id, content-type');
      res.setHeader('access-control-allow-methods', 'GET, PUT, DELETE');
    }
    res.setHeader('vary', 'origin');
    if (req.method === 'OPTIONS') return send(200, {});
    try {
      const db = await store();
      if (!db) return send(503, { error: 'Sync is not set up on the server yet. Use Export and Import below.' });
      const token = String(req.headers['x-sync-id'] || '');
      if (!/^[a-f0-9]{64}$/.test(token)) return send(400, { error: 'Bad request.' });
      const id = createHash('sha256').update(token).digest('hex'); // a leaked table cannot be used to overwrite anyone
      if (req.method === 'GET') {
        const row = await db.get(id);
        return send(200, row ? { rev: row.rev, blob: row.blob } : { rev: 0, blob: null });
      }
      if (req.method === 'DELETE') {
        await db.remove(id);
        return send(200, { rev: 0 });
      }
      if (req.method !== 'PUT') return send(405, { error: 'Method not allowed.' });
      const { rev, blob } = req.body || {};
      if (!Number.isInteger(rev) || rev < 0 || typeof blob !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(blob)) return send(400, { error: 'Bad request.' });
      if (blob.length > MAX_BLOB) return send(413, { error: 'Too much data to sync.' });
      const ok = rev === 0 ? await db.insert(id, blob) : await db.update(id, rev, blob);
      return ok ? send(200, { rev: rev + 1 }) : send(409, { error: 'Changed on another device. Try again.' });
    } catch (e) {
      console.error('sync', e.message);
      return send(500, { error: 'The sync server had a problem.' });
    }
  };
}

let pg;
export default createHandler(() => {
  if (!process.env.DATABASE_URL) return null;
  pg ??= postgres(process.env.DATABASE_URL).catch((e) => {
    pg = undefined;
    throw e;
  });
  return pg;
});
