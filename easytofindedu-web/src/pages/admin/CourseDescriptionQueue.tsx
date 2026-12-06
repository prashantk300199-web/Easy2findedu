import { useEffect, useState } from 'react';

type Suggestion = {
  _id: string;
  instituteName: string;
  standardDescription?: string;
  course: {
    id: string;
    courseName?: string;
    name?: string;
    description: string;
    masterCourseId?: string;
    descriptionReview?: { approvedDescription?: string };
  };
};

export function CourseDescriptionQueue({ request }: {
  request: (path: string, init?: RequestInit) => Promise<{ data?: Suggestion[]; total?: number }>;
}) {
  const [rows, setRows] = useState<Suggestion[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    request(`/institute-applications/course-descriptions?page=${page}`)
      .then(result => {
        if (!active) return;
        const count = result.total ?? 0;
        const last = Math.max(1, Math.ceil(count / 20));
        if (page > last) setPage(last);
        setTotal(count);
        setRows(result.data ?? []);
      })
      .catch(error => { if (active) setError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, refresh, request]);

  async function review(row: Suggestion, action: string, feedback?: string) {
    setBusy(true);
    setError('');
    try {
      await request(`/institute-applications/${row._id}/course-descriptions/${encodeURIComponent(row.course.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, feedback, description: row.course.description }),
      });
      setRefresh(value => value + 1);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Review failed.');
    } finally {
      setBusy(false);
    }
  }

  const button = 'rounded border border-night-700 px-3 py-2 text-sm hover:border-gold-500 disabled:opacity-50';
  return (
    <section className="space-y-4 text-cream-100">
      {error && <p role="alert" className="text-red-300">{error}</p>}
      <p className="text-sm text-cream-100/70">{loading ? 'Loading suggestions…' : `${total} pending suggestions`}</p>
      {rows.map(row => (
        <article key={`${row._id}-${row.course.id}`} className="space-y-4 rounded border border-night-700 bg-night-800 p-4">
          <h2 className="font-medium">{row.course.courseName || row.course.name} · {row.instituteName}</h2>
          <dl className="grid gap-4 sm:grid-cols-3">
            {[
              ['Current standard', row.standardDescription],
              ['Currently approved', row.course.descriptionReview?.approvedDescription],
              ['Owner suggestion', row.course.description],
            ].map(([label, description]) => (
              <div key={label}>
                <dt className="text-sm font-medium text-gold-400">{label}</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{description || 'None'}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} disabled={busy || loading}
              onClick={() => void review(row, 'approve')}>Approve for institute</button>
            {row.course.masterCourseId && <button type="button" className={button} disabled={busy || loading}
              onClick={() => void review(row, 'template')}>Approve and save as standard</button>}
          </div>
          <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
            event.preventDefault();
            const feedback = String(new FormData(event.currentTarget).get('feedback') || '').trim();
            if (feedback) void review(row, 'request_changes', feedback);
          }}>
            <label className="text-sm">Feedback for owner
              <input name="feedback" required maxLength={1500} className="ml-2 rounded border border-night-700 bg-night-900 px-2 py-2" />
            </label>
            <button className={button} disabled={busy || loading}>Request changes</button>
          </form>
        </article>
      ))}
      {total > 20 && (
        <div className="flex items-center gap-3">
          <button type="button" className={button} disabled={page <= 1 || loading || busy} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {Math.ceil(total / 20)}</span>
          <button type="button" className={button} disabled={page * 20 >= total || loading || busy} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}
