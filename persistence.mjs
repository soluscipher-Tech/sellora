import {AsyncLocalStorage} from 'node:async_hooks';
import {rootCertificates} from 'node:tls';
import supabaseRoot from './supabase-ca.mjs';

export async function postgresPersistence(connectionString) {
  const url = new URL(connectionString);
  const local = ['127.0.0.1','localhost','[::1]'].includes(url.hostname);
  const supabasePooler = url.hostname.endsWith('.pooler.supabase.com');
  const ssl = supabasePooler ? {ca: [...rootCertificates, supabaseRoot], rejectUnauthorized: true} : undefined;
  if (supabasePooler) {
    // pg's URI TLS parameters take precedence over the explicit SSL object.
    for (const key of ['sslmode','ssl','sslcert','sslkey','sslrootcert','uselibpqcompat']) {
      url.searchParams.delete(key);
    }
  } else if (!local) {
    url.searchParams.delete('uselibpqcompat');
    url.searchParams.set('sslmode','verify-full');
  }
  const {Pool} = await import('pg');
  const pool = new Pool({
    connectionString: url.toString(),
    ...(ssl && {ssl}),
    max: 5,
    connectionTimeoutMillis: 5000,
    statement_timeout: 10000,
    options: '-c search_path=sellora_app'
  });
  pool.on('error', error => console.error('Idle database connection failed', error.code ?? error.name));
  const transactionClient = new AsyncLocalStorage();

  const query = (sql, values) => {
    let index = 0;
    return (transactionClient.getStore() ?? pool).query(
      sql.replaceAll('?', () => '$' + ++index), values
    );
  };

  return {
    prepare(sql) {
      return {
        get: async (...values) => (await query(sql, values)).rows[0],
        all: async (...values) => (await query(sql, values)).rows,
        run: async (...values) => ({changes: (await query(sql, values)).rowCount})
      };
    },
    async transaction(action) {
      const client = await pool.connect();
      let discard = false;
      try {
        await client.query('BEGIN');
        const result = await transactionClient.run(client, action);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        try {
          await client.query('ROLLBACK');
        } catch {
          discard = true;
        }
        throw error;
      } finally {
        client.release(discard);
      }
    },
    close: () => pool.end()
  };
}
