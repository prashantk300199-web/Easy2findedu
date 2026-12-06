import type { CashbackClaims } from '../lib/cashback';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../lib/api';
import type { Institute } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';

export type OfferDetails = {
  enrolled: boolean;
  cashback?: CashbackClaims;
  details?: Partial<Institute> & { contact?: { phone?: string; alternatePhone?: string; email?: string; whatsapp?: string } };
  batches?: { batchName?: string; startDate?: string }[];
  feeStructures?: { _id: string; course?: { name?: string }; actualFee?: number; easyToFindOfferPrice?: number; registrationAmount?: number }[];
};

export async function requestInstituteOffer(id: string, token: string, init?: RequestInit, endpoint: 'offer' | 'details-request' = 'offer'): Promise<OfferDetails> {
  const response = await fetch(`${API_BASE_URL}/institutes/${encodeURIComponent(id)}/${endpoint}`, {
    ...init,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || 'Could not open the institute offer.');
  return body.data;
}

export function InstituteOffer({ id, onSubmitted, purpose = 'cashback' }: {
  id: string; onSubmitted: () => void; purpose?: 'cashback' | 'details';
}) {
  const isCashback = purpose === 'cashback';
  const { user, getToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const login = '/login?returnTo=' + encodeURIComponent(`/institutes/${id}`);

  async function enroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getToken();
    if (!token) {
      setError('Your session has expired. Sign in again.');
      return;
    }
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await requestInstituteOffer(id, token, {
        method: 'POST',
        body: JSON.stringify({
          phone: form.get('phone'),
          alternatePhone: form.get('alternatePhone'),
          hostelInterest: form.has('hostelInterest'),
          consent: form.has('consent'),
        }),
      }, isCashback ? 'offer' : 'details-request');
      onSubmitted();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not submit your request.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'mt-1 block w-full min-h-12 rounded border border-cream-300 bg-white px-3 py-2 text-base';
  const action = 'inline-flex min-h-12 w-full items-center justify-center rounded bg-night-900 px-5 py-3 text-sm font-semibold text-cream-100 hover:bg-night-700 disabled:opacity-50 sm:w-auto';

  return (
    <section className={`my-6 rounded-xl border p-4 text-ink sm:p-8 ${isCashback ? 'border-gold-500/40 bg-gold-100' : 'border-cream-300 bg-cream-100'}`}>
      <h2 className="font-display text-2xl">{isCashback ? 'Cashback offer' : 'Fees, batch dates & contacts'}</h2>
      {isCashback && <ul className="mt-3 space-y-1 text-sm">
        <li>Minimum fees</li>
        <li>Up to ₹17,000 cashback on eligible institute enrollment</li>
        <li>₹4,000 additional cashback on eligible hostel booking</li>
      </ul>}
      <p className="mt-4 text-sm">{isCashback
        ? 'Enroll to request cashback and let EasyToFindEdu contact you about this offer.'
        : 'Share your contact details to view fees, batch start dates, and institute contacts. Cashback enrollment is optional.'}</p>
      {user?.role !== 'student' || !getToken() ? (
        <Link className={`mt-4 ${action}`} to={login}>{isCashback ? 'Sign in to enroll' : 'Sign in to request details'}</Link>
      ) : !open ? (
        <button className={`mt-4 ${action}`} onClick={() => setOpen(true)}>{isCashback ? 'Enroll for cashback' : 'Request institute details'}</button>
      ) : (
        <form aria-label={isCashback ? "Cashback enrollment" : "Institute details request"} className="mt-5 max-w-xl space-y-4 rounded-lg bg-white/70 p-3 sm:p-4 text-sm" onSubmit={enroll}>
          <p className="break-words">{user.name} · {user.email}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required maxLength={20} defaultValue={user.phone} className={field} /></label>
            <label>Alternate mobile number (optional)<input name="alternatePhone" type="tel" maxLength={20} className={field} /></label>
          </div>
          {isCashback && <label className="flex gap-2"><input className="mt-0.5 h-5 w-5 shrink-0" name="hostelInterest" type="checkbox" /> I’m also interested in booking a hostel.</label>}
          <label className="flex gap-2"><input className="mt-0.5 h-5 w-5 shrink-0" name="consent" type="checkbox" required /> I agree that EasyToFindEdu can contact me using these details about {isCashback ? 'this offer' : 'my institute enquiry'}.</label>
          {error && <p role="alert" className="text-red-800">{error}</p>}
          <button className={action} disabled={busy}>{busy ? 'Submitting…' : isCashback ? 'Confirm enrollment' : 'Submit and view details'}</button>
        </form>
      )}
    </section>
  );
}
