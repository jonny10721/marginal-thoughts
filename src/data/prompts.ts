import type { Prompt } from '../types';

/**
 * PLACEHOLDERS. Three per category, only so the prompt flow can be tried.
 * The real library is still to be written.
 */
const TEXT: Record<string, string[]> = {
  philosophy: [
    'What do you believe that you could not prove?',
    'When is it better not to know something?',
    'What makes a choice truly yours?',
  ],
  future: [
    'Describe an ordinary Tuesday ten years from now.',
    'What would you like to still be doing when you are old?',
    'What are you waiting for?',
  ],
  'self-improvement': [
    'What gets the best of your attention, and what gets the rest?',
    'What small thing would take a little courage this week?',
    'Which of your habits would you defend?',
  ],
  gratitude: [
    'What worked today without your having to think about it?',
    'What ordinary object would you miss most?',
    'Who made something easier for you lately?',
  ],
  reflection: [
    'What did you use to be certain about?',
    'Describe a room you remember well.',
    'What have you stopped apologizing for?',
  ],
  relationships: [
    'What do people come to you for?',
    'Think of a conversation you would like to have again.',
    'How do you know when you trust someone?',
  ],
  curiosity: [
    'What do you use every day without knowing how it works?',
    'What question have you never looked up?',
    'What subject would you study if nobody ever tested you on it?',
  ],
  observations: [
    'What can you hear right now?',
    'Describe the last stranger you noticed.',
    'What has changed on a street you know well?',
  ],
  imagination: [
    'Invent a town with one strange law.',
    'Someone leaves a key on your doorstep. What does it open?',
    'Describe a sound to someone who has never heard it.',
  ],
  faith: [
    'What feels sacred to you, whatever that word means?',
    'What do you do with a question that has no answer?',
    'Where do you go to be quiet?',
  ],
  society: [
    'What normal thing will seem odd in a hundred years?',
    'Which tradition would you keep if it were up to you?',
    'What has a screen replaced that you miss?',
  ],
  hypotheticals: [
    'You can keep only one of your memories exactly as it was. Which one?',
    'The internet goes out for a month. What happens to your days?',
    'You could ask one historical figure to dinner, but they choose the topic. What do they pick?',
  ],
};

export const PROMPTS: Prompt[] = Object.entries(TEXT).flatMap(([categoryId, texts]) =>
  texts.map((text, i) => ({ id: `placeholder-${categoryId}-${i + 1}`, categoryId, text })),
);
