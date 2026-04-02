'use client';

import Link from 'next/link';

const links = [
  { href: '/workouts', label: 'Workout History', icon: '📅', desc: 'View past workouts and progress' },
  { href: '/pt', label: 'PT Protocol', icon: '🩹', desc: 'Daily rehab exercises' },
  { href: '/generate', label: 'Generate Workout', icon: '⚡', desc: 'AI-powered workout generator' },
  { href: '/exercises', label: 'Exercise Library', icon: '📋', desc: 'Browse all exercises' },
  { href: '/prs', label: 'Personal Records', icon: '🏆', desc: 'View and log PRs' },
];

export default function MorePage() {
  return (
    <div className="px-4 py-6">
      <h1 className="text-2xl font-bold mb-4">More</h1>
      <div className="space-y-2">
        {links.map(link => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-4 bg-card rounded-xl border border-border p-4 transition-colors hover:bg-bg"
          >
            <span className="text-2xl">{link.icon}</span>
            <div>
              <p className="font-medium">{link.label}</p>
              <p className="text-sm text-secondary">{link.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 text-center text-xs text-secondary">
        <p>Training Coach v1.0</p>
        <p className="mt-1">Built for Kyle Schildkraut</p>
      </div>
    </div>
  );
}
