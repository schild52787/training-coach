import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { seedIfEmpty } from '@/lib/seed';

export async function GET() {
  seedIfEmpty();
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const checkin = db.prepare('SELECT * FROM checkins WHERE date = ?').get(today);
  return NextResponse.json(checkin || null);
}
