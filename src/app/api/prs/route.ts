import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function GET() {
  seedIfEmpty();
  const db = getDb();
  const prs = db.prepare(`
    SELECT pr.*, e.name as exercise_name, e.category, e.muscle_primary
    FROM personal_records pr
    JOIN exercises e ON pr.exercise_id = e.id
    ORDER BY pr.achieved_date DESC
  `).all();
  return NextResponse.json(prs);
}

export async function POST(req: NextRequest) {
  seedIfEmpty();
  const db = getDb();
  const body = await req.json();
  const id = generateId();

  db.prepare(`
    INSERT INTO personal_records (id, exercise_id, weight_lbs, reps, achieved_date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, body.exercise_id, body.weight_lbs, body.reps, body.achieved_date || new Date().toISOString().split('T')[0], body.notes || null);

  const pr = db.prepare(`
    SELECT pr.*, e.name as exercise_name
    FROM personal_records pr
    JOIN exercises e ON pr.exercise_id = e.id
    WHERE pr.id = ?
  `).get(id);

  return NextResponse.json(pr, { status: 201 });
}
