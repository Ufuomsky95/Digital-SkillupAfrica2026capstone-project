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

export function openDatabase(path = databasePath) {
  const db = new DatabaseSync(path);

  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  const schema = readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  return db;
}
