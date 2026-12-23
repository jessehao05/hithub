import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Activity } from '@/lib/activities';
import { formatDate, formatHoursLabel } from '@/lib/heatmap';
import { homeHref } from '@/lib/links';

/** Every session with one person, across all years, each linking to its day. */
export function PersonSessions({
  person,
  sessions,
  currentYear,
  search,
}: {
  person: string;
  /** Newest first. */
  sessions: Activity[];
  /** Days in this year are on the rolling view, which has no `year` param. */
  currentYear: number;
  /** The search box, on the heading's right. */
  search: ReactNode;
}) {
  const minutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg">Sessions with {person}</h2>
        {search}
      </div>
      <p className="mt-1 text-sm text-muted">
        {formatHoursLabel(minutes)} in {sessions.length}{' '}
        {sessions.length === 1 ? 'session' : 'sessions'}, all years
      </p>

      <ul className="mt-4 border-t" style={{ borderColor: 'var(--border)' }}>
        {sessions.map((session) => {
          const year = Number(session.playedOn.slice(0, 4));
          return (
            <li
              key={session.id}
              className="flex items-baseline gap-4 border-b py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <Link
                href={homeHref({
                  year: year === currentYear ? undefined : year,
                  day: session.playedOn,
                  person,
                })}
                className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                {session.title}
              </Link>
              <span className="shrink-0 text-xs text-muted">{formatDate(session.playedOn)}</span>
              <span className="w-20 shrink-0 text-right text-xs text-muted">
                {formatHoursLabel(session.durationMinutes)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
