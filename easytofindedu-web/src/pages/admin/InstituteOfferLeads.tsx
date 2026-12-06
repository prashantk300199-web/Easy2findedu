import { CashbackEditor } from './CashbackEditor';
import type { CashbackClaims, CashbackKind, CashbackStatus } from '../../lib/cashback';
import { useState } from 'react';
import { useAsync } from '../../lib/useAsync';

type Lead = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  institute?: { name?: string };
  hostelInterest: boolean;
  consentAt: string;
  cashback?: CashbackClaims;
  offerEnrolled?: boolean;
  detailsRequestedAt?: string;
};

export function InstituteOfferLeads({ request }: {
  request: (path: string, init?: RequestInit) => Promise<{ data: Lead[]; total: number }>;
}) {
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error } = useAsync(signal => request(`/admin/institutes/offer-leads?page=${page}`, { signal }), [page, request, refresh]);
  const button = 'rounded border border-night-700 px-3 py-2 text-sm disabled:opacity-50';

  async function save(lead: Lead, kind: CashbackKind, status: CashbackStatus, amount?: number) {
    await request(`/admin/institutes/offer-leads/${lead._id}/cashback`, {
      method: 'PATCH', body: JSON.stringify({ kind, status, amount }),
    });
    setRefresh(value => value + 1);
  }

  return (
    <section className="space-y-4 text-cream-100">
      <p className="text-sm text-cream-100/70">
        {loading ? 'Loading enrollments…' : `${data?.total ?? 0} leads`}
      </p>
      {error && <p role="alert" className="text-red-300">{error}</p>}
      {!loading && !error && data?.data.length === 0 && <p>No institute details or cashback requests yet.</p>}
      {data?.data.length ? (
        <div className="overflow-x-auto rounded border border-night-700">
          <table className="w-full text-left text-sm">
            <thead className="bg-night-800">
              <tr>{['Student', 'Institute', 'Request type', 'Mobile numbers', 'Hostel interest', 'Consent given', 'Cashback'].map(label => <th key={label} className="p-3">{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-night-700">
              {data.data.map(lead => (
                <tr key={lead._id} className="align-top">
                  <td className="p-3">{lead.name}<a className="block text-gold-400" href={`mailto:${lead.email}`}>{lead.email}</a></td>
                  <td className="p-3">{lead.institute?.name || 'Institute unavailable'}</td>
                  <td className="p-3">
                    {lead.offerEnrolled === false ? 'Details request' : lead.detailsRequestedAt ? 'Details request + cashback enrollment' : 'Cashback enrollment'}
                  </td>
                  <td className="p-3 space-y-1">
                    {[lead.phone, lead.alternatePhone].filter(Boolean).map(phone => <a key={phone} className="block whitespace-nowrap text-gold-400" href={`tel:${phone}`}>{phone}</a>)}
                    <span className="block text-xs text-cream-100/60">Student-provided</span>
                  </td>
                  <td className="p-3">{lead.hostelInterest ? 'Yes' : 'No'}</td>
                  <td className="p-3">{new Date(lead.consentAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                  <td className="p-3">
                    {lead.cashback && (
                      <div className="flex flex-wrap gap-4">
                        <CashbackEditor claim={lead.cashback.institute} kind="institute" save={(status, amount) => save(lead, 'institute', status, amount)} />
                        {lead.cashback.hostel && <CashbackEditor claim={lead.cashback.hostel} kind="hostel" save={(status, amount) => save(lead, 'hostel', status, amount)} />}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {(data?.total ?? 0) > 25 && (
        <nav className="flex items-center gap-3" aria-label="Offer leads pages">
          <button className={button} disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="text-sm">Page {page}</span>
          <button className={button} disabled={loading || page * 25 >= (data?.total ?? 0)} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}
