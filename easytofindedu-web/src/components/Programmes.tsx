import { Link } from 'react-router-dom';
import { useAsync } from '../lib/useAsync';
import { guidanceBase } from '../lib/endpoint';
import { ErrorNote, Spinner } from './primitives';
type Programme = {
  _id: string;
  title: string;
  description?: string;
  overview?: string;
  durationLabel?: string;
  category: string;
};
export function Programmes({ query }: { query: string }) {
  const { data, error, retry, loading } = useAsync(async (signal) => {
    const res = await fetch(guidanceBase + '/careers/programs?limit=100', { signal });
    if (!res.ok) throw new Error('Career programmes are unavailable (' + res.status + ').');
    const body = await res.json();
    if (!Array.isArray(body.data?.data)) throw new Error('Unexpected programme data.');
    return body.data.data as Programme[];
  }, []);
  if (loading) return <Spinner label="Loading programmes" />;
  if (error) return <ErrorNote message={error} retry={retry} />;
  const results = data?.filter(
    (p) =>
      p?.title &&
      [p.title, p.category, p.description].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section className="programs">
      <h2>Published career programmes</h2>
      <p className="my-4 text-ink-500">
        Browse these study programmes or{' '}
        <Link className="underline" to="/career-guidance">
          start career guidance
        </Link>
        .
      </p>
      {!results?.length && <p>No matching programmes.</p>}
      {results?.map((p) => (
        <details key={p._id}>
          <summary>{p.title}</summary>
          <strong>{[p.category, p.durationLabel].filter(Boolean).join(' · ')}</strong>
          <p>{p.description || p.overview}</p>
          <Link className="btn" to={'/colleges?q=' + encodeURIComponent(p.category)}>
            Search colleges
          </Link>
        </details>
      ))}
    </section>
  );
}
