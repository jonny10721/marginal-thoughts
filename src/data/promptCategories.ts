import type { PromptCategory } from '../types';

/** Shown in this order. */
export const CATEGORIES: PromptCategory[] = [
  { id: 'philosophy', name: 'Philosophy', description: 'Meaning, truth, and how to live' },
  { id: 'future', name: 'The Future', description: 'Hopes, plans, and what might be' },
  { id: 'self-improvement', name: 'Self-Improvement', description: 'Character, habits, and attention' },
  { id: 'gratitude', name: 'Gratitude', description: 'Good things, easily overlooked' },
  { id: 'reflection', name: 'Personal Reflection', description: 'Memories, values, and change' },
  { id: 'relationships', name: 'Relationships', description: 'Friendship, family, and trust' },
  { id: 'curiosity', name: 'Curiosity', description: 'Questions worth following' },
  { id: 'observations', name: 'Observations', description: 'People, places, and small details' },
  { id: 'imagination', name: 'Creativity & Imagination', description: 'Invented places and stories' },
  { id: 'faith', name: 'Faith & Spirituality', description: 'Belief, doubt, and mystery' },
  { id: 'society', name: 'Society & Culture', description: 'Customs, technology, and history' },
  { id: 'hypotheticals', name: 'Hypotheticals', description: 'Unlikely choices and what-ifs' },
];
