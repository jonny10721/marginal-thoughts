import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { TimerDialog } from '../components/TimerDialog';
import { UndoNote } from '../components/ui';
import { deleteEntry, getEntry, putEntry } from '../db/entries';
import { clearStash, recoverDraft, stashDraft } from '../db/recovery';
import { getSetting, setSetting } from '../db/settings';
import { useAppUpdate } from '../hooks/useAppUpdate';
import { useTheme } from '../hooks/useTheme';
import { useWritingTimer } from '../hooks/useWritingTimer';
import { newEntry } from '../lib/entry';
import { EntrySession } from '../lib/entrySession';
import { drawPrompt } from '../lib/promptSelection';
import { EntriesScreen, type EntriesPlace } from '../screens/EntriesScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { PromptCategoriesScreen } from '../screens/PromptCategoriesScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { WritingScreen } from '../screens/WritingScreen';
import type { Entry, Prompt } from '../types';

type Route =
  | { name: 'home' | 'prompts' | 'entries' | 'backups' }
  | { name: 'write'; session: EntrySession };

const store = { put: putEntry, remove: deleteEntry, stash: stashDraft, clearStash };

const hashFor = (route: Route) => {
  if (route.name === 'home') return '#';
  if (route.name !== 'write') return `#${route.name}`;
  return route.session.isStored ? `#entry-${route.session.entry.id}` : '#write';
};

async function routeFromHash(): Promise<Route> {
  const hash = location.hash.slice(1);
  if (hash === 'prompts' || hash === 'entries' || hash === 'backups') return { name: hash };
  if (hash === 'write') return { name: 'write', session: new EntrySession(newEntry(), false, store) };
  if (hash.startsWith('entry-')) {
    const entry = await getEntry(hash.slice('entry-'.length)).catch(() => undefined);
    if (entry) return { name: 'write', session: new EntrySession(entry, true, store) };
  }
  return { name: 'home' };
}

const UNDO_FOR = 10_000;

/** How many of our own pages are behind this one, so Back never leaves the app. */
const depth = () => (history.state as { depth?: number } | null)?.depth ?? 0;

export function App() {
  const [route, setRoute] = useState<Route | null>(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const [theme, setTheme] = useTheme(route?.name === 'write');
  const [deleted, setDeleted] = useState<{ entry: Entry; failed: boolean } | null>(null);
  // Reloads the lists after an entry is put back.
  const [restored, setRestored] = useState(0);
  const timer = useWritingTimer();
  const update = useAppUpdate();
  const pageRef = useRef<HTMLTextAreaElement>(null);
  const entriesPlace = useRef<EntriesPlace>({ search: '', scrollY: 0 });
  const recentPrompts = useRef<string[]>([]);
  const current = useRef<Route | null>(null);
  // The browser has already moved to another page's address while we save.
  const moving = useRef(false);

  // Rendered at once, not on React's schedule: iOS opens the keyboard only if
  // the page is focused while the tap is still being handled.
  const show = useCallback((next: Route) => {
    current.current = next;
    flushSync(() => setRoute(next));
    window.scrollTo(0, 0);
  }, []);

  const go = useCallback(
    (next: Route, replace = false) => {
      if (replace) history.replaceState({ depth: depth() }, '', hashFor(next));
      else history.pushState({ depth: depth() + 1 }, '', hashFor(next));
      show(next);
    },
    [show],
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await recoverDraft().catch(() => {});
      const first = await routeFromHash();
      if (!cancelled) {
        current.current = first;
        setRoute(first);
      }
      recentPrompts.current = await getSetting('recentPromptIds').catch(() => []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!deleted || deleted.failed) return;
    const timeout = setTimeout(() => setDeleted(null), UNDO_FOR);
    return () => clearTimeout(timeout);
  }, [deleted]);

  const { clear: clearTimer } = timer;
  const clearTimerRef = useRef(clearTimer);
  clearTimerRef.current = clearTimer;

  // Back button, swipe back, and forward all arrive here.
  useEffect(() => {
    let latest = 0;
    const onPop = async () => {
      const turn = ++latest;
      const from = current.current;
      if (from?.name === 'write') {
        moving.current = true;
        const saved = await from.session.finish();
        moving.current = false;
        if (!saved) {
          if (turn !== latest) return;
          // Put the page back, and let the person decide.
          history.pushState({ depth: depth() + 1 }, '', hashFor(from));
          setLeaving(() => () => {
            setLeaving(null);
            current.current = null;
            history.back();
          });
          return;
        }
        clearTimerRef.current();
      }
      const next = await routeFromHash();
      if (turn === latest) show(next);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [show]);

  const back = () => {
    if (depth() > 0) {
      history.back();
      return;
    }
    // Opened straight onto an inner page, such as after a reload.
    const from = current.current;
    const home = () => {
      setLeaving(null);
      timer.clear();
      go({ name: 'home' }, true);
    };
    if (from?.name !== 'write') home();
    else void from.session.finish().then((ok) => (ok ? home() : setLeaving(() => home)));
  };

  const remove = async (session: EntrySession) => {
    const entry = await session.discard();
    setDeleted({ entry, failed: false });
    back();
  };

  const putBack = async () => {
    const { entry } = deleted!;
    try {
      await putEntry(entry);
      setDeleted(null);
      setRestored((n) => n + 1);
    } catch {
      setDeleted({ entry, failed: true });
    }
  };

  const write = (entry: Entry, options: { stored?: boolean; focus?: boolean; replace?: boolean }) => {
    const session = new EntrySession(entry, options.stored ?? false, store);
    const next: Route = { name: 'write', session };
    session.onFirstSave = () => {
      // A reload now comes back to this entry. Also asks the browser not to
      // clear our storage when it runs low on space.
      if (current.current === next && !moving.current)
        history.replaceState(history.state, '', hashFor(next));
      void navigator.storage?.persist?.().catch(() => {});
    };
    go(next, options.replace);
    const page = pageRef.current;
    if (options.focus !== false && page) {
      // iOS would otherwise scroll the prompt out of sight to center the page.
      page.focus({ preventScroll: !page.value });
      page.setSelectionRange(page.value.length, page.value.length);
    }
  };

  const nextPrompt = (categoryId: string | null): Prompt => {
    const { prompt, shownIds } = drawPrompt(categoryId, recentPrompts.current);
    recentPrompts.current = shownIds;
    void setSetting('recentPromptIds', recentPrompts.current).catch(() => {});
    return prompt;
  };

  if (!route) return null;

  const undo = deleted && (
    <UndoNote
      text={deleted.failed ? 'That didn’t work. Try again?' : 'Entry deleted'}
      onUndo={() => void putBack()}
    />
  );

  switch (route.name) {
    case 'home':
      return (
        <>
          <HomeScreen
            key={restored}
            onStart={() => write(newEntry(), {})}
            onPrompt={() => go({ name: 'prompts' })}
            onContinue={(entry) => write(entry, { stored: true })}
            onEntries={() => {
              entriesPlace.current = { ...entriesPlace.current, search: '', scrollY: 0 };
              go({ name: 'entries' });
            }}
            onTimer={() => setTimerOpen(true)}
            onSettings={() => go({ name: 'backups' })}
            onUpdate={update}
          />
          {undo}
          {timerOpen && (
            <TimerDialog
              onClose={() => setTimerOpen(false)}
              onChoose={(minutes) => {
                flushSync(() => setTimerOpen(false));
                timer.start(minutes);
                write(newEntry(), {});
              }}
            />
          )}
        </>
      );
    case 'prompts':
      return (
        <PromptCategoriesScreen
          onBack={back}
          // Replaces the list, so Back from the page goes Home.
          onChoose={(id) => write(newEntry(nextPrompt(id)), { replace: true })}
        />
      );
    case 'write':
      return (
        <WritingScreen
          key={route.session.entry.id}
          session={route.session}
          pageRef={pageRef}
          timer={timer}
          leaveBlocked={leaving !== null}
          onBack={back}
          onStay={() => setLeaving(null)}
          onLeaveAnyway={() => leaving?.()}
          onAnotherPrompt={nextPrompt}
          onDelete={() => remove(route.session)}
        />
      );
    case 'entries':
      return (
        <>
          <EntriesScreen
            key={restored}
            place={entriesPlace}
            onOpen={(entry) => write(entry, { stored: true, focus: false })}
            onStart={() => write(newEntry(), {})}
            onBack={back}
          />
          {undo}
        </>
      );
    case 'backups':
      return <SettingsScreen theme={theme} onTheme={setTheme} onBack={back} />;
  }
}
