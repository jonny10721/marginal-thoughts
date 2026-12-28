import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

const cx = (...names: (string | undefined)[]) => names.filter(Boolean).join(' ');

export function PrimaryButton({ className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(
        'min-h-12 rounded-[3px] bg-button px-5 text-on-button transition-colors hover:bg-button-hover active:bg-button-hover',
        className,
      )}
      {...props}
    />
  );
}

export function QuietButton({ className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(
        'min-h-12 rounded-[3px] border border-line px-5 text-ink transition-colors hover:bg-paper-deep active:bg-paper-deep',
        className,
      )}
      {...props}
    />
  );
}

/** Underlined text with a full-size touch target. */
export function TextButton({ className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(
        'min-h-11 text-[15px] text-ink-soft underline decoration-line decoration-1 underline-offset-[5px] transition-colors hover:text-ink hover:decoration-ink-soft active:text-ink',
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({ label, className, ...props }: ButtonProps & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'grid size-11 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:text-ink active:bg-paper-deep',
        className,
      )}
      {...props}
    />
  );
}

/** Offers a way back from something just done. It stays out of the way of the page. */
export function UndoNote({ text, onUndo }: { text: string; onUndo: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-6 pb-[calc(env(safe-area-inset-bottom)+4.5rem)]">
      <div
        role="status"
        className="menu pointer-events-auto flex items-center gap-4 rounded-[3px] border border-line bg-surface py-0.5 pr-4 pl-4 text-[15px]"
      >
        {text}
        <TextButton onClick={onUndo}>Undo</TextButton>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  onBack,
  backClassName = '-ml-3',
}: {
  title: string;
  onBack: () => void;
  backClassName?: string;
}) {
  return (
    <header className="pt-3 pb-6">
      <IconButton label="Back" onClick={onBack} className={backClassName}>
        <ArrowLeft size={20} strokeWidth={1.5} aria-hidden />
      </IconButton>
      <h1 className="mt-3 font-serif text-[32px] leading-tight">{title}</h1>
    </header>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(22rem,calc(100vw-2.5rem))] rounded-md border border-line bg-surface p-0 text-ink"
    >
      <div className="p-6">
        <h2 className="mb-4 font-serif text-[22px] leading-snug">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
