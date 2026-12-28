import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { App } from '../src/app/App';
import { withDb } from '../src/db/database';
import { listEntries } from '../src/db/entries';

const button = (name: string | RegExp) => screen.findByRole('button', { name });
const click = async (name: string | RegExp) => fireEvent.click(await button(name));
const page = () => screen.getByLabelText<HTMLTextAreaElement>('Your writing');

afterEach(async () => {
  cleanup();
  history.replaceState(null, '', '#');
  await withDb((db) => db.clear('entries'));
});

it('goes from Home to typing in one tap, and keeps what was written', async () => {
  render(<App />);
  await click('Start writing');
  expect(document.activeElement).toBe(page());
  fireEvent.change(page(), { target: { value: 'A quiet thought' } });
  await click('Back');
  await click(/^Pick up where you left off/);
  expect(page().value).toBe('A quiet thought');
  expect(document.activeElement).toBe(page());
});

it('leaves no entry behind for a blank page', async () => {
  render(<App />);
  await click('Start writing');
  await click('Back');
  await click('My entries');
  await screen.findByText(/Nothing here yet/);
  expect(await listEntries()).toEqual([]);
});

it('hides, shows and saves a prompt', async () => {
  render(<App />);
  await click('Write with a prompt');
  await click(/^Curiosity/);
  const text = (await screen.findByLabelText('Prompt')).querySelector('p')!.textContent!;
  await click('Hide the prompt');
  expect(screen.queryByText(text)).toBeNull();
  await click('Prompt');
  screen.getByText(text);
  fireEvent.change(page(), { target: { value: 'Zippers' } });
  await waitFor(async () => expect((await listEntries())[0]?.promptText).toBe(text));
});

it('starts a timer from Home and goes straight to writing', async () => {
  render(<App />);
  await click('Writing timer');
  await click('3 minutes');
  expect(document.activeElement).toBe(page());
  await click('Show time left');
  expect(screen.getByRole('timer').textContent).toBe('3:00');
});

it('goes back to an earlier prompt, and can undo removing one', async () => {
  render(<App />);
  await click('Write with a prompt');
  await click(/^Curiosity/);
  const shown = () => screen.queryByLabelText('Prompt')?.textContent;
  const first = shown();
  await click('Another prompt');
  expect(shown()).not.toBe(first);
  await click('Previous prompt');
  expect(shown()).toBe(first);
  fireEvent.change(page(), { target: { value: 'Zippers' } });
  await click('More');
  await click('Remove the prompt');
  expect(shown()).toBeUndefined();
  await click('Undo');
  expect(shown()).toBe(first);
});

it('deletes from inside an entry, and can undo it', async () => {
  render(<App />);
  await click('Start writing');
  fireEvent.change(page(), { target: { value: 'Temporary' } });
  await click('Back');
  await click('My entries');
  await click(/Temporary/);
  await click('More');
  await click('Delete this entry');
  await screen.findByText(/Nothing here yet/);
  expect(await listEntries()).toEqual([]);
  await click('Undo');
  await button(/Temporary/);
  expect((await listEntries())[0].content).toBe('Temporary');
});
