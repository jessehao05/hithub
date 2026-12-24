import { connection } from 'next/server';
import { PersonSearch } from '@/components/person-search';
import { getActivities, isUnlocked } from '@/data/activities';
import { allPartners, withPartner } from '@/lib/activities';
import { formatDate, formatHoursLabel } from '@/lib/heatmap';

export default async function Videos({ searchParams }: PageProps<'/videos'>) {
  // Per request, like the home page, so new rows in Notion show up on reload.
  await connection();

  if (!(await isUnlocked())) {
    return (
      <main className="mx-auto w-full max-w-5xl px-8 py-16">
        <p className="text-sm text-muted">Videos not available.</p>
      </main>
    );
  }

  const activities = await getActivities();
  const { person: personParam } = await searchParams;
  const people = allPartners(activities);
  const person = people.find((p) => p === personParam);

  // Newest first. `sort` is stable, so same-day sessions keep their logged order.
  const videos = (person ? withPartner(activities, person) : activities)
    .filter((a) => a.editedVideoUrl || a.videoUrl)
    .sort((a, b) => b.playedOn.localeCompare(a.playedOn));

  return (
    <main className="mx-auto w-full max-w-5xl px-8 py-16">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base">
          {videos.length} {videos.length === 1 ? 'video' : 'videos'}
          {person && ` with ${person}`}
        </h2>
        <PersonSearch key={person} people={people} selected={person} />
      </div>

      {videos.length > 0 && (
        <ul className="mt-4 border-t" style={{ borderColor: 'var(--border)' }}>
          {videos.map((video) => (
            <li
              key={video.id}
              className="flex items-baseline gap-4 border-b py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <a
                href={video.editedVideoUrl || video.videoUrl!}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                {video.title}
              </a>
              {video.editedVideoUrl && video.videoUrl && (
                <a
                  href={video.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Raw video of ${video.title}`}
                  className="shrink-0 text-xs hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  raw
                </a>
              )}
              <span className="shrink-0 text-xs text-muted">{formatDate(video.playedOn)}</span>
              <span className="w-20 shrink-0 text-right text-xs text-muted">
                {formatHoursLabel(video.durationMinutes)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
