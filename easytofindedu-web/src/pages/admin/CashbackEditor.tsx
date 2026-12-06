import { useState, type FormEvent } from 'react';
import { cashbackLabels, cashbackLimits, formatCashback, type CashbackClaim, type CashbackKind, type CashbackStatus } from '../../lib/cashback';

const transitions: Record<CashbackStatus, CashbackStatus[]> = {
  received: ['under_review'],
  under_review: ['approved', 'not_eligible'],
  approved: ['under_review', 'paid'],
  not_eligible: ['under_review'],
  paid: [],
};

export function CashbackEditor({ claim, kind, save }: {
  claim: CashbackClaim; kind: CashbackKind; save: (status: CashbackStatus, amount?: number) => Promise<void>;
}) {
  const [next, setNext] = useState<CashbackStatus | ''>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const options = transitions[claim.status];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!next || busy) return;
    const amount = next === 'approved' ? Number(new FormData(event.currentTarget).get('amount')) : undefined;
    if (next === 'paid' && !window.confirm('Confirm the cashback has already been paid to the student.')) return;
    setBusy(true);
    setError('');
    try {
      await save(next, amount);
      setNext('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update cashback.');
    } finally {
      setBusy(false);
    }
  }

  const label = kind === 'institute' ? 'Institute' : 'Hostel';
  const field = 'min-h-10 w-full rounded border border-night-700 bg-night-900 px-2';
  return (
    <form onSubmit={submit} className="min-w-44 space-y-2">
      <p className="font-medium">{label}</p>
      <p>{cashbackLabels[claim.status]} {claim.amount != null && formatCashback(claim.amount)}</p>
      {options.length > 0 && (
        <>
          <select className={field} aria-label={`${label} cashback status`} required value={next} disabled={busy}
            onChange={e => setNext(e.target.value as CashbackStatus | '')}>
            <option value="">Update status</option>
            {options.map(status => <option key={status} value={status}>{cashbackLabels[status]}</option>)}
          </select>
          {next === 'approved' && (
            <input className={field} name="amount" aria-label={`${label} approved amount in rupees`} placeholder="Amount in ₹"
              type="number" min={1} max={cashbackLimits[kind]} step={1} required disabled={busy} />
          )}
          <button className="min-h-10 rounded border border-gold-500/50 px-3 disabled:opacity-50" disabled={!next || busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </>
      )}
      {error && <p className="text-red-300" role="alert">{error}</p>}
    </form>
  );
}
