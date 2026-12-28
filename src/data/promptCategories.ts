import type { PromptCategory } from '../types';

/** Shown in this order. Saved entries refer to these ids, so keep an id when renaming. */
export const CATEGORIES: PromptCategory[] = [
  { id: 'philosophy', name: 'Philosophy', description: 'Big questions, no jargon' },
  { id: 'imagination', name: 'Creativity', description: 'Scenes, first lines, and odd rules' },
  { id: 'reflection', name: 'Personal Reflection', description: 'Your life as it is now' },
  { id: 'faith', name: 'Faith & Christianity', description: 'Scripture, prayer, belief, and doubt' },
  { id: 'observations', name: 'Observations', description: 'What’s around you right now' },
  { id: 'curiosity', name: 'Curiosity', description: 'Things to guess at and wonder about' },
  { id: 'arts', name: 'Books, Art & Music', description: 'What stayed with you, and why' },
  { id: 'memories', name: 'Memories', description: 'Stories only you can tell' },
  { id: 'gratitude', name: 'Gratitude', description: 'Good things, easily overlooked' },
  { id: 'future', name: 'The Future', description: 'Hopes, plans, and what might be' },
  { id: 'relationships', name: 'Relationships', description: 'Friendship, family, and trust' },
  { id: 'letters', name: 'Unsent Letters', description: 'Someone to write to, nothing to send' },
  { id: 'playful', name: 'Playful', description: 'What-ifs, dilemmas, and small stuff' },
];
