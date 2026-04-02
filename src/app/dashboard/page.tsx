'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Checkin {
  id: string;
  date: string;
  neck_pain: number;
  energy: number;
  sleep_hours: number;
  notes: string | null;
}

interface Stats {
  workoutsThisWeek: number;
  workoutsThisMonth: number;
  totalVolumeLbs: number;
  streakDays: number;
}

interface Workout {
  id: string;
  date: string;
  title: string;
  type: string;
  status: string;
  duration_minutes: number | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [checkin, setCheckin] = useState<Checkin | null | undefined>(undefined);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentWorkouts, setRecentWorkouts] = useState<Workout[]>([]);
  const [todayWorkout, setTodayWorkout] = useState<Workout | null>(null);

  // Check-in form state
  const [neckPain, setNeckPain] = useState(5);
  const [energy, setEnergy] = useState(5);
  const [sleepHours, setSleepHours] = useState(7.5);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/checkin/today').then(r => r.json()).then(setCheckin);
    fetch('/api/stats').then(r => r.json()).then(setStats);
    fetch('/api/workouts').then(r => r.json()).then((workouts: Workout[]) => {
      const today = new Date().toISOString().split('T')[0];
      const todayW = workouts.find(w => w.date === today);
      if (todayW) setTodayWorkout(todayW);
      setRecentWorkouts(workouts.slice(0, 5));
    });
  }, []);

  async function handleCheckin() {
    setSubmitting(true);
    await fetch('/api/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ neck_pain: neckPain, energy, sleep_hours: sleepHours, notes: notes || null }),
    });
    // Generate today's workout
    const type = neckPain > 7 ? 'pt' : 'upper';
    const intensity = energy < 4 ? 'light' : 'moderate';
    const res = await fetch(`/api/generate-workout?type=${type}&intensity=${intensity}`);
    const generated = await res.json();
    // Save the workout
    await fetch('/api/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: new Date().toISOString().split('T')[0],
        title: generated.title,
        type: generated.type,
        status: 'planned',
        exercises: generated.exercises.map((e: { exercise_id: string; sets: number }) => ({
          exercise_id: e.exercise_id,
          sets_planned: e.sets,
        })),
      }),
    });
    router.push('/today');
  }

  const today = new Date();
  const dateStr = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  // Week calendar dots
  const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());

  return (
    <div className="px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-primary">Training Coach</h1>
        <p className="text-secondary text-sm">{dateStr}</p>
      </div>

      {/* Check-in Card */}
      {checkin === undefined ? (
        <div className="bg-card rounded-2xl border border-border p-6 mb-6 animate-pulse">
          <div className="h-6 bg-bg rounded w-1/2 mb-4" />
          <div className="h-4 bg-bg rounded w-3/4" />
        </div>
      ) : checkin === null ? (
        <div className="bg-card rounded-2xl border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold mb-1">How are you feeling today?</h2>
          <p className="text-secondary text-sm mb-5">Complete your check-in to get today&apos;s workout</p>

          <div className="space-y-5">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium">Neck Pain</label>
                <span className={`text-sm font-bold ${neckPain > 7 ? 'text-warning' : neckPain > 5 ? 'text-caution' : 'text-safe'}`}>
                  {neckPain}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={neckPain}
                onChange={e => setNeckPain(parseInt(e.target.value))}
                className="w-full accent-accent"
              />
              <div className="flex justify-between text-xs text-secondary">
                <span>No pain</span>
                <span>Severe</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium">Energy Level</label>
                <span className={`text-sm font-bold ${energy < 4 ? 'text-warning' : energy > 6 ? 'text-safe' : 'text-caution'}`}>
                  {energy}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={energy}
                onChange={e => setEnergy(parseInt(e.target.value))}
                className="w-full accent-accent"
              />
              <div className="flex justify-between text-xs text-secondary">
                <span>Exhausted</span>
                <span>Energized</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium">Sleep</label>
                <span className="text-sm font-bold text-primary">{sleepHours}h</span>
              </div>
              <input
                type="range"
                min={3}
                max={12}
                step={0.5}
                value={sleepHours}
                onChange={e => setSleepHours(parseFloat(e.target.value))}
                className="w-full accent-accent"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">Notes</label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Any symptoms, how you slept..."
                className="w-full border border-border rounded-lg p-3 text-sm bg-bg resize-none"
                rows={2}
              />
            </div>

            <button
              onClick={handleCheckin}
              disabled={submitting}
              className="w-full bg-accent text-white font-semibold py-3 rounded-xl text-base transition-opacity hover:opacity-90 disabled:opacity-50 min-h-[48px]"
            >
              {submitting ? 'Generating workout...' : 'Start Training'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Checked in — show today's workout */}
          {todayWorkout ? (
            <div className="bg-card rounded-2xl border border-border p-5 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-semibold text-lg">{todayWorkout.title}</h2>
                  <p className="text-secondary text-sm capitalize">{todayWorkout.status}</p>
                </div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-accent-light text-accent capitalize">{todayWorkout.type}</span>
              </div>
              <Link
                href="/today"
                className="block w-full bg-accent text-white text-center font-semibold py-3 rounded-xl min-h-[48px] leading-[48px] transition-opacity hover:opacity-90"
              >
                {todayWorkout.status === 'in_progress' ? 'Continue Workout' : 'Start Workout'}
              </Link>
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-border p-5 mb-4">
              <p className="text-secondary mb-3">No workout planned for today</p>
              <Link
                href="/generate"
                className="block w-full bg-accent text-white text-center font-semibold py-3 rounded-xl min-h-[48px] leading-[48px]"
              >
                Generate Workout
              </Link>
            </div>
          )}

          {/* Check-in summary */}
          <div className="bg-card rounded-2xl border border-border p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium text-secondary">Today&apos;s check-in</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                checkin.neck_pain > 7 ? 'bg-red-100 text-warning' :
                checkin.neck_pain > 5 ? 'bg-amber-100 text-caution' :
                'bg-green-100 text-safe'
              }`}>
                Neck: {checkin.neck_pain}/10
              </span>
            </div>
            <div className="flex gap-4 text-sm">
              <span>Energy: <strong>{checkin.energy}/10</strong></span>
              <span>Sleep: <strong>{checkin.sleep_hours}h</strong></span>
            </div>
          </div>
        </>
      )}

      {/* Quick Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-card rounded-xl border border-border p-3 text-center">
            <p className="text-2xl font-bold text-accent">{stats.workoutsThisWeek}</p>
            <p className="text-xs text-secondary">This Week</p>
          </div>
          <div className="bg-card rounded-xl border border-border p-3 text-center">
            <p className="text-2xl font-bold text-accent">{stats.streakDays}</p>
            <p className="text-xs text-secondary">Day Streak</p>
          </div>
          <div className="bg-card rounded-xl border border-border p-3 text-center">
            <p className="text-2xl font-bold text-accent">{stats.totalVolumeLbs > 1000 ? `${(stats.totalVolumeLbs / 1000).toFixed(0)}k` : stats.totalVolumeLbs}</p>
            <p className="text-xs text-secondary">Volume (lbs)</p>
          </div>
        </div>
      )}

      {/* Week Calendar */}
      <div className="bg-card rounded-2xl border border-border p-4 mb-6">
        <h3 className="text-sm font-semibold text-secondary mb-3">This Week</h3>
        <div className="flex justify-between">
          {weekDays.map((day, i) => {
            const dayDate = new Date(startOfWeek);
            dayDate.setDate(startOfWeek.getDate() + i);
            const dayStr = dayDate.toISOString().split('T')[0];
            const workout = recentWorkouts.find(w => w.date === dayStr);
            const isToday = dayStr === today.toISOString().split('T')[0];
            const isPast = dayDate < today && !isToday;
            let dotColor = 'bg-gray-200';
            if (workout?.status === 'completed') dotColor = 'bg-safe';
            else if (workout?.status === 'skipped') dotColor = 'bg-warning';
            else if (workout?.status === 'planned' || workout?.status === 'in_progress') dotColor = 'bg-accent';
            else if (isPast) dotColor = 'bg-rest';

            return (
              <div key={i} className="flex flex-col items-center gap-1">
                <span className={`text-xs font-medium ${isToday ? 'text-accent' : 'text-secondary'}`}>{day}</span>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isToday ? 'ring-2 ring-accent' : ''}`}>
                  <div className={`w-3 h-3 rounded-full ${dotColor}`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-secondary mb-3">Recent Activity</h3>
        <div className="space-y-2">
          {recentWorkouts.slice(0, 3).map(w => (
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
                  'bg-gray-100 text-secondary'
                }`}>
                  {w.status.replace('_', ' ')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/exercises" className="bg-card rounded-xl border border-border p-4 text-center transition-colors hover:bg-bg">
          <span className="text-2xl">📋</span>
          <p className="text-sm font-medium mt-1">Exercises</p>
        </Link>
        <Link href="/prs" className="bg-card rounded-xl border border-border p-4 text-center transition-colors hover:bg-bg">
          <span className="text-2xl">🏆</span>
          <p className="text-sm font-medium mt-1">View PRs</p>
        </Link>
        <Link href="/pt" className="bg-card rounded-xl border border-border p-4 text-center transition-colors hover:bg-bg">
          <span className="text-2xl">🩹</span>
          <p className="text-sm font-medium mt-1">PT Protocol</p>
        </Link>
        <Link href="/generate" className="bg-card rounded-xl border border-border p-4 text-center transition-colors hover:bg-bg">
          <span className="text-2xl">⚡</span>
          <p className="text-sm font-medium mt-1">Generate Workout</p>
        </Link>
      </div>
    </div>
  );
}
