import { Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import {
  IconButton,
  Modal,
  PageHeader,
  PrimaryButton,
  QuietButton,
  TextButton,
} from '../components/ui';
import { deleteEntry, listEntries } from '../db/entries';
import { clearStash } from '../db/recovery';
import { friendlyDate } from '../lib/dates';
import { displayTitle, matches, preview } from '../lib/entry';
import type { Entry } from '../types';

/** Where the reader was, kept while they look at an entry and come back. */
export type EntriesPlace = { search: string; scrollY: number };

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
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);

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

  const confirmDelete = async () => {
    const { id } = deleting!;
    try {
      await deleteEntry(id);
      clearStash(id);
      setEntries((all) => all!.filter((e) => e.id !== id));
      setDeleting(null);
    } catch {
      setDeleteFailed(true);
    }
  };

  return (
    <main className="sheet">
      <PageHeader title="My entries" onBack={onBack} />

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
            className="mb-2 min-h-11 w-full appearance-none rounded-none border-b border-line bg-transparent text-[17px] placeholder:text-muted"
          />
          {shown!.length === 0 && (
            <p className="py-6 text-ink-soft">No entries mention “{search.trim()}”.</p>
          )}
          <ul className="divide-y divide-line">
            {shown!.map((entry) => (
              <li key={entry.id} className="flex items-start gap-1">
                <button
                  type="button"
                  className="min-w-0 grow py-4 text-left active:bg-paper-deep"
                  onClick={() => {
                    place.current.scrollY = window.scrollY;
                    onOpen(entry);
                  }}
                >
                  <span className="block truncate font-serif text-lg">{displayTitle(entry)}</span>
                  {preview(entry) && (
                    <span className="mt-0.5 line-clamp-2 text-[15px] leading-relaxed text-ink-soft">
                      {preview(entry)}
                    </span>
                  )}
                  <span className="mt-1.5 block text-[13px] text-muted">
                    {friendlyDate(entry.createdAt)}
                  </span>
                </button>
                <IconButton
                  label={`Delete “${displayTitle(entry)}”`}
                  className="mt-3 -mr-3 text-muted"
                  onClick={() => {
                    setDeleteFailed(false);
                    setDeleting(entry);
                  }}
                >
                  <Trash2 size={17} strokeWidth={1.5} aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
        </>
      )}

      {deleting && (
        <Modal title="Delete this entry?" onClose={() => setDeleting(null)}>
          <p className="mb-5 text-[15px] leading-relaxed text-ink-soft">
            {deleteFailed
              ? 'It couldn’t be deleted just now, so it’s still here.'
              : `“${displayTitle(deleting)}” will be gone for good.`}
          </p>
          <div className="flex flex-col gap-2">
            <QuietButton autoFocus onClick={() => setDeleting(null)}>
              Keep it
            </QuietButton>
            <QuietButton className="text-danger!" onClick={() => void confirmDelete()}>
              {deleteFailed ? 'Try again' : 'Delete'}
            </QuietButton>
          </div>
        </Modal>
      )}
    </main>
  );
}
