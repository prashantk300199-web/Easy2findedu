import { Heart } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { serviceBase } from '../lib/endpoint';
import { imageUrl, hostelPlace } from '../lib/format';
import type { Hostel } from '../lib/types';
import { ErrorNote, Spinner } from './primitives';

const endpoint = serviceBase + '/student/auth/wishlist';
let pending: { token: string; request: Promise<Hostel[]> } | undefined;
function load(token: string) {
  if (pending?.token === token) return pending.request;
  const request = fetch(endpoint, {
    headers: { Authorization: 'Bearer ' + token },
    credentials: 'include',
    signal: AbortSignal.timeout(16000),
  })
    .then(async (r) => {
      if (!r.ok) throw Error('Could not load saved hostels (' + r.status + ').');
      const { data } = await r.json();
      if (!Array.isArray(data)) throw Error('Unexpected response for saved hostels.');
      return data.filter((x) => x?._id);
    })
    .finally(() => {
      if (pending?.request === request) pending = undefined;
    });
  pending = { token, request };
  return request;
}
function useSaved() {
  const { user, getToken } = useAuth(),
    token = user?.role === 'student' ? getToken() : null;
  const [items, set] = useState<Hostel[]>([]),
    [error, fail] = useState(''),
    [loading, busy] = useState(!!token),
    [n, next] = useState(0);
  useEffect(() => {
    if (!token) {
      set([]);
      fail('');
      busy(false);
      return;
    }
    let current = true;
    function refresh() {
      next((i) => i + 1);
    }
    window.addEventListener('saved-hostels', refresh);
    busy(true);
    fail('');
    load(token)
      .then((data) => {
        if (current) set(data);
      })
      .catch((e) => {
        if (current) fail(e.message);
      })
      .finally(() => {
        if (current) busy(false);
      });
    return () => {
      current = false;
      window.removeEventListener('saved-hostels', refresh);
    };
  }, [token, n]);
  return { items, error, loading, token, retry: () => next((i) => i + 1) };
}
export function WishlistButton({
  itemId,
  compact,
}: {
  itemId: string;
  itemType: 'hostel';
  compact?: boolean;
}) {
  const { user } = useAuth(),
    { items, token, error, loading, retry } = useSaved(),
    navigate = useNavigate();
  const [saving, wait] = useState(false);
  if (user && user.role !== 'student') return null;
  const saved = items.some((x) => x._id === itemId),
    title = error ? 'Retry saved hostels' : saved ? 'Remove from saved' : 'Save hostel';
  async function toggle() {
    if (!token) {
      navigate('/login');
      return;
    }
    if (error) {
      retry();
      return;
    }
    wait(true);
    try {
      const res = await fetch(endpoint + '/' + encodeURIComponent(itemId), {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        credentials: 'include',
      });
      if (!res.ok) throw Error('Could not update saved hostels (' + res.status + ').');
      pending = undefined;
      window.dispatchEvent(new Event('saved-hostels'));
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Could not save. Please retry.');
    } finally {
      wait(false);
    }
  }
  return (
    <button
      type="button"
      className={compact ? 'save' : 'inline-flex items-center gap-2 border bg-white px-3 text-sm'}
      title={title}
      aria-label={title}
      aria-pressed={saved}
      onClick={toggle}
      disabled={loading || saving}
    >
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
      {!compact && title}
    </button>
  );
}
export function WishlistPage() {
  const { items, token, error, retry, loading } = useSaved();
  return (
    <section className="wrap block-pad">
      <h1 className="mb-6">Saved hostels</h1>
      {!token ? (
        <Link className="btn" to="/login">
          Log in to see saved hostels
        </Link>
      ) : error ? (
        <ErrorNote message={error} retry={retry} />
      ) : loading ? (
        <Spinner />
      ) : !items.length ? (
        <div className="panel">
          <p>You haven’t saved any hostels yet.</p>
          <Link className="btn" to="/hostels">
            Explore hostels
          </Link>
        </div>
      ) : (
        <div className="tiles">
          {items.map((h) => (
            <article key={h._id} className="listing">
              {imageUrl(h.photos?.[0]) && (
                <img
                  src={imageUrl(h.photos?.[0])!}
                  loading="lazy"
                  className="h-48 w-full object-cover"
                  alt={h.name}
                />
              )}
              <div className="copy">
                <h2>{h.name}</h2>
                <p className="place">{hostelPlace(h)}</p>
                <div className="line">
                  <WishlistButton compact itemId={h._id} itemType="hostel" />
                  {h.slug ? (
                    <Link to={'/hostels/' + encodeURIComponent(h.slug)}>View details</Link>
                  ) : (
                    <span>Listing unavailable</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
