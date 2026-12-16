import { useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../lib/api';
import { useAsync } from '../lib/useAsync';

type Kind = 'hostel' | 'institute' | 'college';
type Listing = { _id: string; name: string };
type OfferFields = {
  title: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: string;
  validFrom: string;
  validTill: string;
  isActive: boolean;
};
type Offer = Omit<OfferFields, 'discountValue'> & { _id: string; discountValue: number };

const inputStyle = 'mt-1 block w-full rounded border border-slate-500 bg-slate-900 p-2.5 text-white';
const buttonStyle = 'rounded border border-amber-300/50 px-3 py-2 text-amber-100 hover:bg-slate-700 disabled:opacity-60';

function localDateTime(value = new Date().toISOString()) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function discount(offer: Offer) {
  return offer.discountType === 'percentage' ? `${offer.discountValue}% off` :
    `${offer.discountValue.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })} off`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/listing-offers/${path}`, init);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status})`);
  return payload.data;
}

export function ListingOffers({ kind, listingId }: { kind: Kind; listingId: string }) {
  const { data } = useAsync(signal => request<Offer[]>(`${kind}/${listingId}`, { signal }), [kind, listingId]);
  if (!data?.length) return null;
  return (
    <section aria-label="Listing offers" className="my-8 rounded-lg border border-gold-500/50 bg-gold-100 p-5 text-slate-900">
      <h2 className="font-display text-2xl">Offers from this {kind}</h2>
      <ul className="mt-4 space-y-4">
        {data.map(offer => (
          <li key={offer._id} className="border-t border-slate-900/20 pt-3">
            <h3 className="font-semibold">{offer.title} · {discount(offer)}</h3>
            {offer.description && <p className="mt-1 whitespace-pre-wrap break-words">{offer.description}</p>}
            <p className="mt-1 text-sm">Ends {new Date(offer.validTill).toLocaleString('en-IN')}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OwnerListingOffers({ kind }: { kind: Kind }) {
  const { getToken, user } = useAuth();
  const token = getToken();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const [listingId, setListingId] = useState('');
  const listings = useAsync(signal => token ? request<Listing[]>(`${kind}/mine`, { signal, headers }) : Promise.resolve([]), [kind, token]);
  const selectedId = listings.data?.find(listing => listing._id === listingId)?._id ?? listings.data?.[0]?._id;
  if (!user || !token) return null;
  return (
    <section className="my-8 rounded-lg border border-slate-600 bg-slate-950 p-5 text-slate-100">
      <h2 className="font-display text-2xl">Listing offers</h2>
      {listings.loading && <p role="status">Loading your listings…</p>}
      {listings.error && <p role="alert">{listings.error}</p>}
      {listings.data?.length === 0 && <p className="mt-2">Offers can be added once your {kind} listing has been created.</p>}
      {selectedId && (
        <>
          <label className="mt-3 block">Listing
            <select className={inputStyle} value={selectedId} onChange={event => setListingId(event.target.value)}>
              {listings.data?.map(listing => <option key={listing._id} value={listing._id}>{listing.name}</option>)}
            </select>
          </label>
          <OfferEditor key={selectedId} path={`${kind}/${selectedId}/manage`} token={token} />
        </>
      )}
    </section>
  );
}

function OfferEditor({ path, token }: { path: string; token: string }) {
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const [revision, setRevision] = useState(0);
  const offers = useAsync(signal => request<Offer[]>(path, { signal, headers }), [path, token, revision]);
  const [form, setForm] = useState<OfferFields | null>(null);
  const [editingId, setEditingId] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function edit(offer?: Offer) {
    setEditingId(offer?._id ?? '');
    setMessage('');
    setError('');
    setForm(offer ? {
      title: offer.title, description: offer.description ?? '', discountType: offer.discountType,
      discountValue: String(offer.discountValue), validFrom: localDateTime(offer.validFrom),
      validTill: localDateTime(offer.validTill), isActive: offer.isActive,
    } : {
      title: '', description: '', discountType: 'percentage', discountValue: '',
      validFrom: localDateTime(), validTill: '', isActive: true,
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    setError('');
    try {
      await request(editingId ? `${path}/${editingId}` : path, {
        method: editingId ? 'PUT' : 'POST', headers,
        body: JSON.stringify({
          ...form, discountValue: Number(form.discountValue),
          validFrom: new Date(form.validFrom).toISOString(), validTill: new Date(form.validTill).toISOString(),
        }),
      });
      setForm(null);
      setMessage(editingId ? 'Offer updated.' : 'Offer added.');
      setRevision(value => value + 1);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save the offer.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4">
      {offers.loading && <p role="status">Loading offers…</p>}
      {offers.error && <p role="alert">{offers.error}</p>}
      {offers.data?.length === 0 && <p className="mb-3">No offers for this listing yet.</p>}
      {!!offers.data?.length && (
        <ul className="mb-4 divide-y divide-slate-700">
          {offers.data.map(offer => (
            <li key={offer._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span>{offer.title} · {discount(offer)}{!offer.isActive ? ' · Hidden' :
                new Date(offer.validTill) <= new Date() ? ' · Ended' :
                  new Date(offer.validFrom) > new Date() ? ' · Scheduled' : ' · Active'}</span>
              <button type="button" className={buttonStyle} disabled={saving} onClick={() => edit(offer)}>Edit {offer.title}</button>
            </li>
          ))}
        </ul>
      )}
      {message && <p role="status" className="mb-3 text-green-200">{message}</p>}
      {!form && <button type="button" className={buttonStyle} onClick={() => edit()}>Add offer</button>}
      {form && (
        <form onSubmit={submit} className="space-y-3">
          <h3 className="font-semibold">{editingId ? 'Edit offer' : 'Add offer'}</h3>
          <fieldset disabled={saving} className="min-w-0 space-y-3">
            <label className="block">Offer title
              <input className={inputStyle} required maxLength={100} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="block">Details and terms
              <textarea className={inputStyle} maxLength={500} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>Discount type
                <select className={inputStyle} value={form.discountType} onChange={e => setForm({ ...form, discountType: e.target.value === 'flat' ? 'flat' : 'percentage' })}>
                  <option value="percentage">Percentage</option><option value="flat">Fixed amount (₹)</option>
                </select>
              </label>
              <label>Discount value
                <input className={inputStyle} type="number" required min="0.01" step="0.01" max={form.discountType === 'percentage' ? 100 : undefined} value={form.discountValue} onChange={e => setForm({ ...form, discountValue: e.target.value })} />
              </label>
              <label>Starts
                <input className={inputStyle} type="datetime-local" required value={form.validFrom} onChange={e => setForm({ ...form, validFrom: e.target.value })} />
              </label>
              <label>Ends
                <input className={inputStyle} type="datetime-local" required min={form.validFrom} value={form.validTill} onChange={e => setForm({ ...form, validTill: e.target.value })} />
              </label>
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />
              Show on the listing during these dates
            </label>
          </fieldset>
          {error && <p role="alert" className="text-red-200">{error}</p>}
          <div className="flex gap-3">
            <button className={buttonStyle} disabled={saving}>{saving ? 'Saving…' : 'Save offer'}</button>
            <button className={buttonStyle} type="button" disabled={saving} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
