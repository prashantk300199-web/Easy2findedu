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

export async function requestInstituteOffer(id: string, token: string, init?: RequestInit): Promise<OfferDetails> {
  const response = await fetch(`${API_BASE_URL}/institutes/${encodeURIComponent(id)}/offer`, {
    ...init,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || 'Could not open the institute offer.');
  return body.data;
}

export function InstituteOffer({ id, onEnrolled, statusError }: { id: string; onEnrolled: () => void; statusError?: string | null }) {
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
      });
      onEnrolled();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not enroll.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'mt-1 block w-full min-h-12 rounded border border-cream-300 bg-white px-3 py-2 text-base';
  const action = 'inline-flex min-h-12 w-full items-center justify-center rounded bg-night-900 px-5 py-3 text-sm font-semibold text-cream-100 hover:bg-night-700 disabled:opacity-50 sm:w-auto';

  return (
    <section className="my-6 rounded-xl sm:my-10 border border-gold-500/40 bg-gold-100 p-4 text-ink sm:p-8">
      <h2 className="font-display text-2xl">Institute enrollment offer</h2>
      <ul className="mt-3 space-y-1 text-sm">
        <li>Minimum fees</li>
        <li>Up to ₹17,000 cashback on eligible institute enrollment</li>
        <li>₹4,000 additional cashback on eligible hostel booking</li>
      </ul>
      <p className="mt-4 text-sm">Enroll to see fees, batch start dates, and institute contact details.</p>
      {statusError && <p role="alert" className="mt-3 text-sm text-red-800">{statusError}</p>}
      {user?.role !== 'student' || !getToken() ? (
        <Link className={`mt-4 ${action}`} to={login}>Sign in as a student</Link>
      ) : !open ? (
        <button className={`mt-4 ${action}`} onClick={() => setOpen(true)}>Enroll and unlock details</button>
      ) : (
        <form className="mt-5 max-w-xl space-y-4 rounded-lg bg-white/70 p-3 sm:p-4 text-sm" onSubmit={enroll}>
          <p className="break-words">{user.name} · {user.email}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required maxLength={20} defaultValue={user.phone} className={field} /></label>
            <label>Alternate mobile number (optional)<input name="alternatePhone" type="tel" maxLength={20} className={field} /></label>
          </div>
          <label className="flex gap-2"><input className="mt-0.5 h-5 w-5 shrink-0" name="hostelInterest" type="checkbox" /> I’m also interested in booking a hostel.</label>
          <label className="flex gap-2"><input className="mt-0.5 h-5 w-5 shrink-0" name="consent" type="checkbox" required /> I agree that EasyToFindEdu can contact me using these details about this offer.</label>
          {error && <p role="alert" className="text-red-800">{error}</p>}
          <button className={action} disabled={busy}>{busy ? 'Enrolling…' : 'Confirm enrollment'}</button>
        </form>
      )}
    </section>
  );
}
