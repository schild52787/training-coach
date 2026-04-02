import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuid } from 'uuid';

const DB_PATH = path.join(process.cwd(), 'training-coach.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    initSchema(_db);
  }
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      equipment TEXT NOT NULL,
      muscle_primary TEXT NOT NULL,
      muscle_secondary TEXT,
      injury_flags TEXT DEFAULT '[]',
      injury_safe_notes TEXT,
      instructions TEXT,
      is_pt_exercise INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'planned',
      notes TEXT,
      duration_minutes INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workout_exercises (
      id TEXT PRIMARY KEY,
      workout_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      sets_planned INTEGER NOT NULL,
      sets_completed INTEGER DEFAULT 0,
      order_index INTEGER NOT NULL,
      FOREIGN KEY (workout_id) REFERENCES workouts(id),
      FOREIGN KEY (exercise_id) REFERENCES exercises(id)
    );

    CREATE TABLE IF NOT EXISTS sets (
      id TEXT PRIMARY KEY,
      workout_exercise_id TEXT NOT NULL,
      set_number INTEGER NOT NULL,
      weight_lbs REAL,
      reps INTEGER,
      rpe REAL,
      notes TEXT,
      completed_at INTEGER,
      FOREIGN KEY (workout_exercise_id) REFERENCES workout_exercises(id)
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL UNIQUE,
      neck_pain INTEGER DEFAULT 5,
      energy INTEGER DEFAULT 5,
      sleep_hours REAL,
      notes TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS personal_records (
      id TEXT PRIMARY KEY,
      exercise_id TEXT NOT NULL,
      weight_lbs REAL NOT NULL,
      reps INTEGER NOT NULL,
      achieved_date TEXT NOT NULL,
      notes TEXT,
      FOREIGN KEY (exercise_id) REFERENCES exercises(id)
    );
  `);
}

export function generateId(): string {
  return uuid();
}
