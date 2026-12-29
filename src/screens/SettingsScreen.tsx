import { useEffect, useState, type ReactNode } from 'react';
import { Modal, PageHeader, PrimaryButton, QuietButton } from '../components/ui';
import { addEntries, listEntries } from '../db/entries';
import { getSetting, setSetting } from '../db/settings';
import {
  BackupError,
  backupFilename,
  createBackup,
  deliverFile,
  parseBackup,
  planMerge,
  type Backup,
  type MergePlan,
} from '../lib/backup';
import { friendlyDate } from '../lib/dates';
import { readableExport, readableFilename } from '../lib/readable';
import { readTextSize, storeTextSize, type TextSize } from '../lib/textSize';
import type { Entry, ThemeChoice } from '../types';

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const TEXT_SIZES: { value: TextSize; label: string }[] = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

const count = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;

type Notice = { kind: 'ok' | 'problem'; text: string };

export function SettingsScreen({
  theme,
  onTheme,
  onBack,
}: {
  theme: ThemeChoice;
  onTheme: (choice: ThemeChoice) => void;
  onBack: () => void;
}) {
  // Loaded ahead of the tap: iOS only opens the share sheet straight from a tap.
  const [data, setData] = useState<{ entries: Entry[]; recentPromptIds: string[] } | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [readableNotice, setReadableNotice] = useState<Notice | null>(null);
  const [textSize, setTextSize] = useState(readTextSize);
  const [restoring, setRestoring] = useState<{ backup: Backup; plan: MergePlan } | null>(null);

  const load = async () => {
    try {
      const [entries, recentPromptIds, last] = await Promise.all([
        listEntries(),
        getSetting('recentPromptIds'),
        getSetting('lastBackupAt'),
      ]);
      setData({ entries, recentPromptIds });
      setLastBackupAt(last);
    } catch {
      setNotice({ kind: 'problem', text: 'Your entries couldn’t be opened just now.' });
    }
  };
  useEffect(() => void load(), []);

  const backUp = async () => {
    if (!data) return;
    const now = Date.now();
    const backup = createBackup(data.entries, { theme, recentPromptIds: data.recentPromptIds }, now);
    const file = new File([JSON.stringify(backup, null, 2)], backupFilename(now), {
      type: 'application/json',
    });
    try {
      const result = await deliverFile(file);
      if (result === 'cancelled') return;
      setNotice({
        kind: 'ok',
        text:
          result === 'shared'
            ? `Backed up ${count(data.entries.length)}.`
            : `Saved ${count(data.entries.length)} to your downloads.`,
      });
      setLastBackupAt(now);
      await setSetting('lastBackupAt', now);
    } catch {
      setNotice({ kind: 'problem', text: 'The backup couldn’t be made. Please try again.' });
    }
  };

  const saveReadable = async () => {
    if (!data) return;
    const file = new File([readableExport(data.entries)], readableFilename(), {
      type: 'text/plain',
    });
    try {
      const result = await deliverFile(file);
      if (result === 'cancelled') return;
      setReadableNotice({
        kind: 'ok',
        text: `${result === 'shared' ? 'Saved' : 'Downloaded'} ${count(data.entries.length)}.`,
      });
    } catch {
      setReadableNotice({ kind: 'problem', text: 'The file couldn’t be made. Please try again.' });
    }
  };

  const chooseFile = async (file: File) => {
    setNotice(null);
    try {
      const backup = parseBackup(await file.text());
      setRestoring({ backup, plan: planMerge(await listEntries(), backup.entries) });
    } catch (error) {
      setNotice({
        kind: 'problem',
        text:
          error instanceof BackupError
            ? error.message
            : 'That file couldn’t be read, so nothing was restored.',
      });
    }
  };

  const restore = async () => {
    const { backup, plan } = restoring!;
    setRestoring(null);
    try {
      await addEntries(plan.add);
      if (theme === 'auto') onTheme(backup.settings.theme);
      setNotice({ kind: 'ok', text: `Restored ${count(plan.add.length)}.` });
      await load();
    } catch {
      setNotice({ kind: 'problem', text: 'The restore didn’t work, so nothing was changed.' });
    }
  };

  return (
    <main className="sheet">
      <PageHeader title="Settings" onBack={onBack} />

      <Section title="Backups">
        <p>
          Everything you write stays on this device, in this app. It isn’t sent anywhere, and it
          isn’t copied anywhere either. Losing your phone, removing the app, or clearing its website
          data can erase your writing, so save a backup now and then.
        </p>
        <p className="mt-3 text-ink">
          {lastBackupAt ? `Last backed up: ${friendlyDate(lastBackupAt)}` : 'Not backed up yet'}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <PrimaryButton disabled={!data} onClick={() => void backUp()}>
            Save a backup
          </PrimaryButton>
          <label className="flex min-h-12 cursor-pointer items-center rounded-[3px] border border-line px-5 text-ink focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-accent hover:bg-paper-deep">
            Restore from a backup
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void chooseFile(file);
              }}
            />
          </label>
        </div>
        {notice && <NoticeLine {...notice} />}
        <p className="mt-4">
          On an iPhone, choose Save to Files. Backups aren’t locked, so anyone who opens the file
          can read it.
        </p>
      </Section>

      <Section title="A copy to read">
        <p>
          Everything you’ve written in one plain text file, oldest first, to read or print. It can’t
          be restored into the app, so it doesn’t replace a backup.
        </p>
        <QuietButton
          className="mt-4 disabled:opacity-40"
          disabled={!data?.entries.length}
          onClick={() => void saveReadable()}
        >
          Save as text
        </QuietButton>
        {readableNotice && <NoticeLine {...readableNotice} />}
      </Section>

      <Section title="Appearance">
        <Choice name="Appearance" options={THEMES} value={theme} onChange={onTheme} />
        <p className="mt-3">
          Automatic goes dark from 8 in the evening to 7 in the morning, and whenever your device is
          in dark mode.
        </p>
      </Section>

      <Section title="Writing size">
        <Choice
          name="Writing size"
          options={TEXT_SIZES}
          value={textSize}
          onChange={(size) => {
            storeTextSize(size);
            setTextSize(size);
          }}
        />
        <p aria-hidden className="writing-text mt-4 leading-[1.7] text-ink">
          This is how your writing will look.
        </p>
      </Section>

      {restoring && (
        <RestoreDialog
          {...restoring}
          onClose={() => setRestoring(null)}
          onRestore={() => void restore()}
        />
      )}
    </main>
  );
}

function RestoreDialog({
  backup,
  plan,
  onClose,
  onRestore,
}: {
  backup: Backup;
  plan: MergePlan;
  onClose: () => void;
  onRestore: () => void;
}) {
  const nothing = plan.add.length === 0;
  return (
    <Modal title={nothing ? 'Nothing to restore' : 'Restore this backup?'} onClose={onClose}>
      <div className="mb-5 space-y-2 text-[15px] leading-relaxed text-ink-soft">
        <p>
          Backup from {friendlyDate(backup.exportedAt)}, with {count(backup.entries.length)}.
        </p>
        {plan.added > 0 && <p>{count(plan.added)} will be added.</p>}
        {plan.unchanged > 0 && <p>{count(plan.unchanged)} already here.</p>}
        {plan.keptNewer > 0 && (
          <p>{count(plan.keptNewer)} edited here since. Your current version stays.</p>
        )}
        {plan.copies > 0 && (
          <p>{count(plan.copies)} newer in the backup. That version is added as a separate entry.</p>
        )}
        <p>Nothing on this device is replaced or removed.</p>
      </div>
      <div className="flex flex-col gap-2">
        {!nothing && <PrimaryButton onClick={onRestore}>Restore</PrimaryButton>}
        <QuietButton onClick={onClose}>{nothing ? 'Close' : 'Cancel'}</QuietButton>
      </div>
    </Modal>
  );
}

function NoticeLine({ kind, text }: Notice) {
  return (
    <p
      role={kind === 'ok' ? 'status' : 'alert'}
      className={`mt-4 ${kind === 'ok' ? 'text-ink' : 'text-danger'}`}
    >
      {text}
    </p>
  );
}

function Choice<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{name}</legend>
      <div className="flex rounded-[3px] border border-line">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-12 grow cursor-pointer items-center justify-center border-line text-ink not-first:border-l focus-within:outline-2 focus-within:outline-accent has-checked:bg-paper-deep has-checked:font-semibold"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-6 text-[15px] leading-relaxed text-ink-soft">
      <h2 className="mb-2 font-serif text-xl text-ink">{title}</h2>
      {children}
    </section>
  );
}
