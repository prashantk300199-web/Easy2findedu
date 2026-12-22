import { useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, ImageOff, MapPin, SlidersHorizontal, X, ArrowLeftRight } from 'lucide-react';
import { catalogue, locations, searchText, type Listing, type Kind } from '../lib/catalogue';
import { useAsync } from '../lib/useAsync';
import { ErrorNote } from './primitives';
import { WishlistButton } from './WishlistButton';
export function Loading() {
  return (
    <div role="status" className="tiles">
      <span className="sr-only">Loading listings</span>
      {[1, 2, 3].map((k) => (
        <div className="skeleton" key={k} />
      ))}
    </div>
  );
}
export function Photo({
  src,
  name,
  priority = false,
}: {
  priority?: boolean;
  src?: string | null;
  name: string;
}) {
  const [broken, setBroken] = useState('');
  if (!src || broken === src)
    return (
      <div className="no-photo">
        <ImageOff /> Photo unavailable
      </div>
    );
  const cdn = src.startsWith('https://res.cloudinary.com/') && src.includes('/upload/');
  const scaled = (width: number) =>
    cdn ? src.replace('/upload/', '/upload/f_auto,q_auto,w_' + width + ',c_limit/') : src;
  return (
    <img
      src={scaled(720)}
      srcSet={cdn ? scaled(480) + ' 480w, ' + scaled(720) + ' 720w' : undefined}
      sizes="(max-width: 500px) min(100vw, 270px), 720px"
      width={720}
      height={400}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      alt={name}
      onError={() => setBroken(src)}
    />
  );
}
export function Card({
  item: r,
  selected,
  toggle,
  priority,
}: {
  priority?: boolean;
  item: Listing;
  selected?: boolean;
  toggle?: () => void;
}) {
  const subtitle = [...r.details.slice(0, 2), ...r.amenities.slice(0, 2)];
  return (
    <article className="listing">
      <div className="media">
        <Link to={r.to}>
          <Photo priority={priority} src={r.photo} name={r.name} />
        </Link>
        <span>{r.type}</span>
        {r.kind === 'hostels' && <WishlistButton itemId={r.id} itemType="hostel" compact />}
      </div>
      <div className="copy">
        <h3>
          <Link to={r.to}>{r.name}</Link>
          {r.verified && (
            <span title="Verified">
              <BadgeCheck size={19} aria-label="Verified" />
            </span>
          )}
        </h3>
        <p className="place">
          <MapPin size={16} />
          <span>{r.place || 'Location not listed'}</span>
        </p>
        {subtitle.length > 0 && <p className="attributes">{subtitle.join(' · ')}</p>}
        {r.terms && <b>{r.terms}</b>}
        {r.kind==="institutes"&&<Link className="fee-link" to={r.to+"#fees"}>Courses &amp; fees <ArrowRight size={15}/></Link>}
        {!!r.beds && <small>{r.beds} beds listed as available</small>}
        <div className="line">
          {toggle && (
            <button aria-pressed={selected} onClick={toggle}>
              <ArrowLeftRight size={16} />
              {selected ? 'Remove' : 'Compare'}
            </button>
          )}
          <Link to={r.to} aria-label={'View details for ' + r.name}>
            View details <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function Directory({ kind }: { kind: Kind }) {
  const { data, loading, error, retry } = useAsync((s) => catalogue(kind, s), [kind]);
  const rows = data?.rows ?? [];
  const [params, update] = useSearchParams(),
    param = (key: string) => params.get(key) || '';
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    update(next, { replace: true, preventScrollReset: true });
  };
  const filter = useRef<HTMLDialogElement>(null),
    compare = useRef<HTMLDialogElement>(null);
  const [picked, set] = useState<Listing[]>([]);
  const q = param('q').toLowerCase().trim(),
    city = param('location').toLowerCase();
  const results = rows.filter(
    (r) =>
      (!q || searchText(r).includes(q)) &&
      (!city || [...r.locations, r.place].join(' ').toLowerCase().includes(city)) &&
      (!param('type') || r.type === param('type') || r.categories?.includes(param('type'))) &&
      (!param('mode') || r.mode === param('mode')) &&
      (!param('room') || r.details.includes(param('room'))) &&
      (!param('amenity') || r.amenities.includes(param('amenity'))) &&
      (!param('food') || r.food) &&
      (!param('available') || r.beds) &&
      (!param('min') || (r.rent && r.rent >= +param('min'))) &&
      (!param('max') || (r.rent && r.rent <= +param('max'))) &&
      (!param('km') || (r.km != null && r.km <= +param('km'))),
  );
  const sort = param('sort');
  if (sort)
    results.sort((a, b) => {
      if (sort === 'Name') return a.name.localeCompare(b.name);
      const rent = sort.startsWith('Rent'),
        aVal = rent ? a.rent : a.year,
        bVal = rent ? b.rent : b.year;
      return !aVal || !bVal
        ? Number(!aVal) - Number(!bVal)
        : (aVal - bVal) * (['Rent low to high', 'Oldest'].includes(sort) ? 1 : -1);
    });
  const input = (key: string, title: string, values?: string[]) => (
    <label>
      {title}
      {values ? (
        <select value={param(key)} onChange={(e) => change(key, e.target.value)}>
          <option value="">All</option>
          {[...new Set(values.filter(Boolean))].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : (
        <input
          type="number"
          min="0"
          inputMode="numeric"
          value={param(key)}
          onChange={(e) => change(key, e.target.value)}
        />
      )}
    </label>
  );
  const housing = kind === 'hostels',
    count = Math.min(results.length, 12 * Math.max(1, Number(param('page')) || 1));
  const attrs = (r: Listing) => [
    r.place,
    r.type,
    r.terms,
    r.details.join(', '),
    r.amenities.join(', '),
    housing && r.beds ? String(r.beds) : '',
  ];
  return (
    <section className="wrap directory">
      <div className="heading">
        <h1>{housing ? 'Student hostels' : kind === 'colleges' ? 'Colleges' : 'Coaching institutes'}</h1>
        <Link to="/explore">
          Explore all <ArrowRight size={16} />
        </Link>
      </div>
      <div className="tools">
        <input
          type="search"
          placeholder="Search by name, course or area"
          aria-label="Search directory"
          value={param('q')}
          onChange={(e) => change('q', e.target.value)}
        />
        <button className="btn" onClick={() => filter.current?.showModal()}>
          <SlidersHorizontal size={17} /> Filters & sort
        </button>
      </div>
      <div className="summary">
        <span aria-live="polite">
          {!loading && !error && results.length + ' results'} {param('location') && 'in ' + param('location')}
        </span>
        {params.size > 0 && <button onClick={() => update({})}>Reset filters</button>}
      </div>
      <dialog className="sheet" ref={filter} aria-label="Filters and sort">
        <div className="heading">
          <h2>Filters & sort</h2>
          <button aria-label="Close filters" onClick={() => filter.current?.close()}>
            <X />
          </button>
        </div>
        <div className="fields">
          {input(
            'sort',
            'Sort by',
            housing ? ['Name', 'Rent low to high', 'Rent high to low'] : ['Name', 'Oldest', 'Newest'],
          )}
          {locations(rows).length > 0 ? (
            input('location', 'Location', locations(rows))
          ) : (
            <label>
              Location
              <input value={param('location')} onChange={(e) => change('location', e.target.value)} />
            </label>
          )}
          {input(
            'type',
            housing ? 'Accommodation' : kind === 'colleges' ? 'Ownership or type' : 'Category',
            rows.flatMap((r) => r.categories?.length ? r.categories : [r.type]),
          )}
          {kind === 'institutes' && input('mode', 'Classes', ['Online', 'Offline'])}
          {housing && (
            <>
              {input('min', 'Min rent (₹)')}
              {input('max', 'Max rent (₹)')}
              {input(
                'room',
                'Room type',
                rows.flatMap((r) => r.details),
              )}
              {rows.some((r) => r.km != null) && input('km', 'Within km of a listed institute')}
              {['food', 'available'].map((key) => (
                <label className="check" key={key}>
                  <input
                    type="checkbox"
                    checked={!!param(key)}
                    onChange={(e) => change(key, e.target.checked ? '1' : '')}
                  />
                  {key === 'food' ? 'Meals offered' : 'Available beds listed'}
                </label>
              ))}
            </>
          )}
          {rows.some((r) => r.amenities.length > 0) &&
            input(
              'amenity',
              kind === 'colleges' ? 'Approval or accreditation' : 'Amenities',
              rows.flatMap((r) => r.amenities),
            )}
        </div>
        <div className="heading">
          <button onClick={() => update({})}>Reset</button>
          <button className="btn" onClick={() => filter.current?.close()}>
            Show {results.length} results
          </button>
        </div>
      </dialog>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorNote message={error} retry={retry} />
      ) : !results.length ? (
        <div className="panel">
          <h2>No {kind} found</h2>
          {rows.length > 0 ? (
            <button className="btn" onClick={() => update({})}>
              Clear all filters
            </button>
          ) : (
            <p>Check again when new listings are published.</p>
          )}
        </div>
      ) : (
        <div className="tiles">
          {results.slice(0, count).map((r) => {
            const selected = picked.some((p) => p.id === r.id);
            return (
              <Card
                key={r.id}
                item={r}
                selected={selected}
                toggle={() =>
                  selected
                    ? set(picked.filter((p) => p.id !== r.id))
                    : picked.length === 3
                      ? compare.current?.showModal()
                      : set([...picked, r])
                }
              />
            );
          })}
        </div>
      )}
      {count < results.length && (
        <button
          className="btn more-results"
          onClick={() => {
            const next = new URLSearchParams(params);
            next.set('page', String(count / 12 + 1));
            update(next, { preventScrollReset: true });
          }}
        >
          Show more ({results.length - count})
        </button>
      )}
      {!!picked.length && (
        <div className="comparebar">
          <button onClick={() => set([])}>Clear</button>
          <button className="btn" disabled={picked.length < 2} onClick={() => compare.current?.showModal()}>
            {picked.length === 1 ? 'Select one more' : 'Compare ' + picked.length + ' of 3'}
          </button>
        </div>
      )}
      <dialog className="sheet comparison" ref={compare} aria-label="Listing comparison">
        <div className="heading">
          <h2>Compare {kind}</h2>
          <button aria-label="Close comparison" onClick={() => compare.current?.close()}>
            <X />
          </button>
        </div>
        <div className="scroll-table">
          <table>
            <thead>
              <tr>
                <th>Listing</th>
                {picked.map((r) => (
                  <th key={r.id}>
                    <Link to={r.to}>{r.name}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                'Location',
                'Type',
                housing ? 'Monthly rent' : 'Overview',
                housing ? 'Room types' : 'Courses',
                kind === 'colleges' ? 'Approvals' : 'Facilities',
                ...(housing ? ['Listed beds available'] : []),
              ].map((a, i) => (
                <tr key={a}>
                  <th>{a}</th>
                  {picked.map((r) => (
                    <td key={r.id}>{attrs(r)[i] || 'Not listed'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </dialog>
    </section>
  );
}
