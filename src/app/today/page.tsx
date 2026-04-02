'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface SetData {
  id: string;
  set_number: number;
  weight_lbs: number | null;
  reps: number | null;
  rpe: number | null;
  notes: string | null;
  completed_at: number | null;
}

interface WorkoutExercise {
  id: string;
  exercise_id: string;
  name: string;
  category: string;
  equipment: string;
  muscle_primary: string;
  injury_flags: string;
  injury_safe_notes: string | null;
  sets_planned: number;
  sets_completed: number;
  sets: SetData[];
  prevPerformance: Array<{ weight_lbs: number; reps: number }>;
}

interface WorkoutDetail {
  id: string;
  date: string;
  title: string;
  type: string;
  status: string;
  duration_minutes: number | null;
  exercises: WorkoutExercise[];
}

export default function TodayPage() {
  const router = useRouter();
  const [workout, setWorkout] = useState<WorkoutDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null);
  const [restTimer, setRestTimer] = useState<number | null>(null);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [sessionRating, setSessionRating] = useState(4);
  const [sessionNotes, setSessionNotes] = useState('');
  const [prToast, setPrToast] = useState<string | null>(null);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadTodayWorkout = useCallback(async () => {
    const res = await fetch('/api/workouts');
    const workouts = await res.json();
    const today = new Date().toISOString().split('T')[0];
    const todayWorkout = workouts.find((w: { date: string }) => w.date === today);

    if (todayWorkout) {
      const detail = await fetch(`/api/workouts/${todayWorkout.id}`).then(r => r.json());
      setWorkout(detail);
      if (detail.exercises.length > 0) {
        setExpandedExercise(detail.exercises[0].id);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTodayWorkout();
  }, [loadTodayWorkout]);

  // Elapsed timer
  useEffect(() => {
    if (workout?.status === 'in_progress' && !startTime) {
      setStartTime(Date.now());
    }
    if (startTime) {
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
      return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }
  }, [workout?.status, startTime]);

  // Rest timer countdown
  useEffect(() => {
    if (restTimer !== null && restTimer > 0) {
      const t = setTimeout(() => setRestTimer(restTimer - 1), 1000);
      return () => clearTimeout(t);
    }
    if (restTimer === 0) {
      setTimeout(() => setRestTimer(null), 3000);
    }
  }, [restTimer]);

  async function startWorkout() {
    if (!workout) return;
    await fetch(`/api/workouts/${workout.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'in_progress' }),
    });
    setStartTime(Date.now());
    setWorkout(prev => prev ? { ...prev, status: 'in_progress' } : null);
  }

  async function logSet(workoutExerciseId: string, weight: number, reps: number, rpe: number) {
    const res = await fetch('/api/sets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workout_exercise_id: workoutExerciseId, weight_lbs: weight, reps, rpe }),
    });
    const data = await res.json();
    if (data.isPR) {
      setPrToast(workout?.exercises.find(e => e.id === workoutExerciseId)?.name || 'Exercise');
      setTimeout(() => setPrToast(null), 3000);
    }
    setPulseId(workoutExerciseId);
    setTimeout(() => setPulseId(null), 600);
    setRestTimer(90);
    // Reload workout data
    if (workout) {
      const detail = await fetch(`/api/workouts/${workout.id}`).then(r => r.json());
      setWorkout(detail);
    }
  }

  async function finishWorkout() {
    if (!workout) return;
    const duration = startTime ? Math.round((Date.now() - startTime) / 60000) : 0;
    await fetch(`/api/workouts/${workout.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed', duration_minutes: duration, notes: sessionNotes || null }),
    });
    router.push('/dashboard');
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  if (loading) {
    return (
      <div className="px-4 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-card rounded w-1/2" />
          <div className="h-40 bg-card rounded-xl" />
          <div className="h-40 bg-card rounded-xl" />
        </div>
      </div>
    );
  }

  if (!workout) {
    return (
      <div className="px-4 py-6 text-center">
        <div className="bg-card rounded-2xl border border-border p-8 mt-8">
          <p className="text-4xl mb-4">💪</p>
          <h2 className="text-lg font-semibold mb-2">No workout planned</h2>
          <p className="text-secondary mb-4">Generate a workout to get started</p>
          <Link
            href="/generate"
            className="inline-block bg-accent text-white font-semibold py-3 px-6 rounded-xl min-h-[48px]"
          >
            Generate Workout
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-4 pb-32">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">{workout.title}</h1>
          <p className="text-secondary text-sm capitalize">{workout.type} · {workout.status.replace('_', ' ')}</p>
        </div>
        {workout.status === 'in_progress' && (
          <div className="text-right">
            <p className="text-2xl font-mono font-bold text-accent">{formatTime(elapsed)}</p>
            <p className="text-xs text-secondary">elapsed</p>
          </div>
        )}
      </div>

      {/* Start button */}
      {workout.status === 'planned' && (
        <button
          onClick={startWorkout}
          className="w-full bg-accent text-white font-semibold py-3 rounded-xl mb-4 min-h-[48px] text-base"
        >
          Start Workout
        </button>
      )}

      {/* Exercises */}
      <div className="space-y-3">
        {workout.exercises.map((we) => {
          const flags = JSON.parse(we.injury_flags || '[]') as string[];
          const hasWarning = we.injury_safe_notes && flags.length === 0;
          const isExpanded = expandedExercise === we.id;
          const completionPct = we.sets_planned > 0 ? (we.sets_completed / we.sets_planned) * 100 : 0;

          return (
            <div key={we.id} className={`bg-card rounded-xl border border-border overflow-hidden ${pulseId === we.id ? 'pulse-complete' : ''}`}>
              {/* Progress bar */}
              <div className="h-1 bg-gray-100">
                <div className="h-full bg-accent transition-all duration-300" style={{ width: `${completionPct}%` }} />
              </div>

              {/* Header */}
              <button
                onClick={() => setExpandedExercise(isExpanded ? null : we.id)}
                className="w-full p-4 text-left"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{we.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-bg text-secondary capitalize">{we.muscle_primary}</span>
                      <span className="text-xs text-secondary">{we.sets_completed}/{we.sets_planned} sets</span>
                    </div>
                  </div>
                  <svg className={`w-5 h-5 text-secondary transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                  </svg>
                </div>
              </button>

              {/* Injury note */}
              {we.injury_safe_notes && (
                <div className={`mx-4 mb-2 px-3 py-2 rounded-lg text-xs ${hasWarning ? 'bg-amber-50 text-caution' : 'bg-green-50 text-safe'}`}>
                  ⚠️ {we.injury_safe_notes}
                </div>
              )}

              {/* Expanded content */}
              {isExpanded && (
                <div className="px-4 pb-4">
                  {/* Previous performance */}
                  {we.prevPerformance.length > 0 && (
                    <p className="text-xs text-secondary mb-3">
                      Last time: {we.prevPerformance.map(p => `${p.weight_lbs}×${p.reps}`).slice(0, 3).join(', ')}
                    </p>
                  )}

                  {/* Logged sets */}
                  {we.sets.length > 0 && (
                    <div className="space-y-1 mb-3">
                      {we.sets.map(s => (
                        <div key={s.id} className="flex items-center gap-3 text-sm">
                          <span className="text-safe">✓</span>
                          <span className="line-through text-secondary">
                            Set {s.set_number}: {s.weight_lbs} lbs × {s.reps} reps
                            {s.rpe ? ` @ RPE ${s.rpe}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Log new set */}
                  {workout.status === 'in_progress' && we.sets_completed < we.sets_planned && (
                    <SetLogger
                      workoutExerciseId={we.id}
                      setNumber={we.sets_completed + 1}
                      defaultWeight={we.sets.length > 0 ? we.sets[we.sets.length - 1].weight_lbs || 0 : (we.prevPerformance[0]?.weight_lbs || 0)}
                      defaultReps={we.sets.length > 0 ? we.sets[we.sets.length - 1].reps || 0 : (we.prevPerformance[0]?.reps || 0)}
                      onLog={logSet}
                    />
                  )}

                  {we.sets_completed >= we.sets_planned && (
                    <p className="text-center text-safe text-sm font-medium">All sets complete ✓</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Actions */}
      {workout.status === 'in_progress' && (
        <div className="fixed bottom-16 left-0 right-0 bg-card border-t border-border p-4 z-40">
          <div className="max-w-lg mx-auto flex gap-3">
            <Link
              href={`/exercises?addTo=${workout.id}`}
              className="flex-1 border border-border text-primary text-center font-medium py-3 rounded-xl min-h-[48px]"
            >
              + Add Exercise
            </Link>
            <button
              onClick={() => setShowFinishModal(true)}
              className="flex-1 bg-accent text-white font-semibold py-3 rounded-xl min-h-[48px]"
            >
              Finish Workout
            </button>
          </div>
        </div>
      )}

      {/* Rest Timer */}
      {restTimer !== null && (
        <div
          onClick={() => setRestTimer(null)}
          className="fixed bottom-36 left-1/2 -translate-x-1/2 bg-primary text-white px-6 py-3 rounded-full shadow-lg z-50 cursor-pointer"
        >
          {restTimer > 0 ? (
            <span className="font-mono text-lg">Rest: {formatTime(restTimer)}</span>
          ) : (
            <span className="text-lg font-medium">Time&apos;s up! 🔔</span>
          )}
        </div>
      )}

      {/* PR Toast */}
      {prToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-amber-100 text-amber-800 px-6 py-3 rounded-full shadow-lg z-50 toast-enter">
          <span className="pr-star inline-block mr-2">⭐</span>
          New PR! 🏆 {prToast}
        </div>
      )}

      {/* Finish Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
          <div className="bg-card w-full rounded-t-3xl p-6 max-w-lg mx-auto">
            <h2 className="text-xl font-bold mb-2">Finish Workout</h2>
            <p className="text-secondary mb-4">Duration: {formatTime(elapsed)}</p>

            <div className="mb-4">
              <label className="text-sm font-medium block mb-2">Rate this session</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    onClick={() => setSessionRating(star)}
                    className={`text-3xl ${star <= sessionRating ? 'text-amber-400' : 'text-gray-200'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="text-sm font-medium block mb-1">Notes</label>
              <textarea
                value={sessionNotes}
                onChange={e => setSessionNotes(e.target.value)}
                placeholder="How did the session feel?"
                className="w-full border border-border rounded-lg p-3 text-sm bg-bg resize-none"
                rows={3}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowFinishModal(false)}
                className="flex-1 border border-border py-3 rounded-xl font-medium min-h-[48px]"
              >
                Cancel
              </button>
              <button
                onClick={finishWorkout}
                className="flex-1 bg-accent text-white py-3 rounded-xl font-semibold min-h-[48px]"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SetLogger({
  workoutExerciseId,
  setNumber,
  defaultWeight,
  defaultReps,
  onLog,
}: {
  workoutExerciseId: string;
  setNumber: number;
  defaultWeight: number;
  defaultReps: number;
  onLog: (weId: string, weight: number, reps: number, rpe: number) => void;
}) {
  const [weight, setWeight] = useState(defaultWeight);
  const [reps, setReps] = useState(defaultReps);
  const [rpe, setRpe] = useState(7);

  return (
    <div className="bg-bg rounded-lg p-3">
      <p className="text-xs text-secondary mb-2">Set {setNumber}</p>
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <label className="text-[10px] text-secondary uppercase">Weight</label>
          <input
            type="number"
            value={weight}
            onChange={e => setWeight(parseFloat(e.target.value) || 0)}
            className="w-full border border-border rounded-lg p-2 bg-card"
            step={5}
          />
        </div>
        <div className="flex-1">
          <label className="text-[10px] text-secondary uppercase">Reps</label>
          <input
            type="number"
            value={reps}
            onChange={e => setReps(parseInt(e.target.value) || 0)}
            className="w-full border border-border rounded-lg p-2 bg-card"
          />
        </div>
        <div className="flex-1">
          <label className="text-[10px] text-secondary uppercase">RPE</label>
          <input
            type="number"
            value={rpe}
            onChange={e => setRpe(parseFloat(e.target.value) || 0)}
            className="w-full border border-border rounded-lg p-2 bg-card"
            min={1}
            max={10}
            step={0.5}
          />
        </div>
        <button
          onClick={() => onLog(workoutExerciseId, weight, reps, rpe)}
          className="bg-accent text-white p-2 rounded-lg min-w-[44px] min-h-[44px] flex items-center justify-center mt-3"
        >
          ✓
        </button>
      </div>
    </div>
  );
}
