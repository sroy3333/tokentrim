import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import type { Report } from '../shared/engine';
import type { LeadInput, Workload } from '../shared/schema';

export type Db = DatabaseSync;

export function openDb(file: string): Db {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      workload TEXT NOT NULL,
      report TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_id TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT,
      role TEXT,
      spend_band TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS counters (
      day TEXT NOT NULL,
      name TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, name)
    );
  `);
  return db;
}

export function saveReport(db: Db, id: string, workload: Workload, report: Report): void {
  db.prepare('INSERT INTO reports (id, created_at, workload, report) VALUES (?, ?, ?, ?)').run(
    id,
    report.createdAt,
    JSON.stringify(workload),
    JSON.stringify(report),
  );
}

export function getReport(db: Db, id: string): Report | undefined {
  const row = db.prepare('SELECT report FROM reports WHERE id = ?').get(id) as { report: string } | undefined;
  return row ? (JSON.parse(row.report) as Report) : undefined;
}

export function saveLead(db: Db, lead: LeadInput): void {
  db.prepare(
    'INSERT INTO leads (report_id, email, company, role, spend_band, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(lead.reportId, lead.email, lead.company ?? '', lead.role ?? '', lead.spendBand, new Date().toISOString());
}

/** Counts one use of a named daily quota. Returns false, without counting, once the cap is reached. */
export function consumeDailyQuota(db: Db, name: string, cap: number): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const row = db.prepare('SELECT count FROM counters WHERE day = ? AND name = ?').get(day, name) as
    | { count: number }
    | undefined;
  if ((row?.count ?? 0) >= cap) return false;
  db.prepare(
    'INSERT INTO counters (day, name, count) VALUES (?, ?, 1) ON CONFLICT(day, name) DO UPDATE SET count = count + 1',
  ).run(day, name);
  return true;
}
