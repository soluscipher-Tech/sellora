import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';

const migration = filename => readFileSync(
  new URL('../supabase/migrations/' + filename, import.meta.url),'utf8'
);
const database = await PGlite.create();
const socket = new PGLiteSocketServer({
  db: database,
  host: '127.0.0.1',
  port: 0,
  maxConnections: 12
});

try {
  await database.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  // PostgreSQL supplies gen_random_uuid() without pgcrypto.
  await database.exec(migration('20261128085701_sellora_core.sql').replace(
    'create extension if not exists pgcrypto;', ''
  ));
  await database.exec(migration('20261130074432_sellora_app_persistence.sql'));
  await database.exec(migration('20261201210000_sellora_sales_inbox.sql'));
  await database.exec('SET search_path=sellora_app; SET ROLE sellora_app_runtime;');
  await socket.start();
  const child = spawn(process.execPath,['--test','tests/api.test.mjs'],{
    stdio:'inherit',
    env:{
      ...process.env,
      TEST_DATABASE_URL:'postgres://postgres@' + socket.getServerConn() + '/postgres'
    }
  });
  const [exitCode] = await once(child,'exit');
  process.exitCode = exitCode ?? 1;
} finally {
  await socket.stop();
  await database.close();
}
