'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition, type KeyboardEvent } from 'react';

/**
 * Find a person by name. Choosing a suggestion sets `?person=` on the current
 * page, and the server does the filtering. Render it with `key={selected}`, so
 * the box starts over whenever the URL's person changes.
 */
export function PersonSearch({
  people,
  selected,
}: {
  /** From `getActivities()`, so empty in restricted mode, which hides the search. */
  people: string[];
  selected?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [text, setText] = useState(selected ?? '');
  const [open, setOpen] = useState(false);
  /** Index of the option the arrow keys are on; -1 for none. */
  const [active, setActive] = useState(-1);

  if (people.length === 0) return null;

  const query = text.trim().toLowerCase();
  // Nothing to suggest until something is typed: not for an empty box, nor one
  // still holding the current person.
  const typed = query !== '' && text !== selected;
  const matches = typed ? people.filter((p) => p.toLowerCase().includes(query)) : [];
  const menuOpen = open && typed;

  // Keeps the year but drops the day, which belonged to the previous view.
  function hrefFor(person?: string) {
    const params = new URLSearchParams(searchParams);
    params.delete('day');
    if (person) params.set('person', person);
    else params.delete('person');
    const search = params.toString();
    return search ? `${pathname}?${search}` : pathname;
  }

  function show() {
    setOpen(true);
    setActive(-1);
  }

  function go(person?: string) {
    setText(person ?? '');
    setOpen(false);
    startTransition(() => router.push(hrefFor(person), { scroll: false }));
  }

  /** Enter takes the highlighted name, a full name in any case, or the only match. */
  function submit() {
    if (menuOpen && matches[active]) return go(matches[active]);
    if (!query) return go();
    const match =
      people.find((p) => p.toLowerCase() === query) ??
      (matches.length === 1 ? matches[0] : undefined);
    if (match) go(match);
    else show();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') setOpen(false);
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (matches.length === 0) return;
    const down = event.key === 'ArrowDown';
    const from = open ? active : -1;
    setOpen(true);
    if (down) setActive((from + 1) % matches.length);
    else setActive(from <= 0 ? matches.length - 1 : from - 1);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-center gap-3 text-sm"
    >
      {selected && (
        <Link href={hrefFor()} scroll={false} className="text-xs text-muted hover:underline">
          Clear
        </Link>
      )}
      <div className="relative w-48">
        <input
          name="person"
          role="combobox"
          aria-label="Find a person"
          aria-autocomplete="list"
          aria-expanded={menuOpen}
          aria-controls="people"
          aria-activedescendant={menuOpen && active >= 0 ? `person-${active}` : undefined}
          placeholder="Find a person"
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            show();
          }}
          onFocus={(e) => {
            e.currentTarget.select();
            show();
          }}
          onClick={() => !open && show()}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={`w-full rounded-md border bg-transparent px-3 py-1.5 outline-none focus:border-[var(--accent)]! ${
            isPending ? 'opacity-60' : ''
          }`}
          style={{ borderColor: 'var(--border)' }}
        />

        {menuOpen && (
          <div
            // Pressing in the menu must not blur the input, which would close it.
            onMouseDown={(e) => e.preventDefault()}
            className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-md border p-1 shadow-lg"
            style={{
              background: 'var(--header)',
              borderColor: 'var(--border)',
              scrollbarWidth: 'thin',
              scrollbarColor: 'var(--node) transparent',
            }}
          >
            <ul id="people" role="listbox" aria-label="People">
              {matches.map((person, i) => (
                <li
                  key={person}
                  id={`person-${i}`}
                  role="option"
                  aria-selected={person === selected}
                  ref={i === active ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                  onClick={() => go(person)}
                  className={`cursor-pointer truncate rounded-md px-2 py-1.5 hover:bg-[var(--node)] ${
                    i === active ? 'bg-[var(--node)]' : ''
                  } ${person === selected ? 'font-semibold' : ''}`}
                >
                  {person}
                </li>
              ))}
            </ul>
            {matches.length === 0 && (
              <p role="status" className="px-2 py-1.5 text-muted">
                No one by that name
              </p>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
