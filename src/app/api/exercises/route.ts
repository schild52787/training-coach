import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';
import { KYLE_INJURIES } from '@/lib/injuries';

export async function GET(req: NextRequest) {
  seedIfEmpty();
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');
  const safeForKyle = searchParams.get('safe_for_kyle');

  let query = 'SELECT * FROM exercises';
  const conditions: string[] = [];
  const params: string[] = [];

  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY category, name';

  let exercises = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

  if (safeForKyle === 'true') {
    exercises = exercises.filter(ex => {
      const flags = JSON.parse((ex.injury_flags as string) || '[]') as string[];
      return !flags.some(f => KYLE_INJURIES.includes(f as typeof KYLE_INJURIES[number]));
    });
  }

  return NextResponse.json(exercises);
}
