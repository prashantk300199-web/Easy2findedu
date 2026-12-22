import { useEffect, useState } from 'react';
import { CalendarDays, Monitor, Smartphone, Plus, ImagePlus } from 'lucide-react';
import { BannerCard, type Campaign } from '../../components/OfferBanner';
import './home-banners.css';

type Request = (
  path: string,
  options?: RequestInit,
) => Promise<{ data?: { banners?: Campaign[]; banner?: Campaign }; url?: string }>;
type Form = Omit<Campaign, '_id' | 'updatedAt' | 'enabled'> & { _id?: string };
function local(value: Date) {
  return new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function blank(): Form {
  const now = new Date(),
    end = new Date(now);
  end.setDate(end.getDate() + 7);
  return {
    title: '',
    description: '',
    button: 'View offer',
    destination: '/hostels',
    theme: 'teal',
    startsAt: local(now),
    endsAt: local(end),
    image: '',
    mobileImage: '',
  };
}
function fromRow(row: Campaign): Form {
  const { _id, title, description, button, destination, image, mobileImage, theme } = row;
  return {
    _id,
    title,
    description,
    button,
    destination,
    image,
    mobileImage,
    theme,
    startsAt: local(new Date(row.startsAt)),
    endsAt: local(new Date(row.endsAt)),
  };
}
function state(row: Campaign) {
  if (!row.enabled) return 'Offline';
  if (Date.parse(row.endsAt) <= Date.now()) return 'Expired';
  return Date.parse(row.startsAt) > Date.now() ? 'Scheduled' : 'Active';
}
export default function HomeBanners({ request }: { request: Request }) {
  const [items, setItems] = useState<Campaign[]>([]),
    [draft, setDraft] = useState<Form>(blank);
  const [mobile, setMobile] = useState(false),
    [busy, setBusy] = useState(''),
    [notice, setNotice] = useState(''),
    [error, setError] = useState(''),
    [loadError, setLoadError] = useState(''),
    [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadError('');
    request('/home-banners', { signal: controller.signal, cache: 'no-store' })
      .then((r) => {
        if (!Array.isArray(r.data?.banners)) throw Error('Banner list is unavailable.');
        if (!controller.signal.aborted) setItems(r.data.banners);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setLoadError(e.message);
      });
    return () => controller.abort();
  }, [request, reload]);
  const change = (changes: Partial<Form>) => {
    setNotice('');
    setError('');
    setDraft((prev) => ({ ...prev, ...changes }));
  };
  const select = (row?: Campaign) => {
    setError('');
    setNotice('');
    setDraft(row ? fromRow(row) : blank());
    document.querySelector('.banner-studio')?.scrollIntoView({ block: 'start' });
  };
  async function upload(field: 'image' | 'mobileImage', file?: File) {
    if (!file) return;
    setNotice('');
    setError('');
    if (file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG or WebP file up to 5 MB.');
      return;
    }
    setBusy('Uploading artwork…');
    try {
      const form = new FormData();
      form.append('image', file);
      const result = await request('/blogs/upload-image', { method: 'POST', body: form });
      if (!result.url) throw Error('Upload did not return an image.');
      change({ [field]: result.url });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy('');
    }
  }
  async function save(form: Form, enabled: boolean) {
    if (busy) return;
    setError('');
    setNotice('');
    const { _id, startsAt, endsAt, ...fields } = form;
    if (!fields.title.trim() || !fields.button.trim() || !/^\/(?!\/)/.test(fields.destination)) {
      setError('Add a headline, button label and a link to a page on this site.');
      return;
    }
    const start = new Date(startsAt),
      end = new Date(endsAt);
    if (!(end > start) || (enabled && end.getTime() <= Date.now())) {
      setError('Choose an end time after the start and in the future for published offers.');
      return;
    }
    setBusy('Saving…');
    try {
      const result = await request('/home-banners' + (_id ? '/' + _id : ''), {
        method: _id ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...fields,
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
          enabled,
        }),
      });
      const saved = result.data?.banner;
      if (!saved) throw Error('The banner could not be saved.');
      if (form === draft || _id === draft._id) setDraft(fromRow(saved));
      setItems((prev) => [saved, ...prev.filter((r) => r._id !== saved._id)]);
      setNotice(
        enabled
          ? start.getTime() > Date.now()
            ? 'Banner scheduled.'
            : 'Banner published. New homepage visits will see the active campaign.'
          : 'Saved offline. This banner is hidden from visitors.',
      );
      setReload((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save this banner.');
    } finally {
      setBusy('');
    }
  }
  function imageField(field: 'image' | 'mobileImage', title: string) {
    return (
      <div className="banner-image">
        <label>
          <span>
            <ImagePlus size={16} /> {title}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              void upload(field, e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        {draft[field] && (
          <button
            type="button"
            onClick={() => change(field === 'image' ? { image: '', mobileImage: '' } : { mobileImage: '' })}
          >
            Remove artwork
          </button>
        )}
      </div>
    );
  }
  const design = {
    ...draft,
    title: draft.title || 'Your offer headline',
    button: draft.button || 'View offer',
    image: mobile && draft.mobileImage ? draft.mobileImage : draft.image,
    mobileImage: '',
  };
  const active = items.find((row) => state(row) === 'Active');
  return (
    <section className="banner-studio">
      <header>
        <div>
          <h2>Homepage banners</h2>
          <p>One banner appears below search. When dates overlap, the latest start wins.</p>
        </div>
        <button disabled={!!busy} onClick={() => select()}>
          <Plus size={16} />
          New banner
        </button>
      </header>
      <div className="banner-preview">
        <div>
          <strong>Homepage preview</strong>
          <div>
            {[false, true].map((small) => (
              <button key={String(small)} aria-pressed={mobile === small} onClick={() => setMobile(small)}>
                {small ? <Smartphone size={17} /> : <Monitor size={17} />}
                {small ? 'Mobile' : 'Desktop'}
              </button>
            ))}
          </div>
        </div>
        <div className={mobile ? 'show-mobile' : ''}>
          <BannerCard preview design={design} />
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save(draft, true);
        }}
      >
        <fieldset disabled={!!busy}>
          <legend>{draft._id ? 'Edit banner' : 'Create a banner'}</legend>
          <label>
            Headline
            <input
              required
              maxLength={90}
              value={draft.title}
              onChange={(e) => change({ title: e.target.value })}
            />
          </label>
          <label>
            Description (optional)
            <input
              maxLength={150}
              value={draft.description}
              onChange={(e) => change({ description: e.target.value })}
            />
          </label>
          <label>
            Button label
            <input
              required
              maxLength={32}
              value={draft.button}
              onChange={(e) => change({ button: e.target.value })}
            />
          </label>
          <label>
            Destination path
            <input
              required
              placeholder="/institutes"
              maxLength={500}
              value={draft.destination}
              onChange={(e) => change({ destination: e.target.value })}
            />
          </label>
          <label>
            Starts
            <input
              required
              type="datetime-local"
              value={draft.startsAt}
              onChange={(e) => change({ startsAt: e.target.value })}
            />
          </label>
          <label>
            Ends
            <input
              required
              type="datetime-local"
              value={draft.endsAt}
              onChange={(e) => change({ endsAt: e.target.value })}
            />
          </label>
          <small>
            Times use {Intl.DateTimeFormat().resolvedOptions().timeZone}. The banner is hidden at the end
            time.
          </small>
          <label>
            Template colour
            <select value={draft.theme} onChange={(e) => change({ theme: e.target.value as Form['theme'] })}>
              <option value="teal">Deep teal</option>
              <option value="navy">Midnight navy</option>
              <option value="gold">Warm gold</option>
            </select>
          </label>
          <small>
            Optional artwork replaces the template. The entire image links to your destination. Use the
            headline to describe the offer for screen readers. JPG, PNG or WebP up to 5 MB. Keep the top right
            clear for the close button.
          </small>
          {imageField('image', 'Desktop artwork · 1200 × 200')}
          {draft.image && imageField('mobileImage', 'Mobile artwork · 720 × 320')}
          <div className="banner-actions">
            <button className="publish" type="submit">
              {new Date(draft.startsAt).getTime() > Date.now() ? 'Schedule banner' : 'Publish banner'}
            </button>
            <button type="button" onClick={() => save(draft, false)}>
              {items.find((i) => i._id === draft._id)?.enabled ? 'Save & pause' : 'Save draft'}
            </button>
          </div>
        </fieldset>
      </form>
      {(busy || notice) && <p role="status">{busy || notice}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="banner-history">
        <h3>Campaigns</h3>
        {loadError ? (
          <p role="alert">
            {loadError} <button onClick={() => setReload((n) => n + 1)}>Retry</button>
          </p>
        ) : !items.length ? (
          <p>No banners yet. The homepage uses an available hostel offer or scholarship link.</p>
        ) : (
          items.map((i) => (
            <article key={i._id}>
              <div>
                <strong>{i.title}</strong>
                <small>
                  <CalendarDays size={14} />
                  {new Date(i.startsAt).toLocaleString('en-IN')} –{' '}
                  {new Date(i.endsAt).toLocaleString('en-IN')}
                </small>
              </div>
              <span>
                {active?._id === i._id ? 'Showing now' : state(i) === 'Active' ? 'On standby' : state(i)}
              </span>
              <button disabled={!!busy} onClick={() => select(i)}>
                Edit
              </button>
              {i.enabled && (
                <button disabled={!!busy} onClick={() => save(fromRow(i), false)}>
                  Pause
                </button>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
