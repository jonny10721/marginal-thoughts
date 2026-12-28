import { DURATIONS } from '../lib/timer';
import { Modal, QuietButton, TextButton } from './ui';

export function TimerDialog({
  onChoose,
  onClose,
}: {
  onChoose: (minutes: number) => void;
  onClose: () => void;
}) {
  return (
    <Modal title="Write for a while" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2.5">
        {DURATIONS.map((minutes) => (
          <QuietButton key={minutes} className="px-2" onClick={() => onChoose(minutes)}>
            {minutes} {minutes === 1 ? 'minute' : 'minutes'}
          </QuietButton>
        ))}
      </div>
      <TextButton className="mt-3 w-full" onClick={onClose}>
        Not now
      </TextButton>
    </Modal>
  );
}
