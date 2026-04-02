import { NextRequest, NextResponse } from 'next/server';
import { getDb, generateId } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function POST(req: NextRequest) {
  seedIfEmpty();
  const db = getDb();
  const body = await req.json();
  const today = new Date().toISOString().split('T')[0];
  const id = generateId();

  // Upsert today's checkin
  const existing = db.prepare('SELECT id FROM checkins WHERE date = ?').get(today) as { id: string } | undefined;

  if (existing) {
    db.prepare(`
      UPDATE checkins SET neck_pain = ?, energy = ?, sleep_hours = ?, notes = ?
      WHERE date = ?
    `).run(body.neck_pain, body.energy, body.sleep_hours, body.notes || null, today);
    const checkin = db.prepare('SELECT * FROM checkins WHERE date = ?').get(today);
    return NextResponse.json(checkin);
  }

  db.prepare(`
    INSERT INTO checkins (id, date, neck_pain, energy, sleep_hours, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, today, body.neck_pain, body.energy, body.sleep_hours, body.notes || null, Date.now());

  const checkin = db.prepare('SELECT * FROM checkins WHERE id = ?').get(id);
  return NextResponse.json(checkin, { status: 201 });
}
