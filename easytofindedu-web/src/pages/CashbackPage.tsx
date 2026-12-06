import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CashbackStatus } from '../components/CashbackStatus';
import { Section, ErrorNote } from '../components/primitives';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import type { CashbackClaims } from '../lib/cashback';

type Row = { _id: string; institute?: { _id: string; name: string }; cashback: CashbackClaims };

export function CashbackPage() {
  const { user, getToken } = useAuth();
  const token = user?.role === 'student' ? getToken() : null;
  const [page, setPage] = useState(1);
  const { data, loading, error } = useAsync(async (signal) => {
    if (!token) return null;
    const response = await fetch(`${API_BASE_URL}/institutes/cashback?page=${page}`, {
      cache: 'no-store', headers: { Authorization: `Bearer ${token}` }, signal,
    });
    if (!response.ok) throw new Error('Could not load your cashback tracker.');
    const body: { data: Row[]; total: number } = await response.json();
    return { ...body, token, page };
  }, [token, page]);
  const current = token && data?.token === token && data.page === page ? data : null;

  return (
    <Section className="min-h-[55vh] py-10 sm:py-16">
      <h1 className="font-display text-4xl text-ink">My Cashback</h1>
      <p className="mt-3 max-w-lg text-sm text-ink-600">Track eligibility reviews, approved amounts, and recorded payouts for your institute offers.</p>
      {!token ? (
        <Link to="/login?returnTo=%2Fcashback" className="mt-6 inline-flex min-h-12 items-center rounded bg-night-900 px-5 text-cream-100">Sign in as a student</Link>
      ) : loading ? <p role="status" className="mt-6">Loading cashback…</p>
        : error ? <div className="mt-6"><ErrorNote message={error} /></div>
        : current?.data.length ? (
          <div className="mt-8 space-y-5">
            {current.data.map(row => (
              <article key={row._id} className="rounded border border-cream-300 p-4 sm:p-6">
                <h2 className="mb-4 font-display text-2xl">
                  {row.institute ? <Link to={`/institutes/${row.institute._id}`} className="link-underline">{row.institute.name}</Link> : 'Institute unavailable'}
                </h2>
                <CashbackStatus claims={row.cashback} />
              </article>
            ))}
          </div>
        ) : <p className="mt-6">No cashback requests yet. <Link to="/institutes" className="underline">Browse institutes</Link></p>}
      {token && (page > 1 || (current?.total ?? 0) > 25) && (
        <nav aria-label="Cashback pages" className="mt-6 flex items-center gap-4 text-sm">
          <button disabled={loading || page <= 1} className="min-h-11 underline disabled:opacity-50" onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button disabled={loading || page * 25 >= (current?.total ?? 0)} className="min-h-11 underline disabled:opacity-50" onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </Section>
  );
}
