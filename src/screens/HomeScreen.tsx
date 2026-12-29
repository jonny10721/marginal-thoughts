import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { IconButton, PrimaryButton, QuietButton, TextButton } from '../components/ui';
import { latestEntrySince, listEntries } from '../db/entries';
import { getSetting, setSetting } from '../db/settings';
import { entriesToBackUp, SNOOZE_FOR } from '../lib/backupReminder';
import { opening } from '../lib/entry';
import { shouldSuggestInstall } from '../lib/platform';
import type { Entry } from '../types';

const RECENT = 24 * 60 * 60 * 1000;
const NOTE_KEY = 'mt-install-note-closed';

export function HomeScreen(props: {
  onStart: () => void;
  onPrompt: () => void;
  onContinue: (entry: Entry) => void;
  onEntries: () => void;
  onTimer: () => void;
  onSettings: () => void;
  onUpdate: (() => void) | null;
}) {
  const [recent, setRecent] = useState<Entry | null>(null);
  useEffect(() => {
    // Without this link Home still works, so a read error is left for the
    // screens that need the data to report.
    latestEntrySince(Date.now() - RECENT).then(setRecent, () => {});
  }, []);

  return (
    <main className="sheet flex flex-col">
      <InstallNote />
      <div className="flex grow flex-col justify-center py-6">
        <h1 className="font-serif text-[clamp(2.75rem,13vw,4.25rem)] leading-[1.02] tracking-[-0.02em]">
          Marginal
          <br />
          Thoughts
        </h1>
        <p className="mt-4 font-serif text-lg text-ink-soft italic">A little room to think.</p>

        <div className="mt-10 flex max-w-sm flex-col gap-3">
          <PrimaryButton className="min-h-[76px] font-serif text-2xl" onClick={props.onStart}>
            Start writing
          </PrimaryButton>
          <QuietButton onClick={props.onPrompt}>Write with a prompt</QuietButton>
          {/* Keeps its height, so nothing moves under a thumb when it appears. */}
          <div className="h-[4.75rem]">
            {recent && (
              <button
                type="button"
                className="w-full pt-2.5 text-left active:opacity-70"
                onClick={() => props.onContinue(recent)}
              >
                <span className="block text-[13px] text-muted">Pick up where you left off</span>
                <span className="mt-0.5 line-clamp-2 font-serif text-[17px] leading-snug italic">
                  {opening(recent)}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Also keeps its height, for the same reason. */}
      <div className="h-11">
        <BackupNote onOpen={props.onSettings} />
      </div>
      <nav className="flex flex-wrap gap-x-6" aria-label="More">
        <TextButton className="no-underline!" onClick={props.onEntries}>My entries</TextButton>
        <TextButton className="no-underline!" onClick={props.onTimer}>Writing timer</TextButton>
        <TextButton className="no-underline!" onClick={props.onSettings}>Settings</TextButton>
        {props.onUpdate && (
          <TextButton onClick={props.onUpdate}>Update to the new version</TextButton>
        )}
      </nav>
    </main>
  );
}

function BackupNote({ onOpen }: { onOpen: () => void }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    Promise.all([listEntries(), getSetting('lastBackupAt'), getSetting('backupNoteSnoozedUntil')])
      .then(([entries, last, snoozed]) => setCount(entriesToBackUp(entries, last, snoozed)))
      .catch(() => {});
  }, []);
  if (!count) return null;
  return (
    <div className="flex items-center text-[15px] text-ink-soft">
      <button
        type="button"
        className="min-h-11 text-left font-serif italic active:text-ink"
        onClick={onOpen}
      >
        {count} entries aren’t backed up yet
      </button>
      <IconButton
        label="Not now"
        onClick={() => {
          setCount(0);
          void setSetting('backupNoteSnoozedUntil', Date.now() + SNOOZE_FOR).catch(() => {});
        }}
      >
        <X size={16} strokeWidth={1.5} aria-hidden />
      </IconButton>
    </div>
  );
}

function InstallNote() {
  const [open, setOpen] = useState(() => {
    try {
      return shouldSuggestInstall() && !localStorage.getItem(NOTE_KEY);
    } catch {
      return shouldSuggestInstall();
    }
  });
  if (!open) return null;
  return (
    <aside className="mt-4 flex items-start gap-1 rounded-[3px] bg-paper-deep py-2 pr-1 pl-4">
      <p className="grow py-1.5 text-[15px] leading-relaxed">
        Before you write, add this to your Home Screen: tap Share, then Add to Home Screen. Writing
        you do here in Safari won’t appear in the Home Screen app.
      </p>
      <IconButton
        label="Close this note"
        onClick={() => {
          setOpen(false);
          try {
            localStorage.setItem(NOTE_KEY, '1');
          } catch {
            // It will show again next time.
          }
        }}
      >
        <X size={18} strokeWidth={1.5} aria-hidden />
      </IconButton>
    </aside>
  );
}
