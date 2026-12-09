import { openDatabase } from '../src/db/connection.js';
import { SQLiteRepository } from '../src/repositories/sqlite.js';

const db = openDatabase();

try {
  const repo = new SQLiteRepository(db);

  const tables = db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"
  ).all();

  const foreignKeys = db.prepare('PRAGMA foreign_keys').get();

  console.log('Database tables:');
  console.log(tables.map((table) => table.name));

  console.log('Foreign keys enabled:', foreignKeys.foreign_keys);

  console.log(
    'SQLite repository loaded:',
    typeof repo.saveEvent === 'function'
  );

  console.log('SQLite verification completed.');
} finally {
  db.close();
}
