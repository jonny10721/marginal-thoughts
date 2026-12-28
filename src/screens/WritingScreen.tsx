import { ArrowLeft, Pause, Play, Timer as TimerIcon, X } from 'lucide-react';
import { useEffect, useReducer, useRef, useState, type RefObject } from 'react';
import { TimerDialog } from '../components/TimerDialog';
import { IconButton, Modal, PrimaryButton, QuietButton, TextButton } from '../components/ui';
import { usePinToVisibleTop } from '../hooks/usePinToVisibleTop';
import type { WritingTimer } from '../hooks/useWritingTimer';
import { friendlyDate } from '../lib/dates';
import { isBlank, promptFields } from '../lib/entry';
import type { EntrySession } from '../lib/entrySession';
import { formatRemaining, remaining } from '../lib/timer';
import type { Prompt } from '../types';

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
}: {
  session: EntrySession;
  pageRef: RefObject<HTMLTextAreaElement | null>;
  timer: WritingTimer;
  leaveBlocked: boolean;
  onBack: () => void;
  onStay: () => void;
  onLeaveAnyway: () => void;
  onAnotherPrompt: (categoryId: string | null) => Prompt;
}) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [promptOpen, setPromptOpen] = useState(true);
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

  const focusPage = () => pageRef.current?.focus();
  const hasPrompt = entry.promptText !== null;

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
            {status === 'saving' && 'Saving…'}
            {status === 'saved' && 'Saved'}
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
        </div>
        {timer.timer?.status === 'done' && (
          <div
            role="status"
            className="absolute inset-x-3 top-full flex items-center rounded-[3px] bg-paper-deep py-1 pl-4 text-[15px]"
          >
            <p className="grow py-1.5">Your time is up. You can keep writing if you’d like.</p>
            <IconButton label="Close this message" onClick={timer.clear} {...keepKeyboard}>
              <X size={18} strokeWidth={1.5} aria-hidden />
            </IconButton>
          </div>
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

      {hasPrompt && promptOpen && (
        <section aria-label="Prompt" className="mt-3 border-b border-line pb-2">
          <p className="font-serif text-xl leading-snug text-ink-soft italic">{entry.promptText}</p>
          <div className="mt-1 flex gap-6">
            {isBlank(entry) ? (
              <TextButton
                onClick={() =>
                  session.update(promptFields(onAnotherPrompt(entry.promptCategoryId)))
                }
                {...keepKeyboard}
              >
                Another prompt
              </TextButton>
            ) : (
              <TextButton onClick={() => session.update(promptFields(null))} {...keepKeyboard}>
                Remove
              </TextButton>
            )}
            <TextButton onClick={() => setPromptOpen(false)} {...keepKeyboard}>
              Hide
            </TextButton>
          </div>
        </section>
      )}

      <input
        ref={titleRef}
        aria-label="Title (optional)"
        placeholder="Title, if you want one"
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
        className="writing mt-4 w-full bg-transparent py-1.5 font-serif text-[17px] font-semibold placeholder:font-normal placeholder:text-muted"
      />

      <div className="grow-page font-serif text-[19px] leading-[1.7]">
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
        <p className="pt-4 text-[13px] text-muted">{friendlyDate(entry.createdAt)}</p>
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
  if (!t.timer || t.timer.status === 'done') {
    return (
      <IconButton label="Set a writing timer" onClick={onOpen} {...keepKeyboard}>
        <TimerIcon size={20} strokeWidth={1.5} aria-hidden />
      </IconButton>
    );
  }
  const paused = t.timer.status === 'paused';
  const Icon = paused ? Play : Pause;
  return (
    <div className="flex items-center text-ink-soft">
      <span role="timer" className="pr-1 text-[15px] tabular-nums">
        {formatRemaining(remaining(t.timer, t.now))}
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
    </div>
  );
}

function CopyButton({ session }: { session: EntrySession }) {
  const [label, setLabel] = useState('Copy text');
  return (
    <TextButton
      {...keepKeyboard}
      onClick={async () => {
        const { title, content } = session.entry;
        try {
          await navigator.clipboard.writeText([title, content].filter(Boolean).join('\n\n'));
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
