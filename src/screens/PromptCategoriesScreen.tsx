import { PageHeader } from '../components/ui';
import { CATEGORIES } from '../data/promptCategories';

export function PromptCategoriesScreen({
  onChoose,
  onBack,
}: {
  onChoose: (categoryId: string | null) => void;
  onBack: () => void;
}) {
  const row = 'block w-full py-3.5 text-left transition-colors active:bg-paper-deep';
  return (
    <main className="sheet">
      <PageHeader title="Pick a place to begin" onBack={onBack} />
      <ul className="divide-y divide-line border-y border-line">
        <li>
          <button type="button" className={row} onClick={() => onChoose(null)}>
            <span className="font-serif text-xl text-accent italic">Surprise me</span>
          </button>
        </li>
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <button type="button" className={row} onClick={() => onChoose(c.id)}>
              <span className="block font-serif text-xl">{c.name}</span>
              <span className="mt-0.5 block text-[15px] text-ink-soft">{c.description}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
