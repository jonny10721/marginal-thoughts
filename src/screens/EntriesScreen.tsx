import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import { PageHeader, PrimaryButton, TextButton } from '../components/ui';
import { listEntries } from '../db/entries';
import { dateline, isoDay, monthName, weekday } from '../lib/dates';
import { displayTitle, matches, preview } from '../lib/entry';
import type { Entry } from '../types';

/** Where the reader was, kept while they look at an entry and come back. */
export type EntriesPlace = { search: string; scrollY: number; lastRandomId?: string };

export function EntriesScreen({
  place,
  onOpen,
  onStart,
  onBack,
}: {
  place: RefObject<EntriesPlace>;
  onOpen: (entry: Entry) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState(place.current.search);

  const load = () => {
    setFailed(false);
    listEntries().then(setEntries, () => setFailed(true));
  };
  useEffect(load, []);

  const loaded = entries !== null;
  useLayoutEffect(() => {
    if (loaded) window.scrollTo(0, place.current.scrollY);
  }, [loaded, place]);

  const shown = entries?.filter((e) => matches(e, search));

  return (
    <main className="sheet sheet-dated">
      <PageHeader title="My entries" onBack={onBack} backClassName="-ml-[3.625rem]" />

      {failed && (
        <div role="alert">
          <p className="text-ink-soft">Your entries couldn’t be opened just now.</p>
          <TextButton onClick={load}>Try again</TextButton>
        </div>
      )}

      {entries?.length === 0 && (
        <div>
          <p className="mb-6 font-serif text-lg leading-relaxed text-ink-soft italic">
            Nothing here yet. Whatever you write will be waiting for you here.
          </p>
          <PrimaryButton onClick={onStart}>Start writing</PrimaryButton>
        </div>
      )}

      {!!entries?.length && (
        <>
          <input
            type="search"
            aria-label="Search your entries"
            placeholder="Search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              place.current.search = e.target.value;
            }}
            className="min-h-11 w-full appearance-none rounded-none border-b border-line bg-transparent text-[17px] placeholder:text-muted"
          />
          {entries.length > 1 && !search.trim() && (
            <TextButton
              className="mt-1 no-underline!"
              onClick={() => {
                const entry = pickOld(entries, place.current.lastRandomId);
                place.current.lastRandomId = entry.id;
                place.current.scrollY = window.scrollY;
                onOpen(entry);
              }}
            >
              Open an old one at random
            </TextButton>
          )}
          {shown!.length === 0 && (
            <p className="py-6 text-ink-soft">No entries mention “{search.trim()}”.</p>
          )}
          {byMonth(shown!).map(({ month, entries }) => (
            <section key={month} className="pt-5">
              <h2 className="font-serif text-[17px] text-ink-soft italic">{month}</h2>
              <ul>
                {entries.map((entry, i) => (
                  <li key={entry.id} className="relative min-h-14">
                    {/* The day is written once, beside its first entry. */}
                    {(i === 0 || isoDay(entries[i - 1].createdAt) !== isoDay(entry.createdAt)) && (
                      <div
                        aria-hidden
                        className="pointer-events-none absolute top-2.5 right-[calc(100%+1.375rem)] text-right"
                      >
                        <div className="font-serif text-[22px] leading-tight text-ink-soft">
                          {new Date(entry.createdAt).getDate()}
                        </div>
                        <div className="text-[12px] text-muted">{weekday(entry.createdAt)}</div>
                      </div>
                    )}
                    <button
                      type="button"
                      className="block w-full py-3 text-left active:bg-paper-deep"
                      onClick={() => {
                        place.current.scrollY = window.scrollY;
                        onOpen(entry);
                      }}
                    >
                      <span className="sr-only">{dateline(entry.createdAt)}. </span>
                      <span className="line-clamp-2 font-serif text-[19px] leading-snug [overflow-wrap:anywhere]">
                        {displayTitle(entry)}
                      </span>
                      {entry.promptText && (
                        <span className="mt-1 line-clamp-2 font-serif text-[15px] leading-snug text-muted italic">
                          {entry.promptText}
                        </span>
                      )}
                      {preview(entry) && (
                        <span className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-ink-soft [overflow-wrap:anywhere]">
                          {preview(entry)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </main>
  );
}

/** Any entry but today's and the last one opened this way, unless there are no others. */
export function pickOld(entries: Entry[], lastId?: string, now = Date.now()): Entry {
  const others = entries.filter((e) => e.id !== lastId);
  const old = others.filter((e) => isoDay(e.createdAt) !== isoDay(now));
  const from = old.length ? old : others;
  return from[Math.floor(Math.random() * from.length)];
}

/** Expects newest first, and keeps that order. */
function byMonth(entries: Entry[]) {
  const months: { month: string; entries: Entry[] }[] = [];
  for (const entry of entries) {
    const month = monthName(entry.createdAt);
    const last = months.at(-1);
    if (last?.month === month) last.entries.push(entry);
    else months.push({ month, entries: [entry] });
  }
  return months;
}
