import { useState, type FormEvent } from 'react';
import { API_BASE_URL } from '../../lib/api';

type Template = {
  _id: string;
  courseName: string;
  specialization: string;
  standardDescription?: string;
};

export function CourseDescriptionPicker({ onSelect }: { onSelect: (template: Template) => void }) {
  const [matches, setMatches] = useState<Template[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = String(new FormData(event.currentTarget).get('term') || '').trim();
    if (!term) return;
    setError('');
    setMatches(null);
    setLoading(true);
    try {
      const params = new URLSearchParams({ search: term, limit: '20' });
      const response = await fetch(`${API_BASE_URL}/college-courses?${params}`);
      if (!response.ok) throw new Error('Could not load master courses.');
      const result = await response.json();
      setMatches(result.data);
    } catch {
      setError('Could not load master courses. You can still enter your own description.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mb-3 space-y-2">
      <form onSubmit={search} className="flex items-end gap-2">
        <label className="flex-1 text-sm text-cream-100/80">
          Find a standard description
          <input type="search" name="term" required className="mt-1 w-full rounded border border-night-700 bg-night-900 px-3 py-2" />
        </label>
        <button disabled={loading} className="rounded border border-night-700 px-3 py-2 text-sm">
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {matches?.length === 0 && <p className="text-sm text-cream-100/70">No matching master courses.</p>}
      {matches && matches.length > 0 && (
        <ul className="max-h-52 divide-y divide-night-700 overflow-y-auto rounded border border-night-700">
          {matches.map(template => (
            <li key={template._id}>
              <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-night-800"
                onClick={() => { onSelect(template); setMatches(null); }}>
                {template.courseName} · {template.specialization}
                <span className="ml-2 text-gold-400">{template.standardDescription ? 'Use standard description' : 'Link master course'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
