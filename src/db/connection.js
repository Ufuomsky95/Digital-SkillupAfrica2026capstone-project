import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = dirname(fileURLToPath(import.meta.url));

const databasePath = resolve(
  currentDirectory,
  '../../data/ticketing.sqlite'
);

const schemaPath = resolve(currentDirectory, 'schema.sql');

export function migrateDatabase(db) {
  const columns = db.prepare(`
    PRAGMA table_info(users)
  `).all();

  const existingColumns = new Set(
    columns.map((column) => column.name)
  );

  if (!existingColumns.has('password_hash')) {
    db.exec(`
      ALTER TABLE users
      ADD COLUMN password_hash TEXT
    `);
  }

  if (!existingColumns.has('role')) {
    db.exec(`
      ALTER TABLE users
      ADD COLUMN role TEXT NOT NULL DEFAULT 'attendee'
      CHECK (role IN ('attendee', 'organizer', 'staff'))
    `);
  }
}

export function openDatabase(path = databasePath) {
  const db = new DatabaseSync(path);

  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  const schema = readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  migrateDatabase(db);

  return db;
}
