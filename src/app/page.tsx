import Link from 'next/link';
import { connection } from 'next/server';
import { Heatmap, HeatmapLegend } from '@/components/heatmap';
import { PersonSearch } from '@/components/person-search';
import { PersonSessions } from '@/components/person-sessions';
import { TennisActivity } from '@/components/tennis-activity';
import { YearSelector } from '@/components/year-selector';
import { getActivities } from '@/data/activities';
import {
  allPartners,
  firstActivityYear,
  minutesByDate as getMinutesByDate,
  rangeSummary,
  withPartner,
} from '@/lib/activities';
import {
  buildWeeks,
  formatHours,
  formatMonth,
  formatMonthDay,
  formatMonthName,
  monthRange,
  rollingRange,
  today,
  yearRange,
} from '@/lib/heatmap';
import { homeHref } from '@/lib/links';

export default async function Home({ searchParams }: PageProps<'/'>) {
  // Render per request. Without this the page prerenders at build time, which
  // would freeze both the activity data and `today` at whenever the build ran.
  await connection();

  // Fetched once; every number on the page is computed from this list.
  const activities = await getActivities();

  // One `today` for both, so the queried range and the rendered grid can't disagree.
  const currentDay = today();
  const currentYear = Number(currentDay.slice(0, 4));
  const { day, year, person: personParam } = await searchParams;

  // Only a known name counts. Restricted mode knows none, so it ignores the param.
  const people = allPartners(activities);
  const person = people.find((p) => p === personParam);
  const personSessions = person
    ? withPartner(activities, person).sort((a, b) => b.playedOn.localeCompare(a.playedOn))
    : [];

  // Every year from the first logged session to now, newest first. The newest
  // is the rolling view rather than a calendar year, so selecting it is the
  // same as selecting nothing.
  const firstYear = firstActivityYear(activities) ?? currentYear;
  const years = Array.from(
    { length: Math.max(currentYear - firstYear, 0) + 1 },
    (_, i) => currentYear - i,
  );
  const selectedYear =
    typeof year === 'string' && years.includes(Number(year)) && Number(year) !== currentYear
      ? Number(year)
      : undefined;

  const { from, to } = selectedYear ? yearRange(selectedYear) : rollingRange(currentDay);
  const minutesByDate = getMinutesByDate(activities, from, to);
  const weeks = buildWeeks(minutesByDate, { from, to });

  // The heading counts only the searched person's sessions; the grid's colors
  // still count everyone's.
  const { minutes: totalMinutes } = rangeSummary(person ? personSessions : activities, from, to);

  // A day is selectable only if the grid is actually showing it.
  const selected =
    typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= from && day <= to
      ? day
      : undefined;

  // The default month is the last month in the displayed range, which is the
  // current month here and December once a past year can be selected. A
  // selected day narrows the same component to a single-day range.
  const defaultMonth = to.slice(0, 7);
  const range = selected ? { from: selected, to: selected } : monthRange(defaultMonth);
  const heading = selected
    ? { primary: formatMonthDay(selected), secondary: `, ${selected.slice(0, 4)}` }
    : { primary: formatMonthName(defaultMonth), secondary: ` ${defaultMonth.slice(0, 4)}` };

  const search = <PersonSearch key={person} people={people} selected={person} />;

  return (
    <main className="mx-auto w-full max-w-5xl px-8 py-16">
      <h2 className="text-base">
        {formatHours(totalMinutes)} hours of tennis {person && `with ${person} `}
        {selectedYear ? `in ${selectedYear}` : 'in the last year'}
      </h2>

      {/* The card hugs the grid; the year selector sits flush with the header's right edge. */}
      <div className="mt-2 flex items-start justify-between gap-6">
        <div
          className="min-w-0 rounded-md border p-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <Heatmap
            weeks={weeks}
            selected={selected}
            year={selectedYear}
            person={person}
            personDays={person ? new Set(personSessions.map((a) => a.playedOn)) : undefined}
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted">1 hour of tennis is one activity</span>
            <HeatmapLegend />
          </div>
        </div>

        <YearSelector years={years} selected={selectedYear} person={person} />
      </div>

      {selected && (
        <Link
          href={homeHref({ year: selectedYear, person })}
          scroll={false}
          className="mt-8 inline-block text-sm text-muted hover:underline"
        >
          &larr; Back to {person ? `sessions with ${person}` : formatMonth(defaultMonth)}
        </Link>
      )}

      {person && !selected ? (
        <PersonSessions
          person={person}
          sessions={personSessions}
          currentYear={currentYear}
          search={search}
        />
      ) : (
        <TennisActivity
          activities={activities}
          from={range.from}
          to={range.to}
          heading={heading}
          withSessions={Boolean(selected)}
          search={search}
        />
      )}
    </main>
  );
}
