import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function GET(req: NextRequest) {
  seedIfEmpty();
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const week = searchParams.get('week');

  let query: string;
  let queryParams: string[];

  if (week) {
    // week=0 is current week, week=1 is last week, etc.
    const weekOffset = parseInt(week, 10);
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() - weekOffset * 7);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);
    query = 'SELECT * FROM workouts WHERE date >= ? AND date < ? ORDER BY date DESC';
    queryParams = [startOfWeek.toISOString().split('T')[0], endOfWeek.toISOString().split('T')[0]];
  } else {
    query = 'SELECT * FROM workouts ORDER BY date DESC LIMIT 30';
    queryParams = [];
  }

  const workouts = db.prepare(query).all(...queryParams);
  return NextResponse.json(workouts);
}

export async function POST(req: NextRequest) {
  seedIfEmpty();
  const db = getDb();
  const body = await req.json();
  const id = generateId();
  const now = Date.now();

  db.prepare(`
    INSERT INTO workouts (id, date, title, type, status, notes, duration_minutes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, body.date, body.title, body.type, body.status || 'planned', body.notes || null, body.duration_minutes || null, now);

  // If exercises are provided, add them
  if (body.exercises && Array.isArray(body.exercises)) {
    const insertWE = db.prepare(`
      INSERT INTO workout_exercises (id, workout_id, exercise_id, sets_planned, sets_completed, order_index)
      VALUES (?, ?, ?, ?, 0, ?)
    `);
    for (let i = 0; i < body.exercises.length; i++) {
      const ex = body.exercises[i];
      insertWE.run(generateId(), id, ex.exercise_id, ex.sets_planned || 3, i);
    }
  }

  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
  return NextResponse.json(workout, { status: 201 });
}
