'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Workout {
  id: string;
  date: string;
  title: string;
  type: string;
  status: string;
  duration_minutes: number | null;
}

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/workouts').then(r => r.json()).then(data => {
      setWorkouts(data);
      setLoading(false);
    });
  }, []);

  // Group by month
  const byMonth: Record<string, Workout[]> = {};
  for (const w of workouts) {
    const key = w.date.substring(0, 7); // YYYY-MM
    if (!byMonth[key]) byMonth[key] = [];
    byMonth[key].push(w);
  }

  // Calendar dots for current month
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const workoutDates = new Set(workouts.filter(w => w.status === 'completed').map(w => w.date));

  return (
    <div className="px-4 py-6">
      <h1 className="text-2xl font-bold mb-4">Workout History</h1>

      {/* Calendar dots */}
      <div className="bg-card rounded-xl border border-border p-4 mb-6">
        <h3 className="text-sm font-semibold text-secondary mb-3">
          {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h3>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const hasWorkout = workoutDates.has(dateStr);
            const isToday = day === today.getDate();
            return (
              <div key={day} className={`text-center py-1 ${isToday ? 'ring-1 ring-accent rounded' : ''}`}>
                <span className="text-[10px] text-secondary">{day}</span>
                <div className={`w-2 h-2 rounded-full mx-auto mt-0.5 ${hasWorkout ? 'bg-accent' : 'bg-transparent'}`} />
              </div>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-card rounded-xl border border-border p-4 animate-pulse">
              <div className="h-5 bg-bg rounded w-1/2 mb-2" />
              <div className="h-4 bg-bg rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {workouts.map(w => (
            <Link
              key={w.id}
              href={`/workouts/${w.id}`}
              className="block bg-card rounded-xl border border-border p-4 transition-colors hover:bg-bg"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{w.title}</p>
                  <p className="text-sm text-secondary">
                    {new Date(w.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    {w.duration_minutes ? ` · ${w.duration_minutes}min` : ''}
                  </p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full capitalize ${
                  w.status === 'completed' ? 'bg-green-100 text-safe' :
                  w.status === 'in_progress' ? 'bg-accent-light text-accent' :
                  w.status === 'skipped' ? 'bg-red-100 text-warning' :
                  'bg-gray-100 text-secondary'
                }`}>
                  {w.status.replace('_', ' ')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
