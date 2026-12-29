import {
  ArrowLeft,
  Ellipsis,
  Pause,
  Play,
  RefreshCw,
  Timer as TimerIcon,
  Undo2,
  X,
} from 'lucide-react';
import {
  useEffect,
  useReducer,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { TimerDialog } from '../components/TimerDialog';
import { IconButton, Modal, PrimaryButton, QuietButton, TextButton } from '../components/ui';
import { usePinToVisibleTop } from '../hooks/usePinToVisibleTop';
import type { WritingTimer } from '../hooks/useWritingTimer';
import { dateline, timeOfDay } from '../lib/dates';
import { isBlank, promptFields } from '../lib/entry';
import { entryText } from '../lib/readable';
import type { EntrySession } from '../lib/entrySession';
import { formatRemaining, fractionLeft, remaining } from '../lib/timer';
import type { Entry, Prompt } from '../types';

type EntryPrompt = Pick<Entry, 'promptId' | 'promptText' | 'promptCategoryId'>;

const UNDO_FOR = 8000;

// Tapping a control in the header shouldn't close the phone's keyboard.
const keepKeyboard = { onMouseDown: (e: React.MouseEvent) => e.preventDefault() };

export function WritingScreen({
  session,
  pageRef,
  timer,
  leaveBlocked,
  onBack,
  onStay,
  onLeaveAnyway,
  onAnotherPrompt,
  onDelete,
}: {
  session: EntrySession;
  pageRef: RefObject<HTMLTextAreaElement | null>;
  timer: WritingTimer;
  leaveBlocked: boolean;
  onBack: () => void;
  onStay: () => void;
  onLeaveAnyway: () => void;
  onAnotherPrompt: (categoryId: string | null) => Prompt;
  /** Rejects if the entry couldn't be deleted. */
  onDelete: () => Promise<void>;
}) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [promptOpen, setPromptOpen] = useState(true);
  const [earlierPrompts, setEarlierPrompts] = useState<EntryPrompt[]>([]);
  const [removedPrompt, setRemovedPrompt] = useState<EntryPrompt | null>(null);
  const [titleOpen, setTitleOpen] = useState(session.entry.title !== null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [note, setNote] = useState('');
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [choosingTime, setChoosingTime] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  usePinToVisibleTop(headerRef);
  const { entry, status } = session;

  useEffect(() => {
    session.onChange = redraw;
    const onHide = () => document.visibilityState === 'hidden' && session.secure();
    const onPageHide = () => session.secure();
    const onUnload = (e: BeforeUnloadEvent) => session.status === 'error' && e.preventDefault();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      session.onChange = () => {};
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [session]);

  useEffect(() => {
    if (!note) return;
    const timeout = setTimeout(() => setNote(''), 3000);
    return () => clearTimeout(timeout);
  }, [note]);

  const copy = () =>
    navigator.clipboard.writeText(entryText(session.entry)).then(
      () => setNote('Copied'),
      () => setNote('Couldn’t copy'),
    );
  const share = () =>
    navigator.share({ text: entryText(session.entry) }).catch((error: unknown) => {
      // Closing the share sheet also lands here, and needs no message.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNote('Couldn’t share');
    });

  useEffect(() => {
    if (!removedPrompt) return;
    const timeout = setTimeout(() => setRemovedPrompt(null), UNDO_FOR);
    return () => clearTimeout(timeout);
  }, [removedPrompt]);

  const focusPage = () => pageRef.current?.focus({ preventScroll: true });
  const hasPrompt = entry.promptText !== null;
  const { promptId, promptText, promptCategoryId } = entry;
  const prompt: EntryPrompt = { promptId, promptText, promptCategoryId };
  // Shown until it is written on, so changing the prompt never changes an answer's question.
  const canSwap = hasPrompt && promptOpen && isBlank(entry);

  return (
    <main className="sheet flex flex-col">
      <header
        ref={headerRef}
        className="sticky top-0 z-10 -mr-3 -ml-3 bg-paper pt-[env(safe-area-inset-top)]"
      >
        <div className="flex items-center gap-1 py-1.5">
          <IconButton label="Back" onClick={onBack} {...keepKeyboard}>
            <ArrowLeft size={20} strokeWidth={1.5} aria-hidden />
          </IconButton>
          <span className="grow truncate text-[13px] text-muted">
            {note && <span role="status">{note}</span>}
            {!note && ((status === 'saving' && 'Saving…') || (status === 'saved' && 'Saved'))}
          </span>
          {hasPrompt && !promptOpen && (
            <TextButton
              className="px-2"
              onClick={() => {
                setPromptOpen(true);
                window.scrollTo({ top: 0 });
              }}
              {...keepKeyboard}
            >
              Prompt
            </TextButton>
          )}
          <TimerControls timer={timer} onOpen={() => setChoosingTime(true)} />
          <IconButton
            label="More"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            {...keepKeyboard}
          >
            <Ellipsis size={20} strokeWidth={1.5} aria-hidden />
          </IconButton>
        </div>
        <TimerLine timer={timer} />
        {menuOpen && (
          <Menu onClose={() => setMenuOpen(false)}>
            {!titleOpen && (
              <MenuItem
                onClick={() => {
                  // At once, so iOS still counts the tap when the title is focused.
                  flushSync(() => {
                    setMenuOpen(false);
                    setTitleOpen(true);
                  });
                  window.scrollTo(0, 0);
                  titleRef.current?.focus({ preventScroll: true });
                }}
              >
                Add a title
              </MenuItem>
            )}
            {hasPrompt && (
              <MenuItem
                onClick={() => {
                  setMenuOpen(false);
                  setRemovedPrompt(prompt);
                  session.update(promptFields(null));
                }}
              >
                Remove the prompt
              </MenuItem>
            )}
            {'share' in navigator && (
              <MenuItem
                disabled={isBlank(entry)}
                onClick={() => {
                  setMenuOpen(false);
                  void share();
                }}
              >
                Share this entry
              </MenuItem>
            )}
            <MenuItem
              disabled={isBlank(entry)}
              onClick={() => {
                setMenuOpen(false);
                void copy();
              }}
            >
              Copy the text
            </MenuItem>
            <MenuItem
              className="text-danger!"
              disabled={!session.isStored}
              onClick={() => {
                setMenuOpen(false);
                setDeleteFailed(false);
                onDelete().catch(() => setDeleteFailed(true));
              }}
            >
              Delete this entry
            </MenuItem>
          </Menu>
        )}
        {deleteFailed && (
          <p role="alert" className="mx-3 mb-2 text-[15px] text-danger">
            It couldn’t be deleted just now, so it’s still here.
          </p>
        )}
        {status === 'error' && (
          <div role="alert" className="mx-3 mb-2 border-l-2 border-danger bg-surface px-4 py-2">
            <p className="text-[15px] leading-relaxed">
              <strong className="font-semibold text-danger">This isn’t saved.</strong> Your writing
              is still here. Copy it somewhere safe if trying again doesn’t work.
            </p>
            <div className="flex gap-6">
              <TextButton onClick={() => void session.flush()} {...keepKeyboard}>
                Try again
              </TextButton>
              <CopyButton session={session} />
            </div>
          </div>
        )}
      </header>

      <div className="flex min-h-10 items-center">
        <p className="grow font-serif text-[15px] text-muted italic">{dateline(entry.createdAt)}</p>
        {canSwap && earlierPrompts.length > 0 && (
          <IconButton
            label="Previous prompt"
            className="-my-1"
            onClick={() => {
              session.update(earlierPrompts.at(-1)!);
              setEarlierPrompts(earlierPrompts.slice(0, -1));
            }}
            {...keepKeyboard}
          >
            <Undo2 size={18} strokeWidth={1.5} aria-hidden />
          </IconButton>
        )}
        {canSwap && (
          <IconButton
            label="Another prompt"
            className="-my-1"
            onClick={() => {
              setEarlierPrompts([...earlierPrompts, prompt]);
              session.update(promptFields(onAnotherPrompt(promptCategoryId)));
            }}
            {...keepKeyboard}
          >
            <RefreshCw size={17} strokeWidth={1.5} aria-hidden />
          </IconButton>
        )}
        {hasPrompt && promptOpen && (
          <IconButton
            label="Hide the prompt"
            className="-my-1 -mr-3"
            onClick={() => setPromptOpen(false)}
            {...keepKeyboard}
          >
            <X size={18} strokeWidth={1.5} aria-hidden />
          </IconButton>
        )}
      </div>

      {hasPrompt && promptOpen && (
        <section aria-label="Prompt" className="mt-1 mb-2">
          <p className="writing-text leading-snug text-ink-soft italic">{promptText}</p>
        </section>
      )}
      {!hasPrompt && removedPrompt && (
        <p role="status" className="flex items-center gap-4 text-[15px] text-ink-soft">
          Prompt removed
          <TextButton
            onClick={() => {
              session.update(removedPrompt);
              setRemovedPrompt(null);
              setPromptOpen(true);
            }}
            {...keepKeyboard}
          >
            Undo
          </TextButton>
        </p>
      )}

      {titleOpen && (
        <input
          ref={titleRef}
          aria-label="Title (optional)"
          placeholder="Title"
          value={entry.title ?? ''}
          maxLength={200}
          enterKeyHint="next"
          onChange={(e) => session.update({ title: e.target.value || null })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              focusPage();
            }
          }}
          className="writing mt-1 w-full bg-transparent writing-text py-1.5 font-semibold placeholder:font-normal placeholder:text-muted"
        />
      )}

      {/* The writing box is only as tall as its text, because iOS scrolls a taller
          one up behind the keyboard. The paper below it still takes a tap. */}
      <div
        className="grow-page writing-text cursor-text leading-[1.7]"
        onMouseDown={(e) => e.target === e.currentTarget && e.preventDefault()}
        onClick={(e) => {
          const page = pageRef.current;
          if (e.target !== e.currentTarget || !page) return;
          page.focus({ preventScroll: true });
          page.setSelectionRange(page.value.length, page.value.length);
        }}
      >
        <div aria-hidden className="py-2">
          {entry.content + '\n\n\n'}
        </div>
        <textarea
          ref={pageRef}
          aria-label="Your writing"
          placeholder="What’s on your mind?"
          value={entry.content}
          onChange={(e) => session.update({ content: e.target.value })}
          autoCapitalize="sentences"
          className="writing block resize-none overflow-hidden bg-transparent py-2 placeholder:text-muted"
        />
      </div>

      {session.isStored && (
        <p className="pt-4 text-[13px] text-muted">Started at {timeOfDay(entry.createdAt)}</p>
      )}

      {choosingTime && (
        <TimerDialog
          onClose={() => setChoosingTime(false)}
          onChoose={(minutes) => {
            timer.start(minutes);
            setChoosingTime(false);
            // Once the dialog has gone and stopped holding focus.
            setTimeout(focusPage);
          }}
        />
      )}

      {leaveBlocked && (
        <Modal title="Your latest writing isn’t saved" onClose={onStay}>
          <p className="mb-5 text-[15px] leading-relaxed text-ink-soft">
            The app couldn’t save to this device. If you leave now, you may lose what you just
            wrote.
          </p>
          <div className="flex flex-col gap-2">
            <PrimaryButton onClick={onStay}>Stay here</PrimaryButton>
            <QuietButton onClick={onLeaveAnyway} className="text-danger!">
              Leave without saving
            </QuietButton>
          </div>
        </Modal>
      )}
    </main>
  );
}

function TimerControls({ timer: t, onOpen }: { timer: WritingTimer; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  if (t.timer?.status === 'done') {
    return (
      <div className="flex items-center">
        <p role="status" className="font-serif text-[15px] text-ink-soft italic">
          Time’s up
        </p>
        <IconButton label="Close this message" onClick={t.clear} {...keepKeyboard}>
          <X size={18} strokeWidth={1.5} aria-hidden />
        </IconButton>
      </div>
    );
  }
  if (!t.timer) {
    return (
      <IconButton label="Set a writing timer" onClick={onOpen} {...keepKeyboard}>
        <TimerIcon size={20} strokeWidth={1.5} aria-hidden />
      </IconButton>
    );
  }
  const paused = t.timer.status === 'paused';
  const Icon = paused ? Play : Pause;
  const left = formatRemaining(remaining(t.timer, t.now));
  return (
    <div className="flex items-center text-ink-soft">
      {(open || paused) && (
        <>
          <span role="timer" className="pr-1 text-[15px] tabular-nums">
            {left}
          </span>
          <IconButton
            label={paused ? 'Resume timer' : 'Pause timer'}
            onClick={t.togglePause}
            {...keepKeyboard}
          >
            <Icon size={18} strokeWidth={1.5} aria-hidden />
          </IconButton>
          <IconButton label="Cancel timer" onClick={t.clear} {...keepKeyboard}>
            <X size={18} strokeWidth={1.5} aria-hidden />
          </IconButton>
        </>
      )}
      {!paused && (
        <IconButton
          label={open ? 'Hide time left' : 'Show time left'}
          aria-expanded={open}
          className="text-accent"
          onClick={() => setOpen(!open)}
          {...keepKeyboard}
        >
          <TimerIcon size={20} strokeWidth={1.5} aria-hidden />
        </IconButton>
      )}
    </div>
  );
}

/** Shortens as time passes, so the time left can be felt without reading a clock. */
function TimerLine({ timer: t }: { timer: WritingTimer }) {
  if (!t.timer || t.timer.status === 'done') return null;
  return (
    <div aria-hidden className="absolute inset-x-3 bottom-0 h-0.5 bg-line">
      <div
        className="h-full origin-left bg-accent transition-transform duration-300 ease-linear"
        style={{ transform: `scaleX(${fractionLeft(t.timer, t.now)})` }}
      />
    </div>
  );
}

function Menu({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <>
      {/* Catches a tap anywhere else. */}
      <div className="fixed inset-x-0 top-0 h-[200vh]" onClick={onClose} {...keepKeyboard} />
      <div className="menu absolute top-full right-3 z-10 flex min-w-52 flex-col rounded-md border border-line bg-surface py-1">
        {children}
      </div>
    </>
  );
}

function MenuItem({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`min-h-12 px-5 text-left text-ink active:bg-paper-deep disabled:opacity-40 ${className ?? ''}`}
      {...keepKeyboard}
      {...props}
    />
  );
}

function CopyButton({ session }: { session: EntrySession }) {
  const [label, setLabel] = useState('Copy text');
  return (
    <TextButton
      {...keepKeyboard}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(entryText(session.entry));
          setLabel('Copied');
        } catch {
          setLabel('Couldn’t copy. Select the text instead.');
        }
      }}
    >
      {label}
    </TextButton>
  );
}
