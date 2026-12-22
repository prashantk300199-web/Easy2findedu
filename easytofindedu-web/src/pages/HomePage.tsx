import { StudentEnquiry } from '../components/StudentEnquiry';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  BookOpen,
  GraduationCap,
  Compass,
  Search,
  MapPin,
  ArrowRight,
  ShieldCheck,
  MessagesSquare,
  School,
  Landmark,
} from 'lucide-react';
import { catalogue, kinds, locations, type Kind, type Listing } from '../lib/catalogue';
import { useAsync } from '../lib/useAsync';
import { Card, Loading } from '../components/Directory';
import { ErrorNote } from '../components/primitives';
import { OfferBanner } from '../components/OfferBanner';
import { fetchBlogs } from '../lib/api';
import { imageUrl } from '../lib/format';
export function Explore() {
  const cards = [
    ['Hostels', 'Student stays', BedDouble, '/hostels'],
    ['Institutes', 'Coaching & exams', BookOpen, '/institutes'],
    ['Colleges', 'Degrees & courses', GraduationCap, '/colleges'],
    ['Careers', 'Explore paths', Compass, '/career-explorer'],
  ] as const;
  return (
    <div className="shortcuts">
      {cards.map(([title, caption, Icon, to]) => (
        <Link key={to} to={to}>
          <span>
            <Icon size={26} />
          </span>
          <div>
            <strong>{title}</strong>
            <small>{caption}</small>
          </div>
          <ArrowRight size={18} />
        </Link>
      ))}
    </div>
  );
}
function Finder({ items }: { items: Record<Kind, Listing[]> }) {
  const [kind, select] = useState<Kind>('hostels'),
    [query, type] = useState(''),
    [place, choose] = useState('');
  const navigate = useNavigate();
  const cities = locations(items[kind]);
  return (
    <section className="finder">
      <div className="wrap">
        <picture>
          <source media="(min-width:768px)" srcSet="/students.webp" />
          <img
            className="students"
            fetchPriority="high"
            src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
            width="1100"
            height="740"
            alt="Students studying together in a library"
          />
        </picture>
        <div className="intro">
          <div className="hero-service">
            <StudentEnquiry />
          </div>
          <h1>
            Find your place to study.
            <br />
            <span>And somewhere to stay.</span>
          </h1>
          <p>
            Compare colleges, coaching institutes and hostels. Explore career paths and scholarships in one
            place.
          </p>
        </div>
        <form
          role="search"
          className="find"
          onSubmit={(e) => {
            e.preventDefault();
            const params = new URLSearchParams();
            if (place) params.set('location', place.trim());
            if (query.trim()) params.set('q', query.trim());
            navigate('/' + kind + '?' + params);
          }}
        >
          <label>
            <School />
            <select
              aria-label="Category"
              value={kind}
              onChange={(e) => {
                select(e.target.value as Kind);
                choose('');
                type('');
              }}
            >
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {k[0].toUpperCase() + k.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <MapPin />
            <input
              type="search"
              list="locations"
              placeholder="Location"
              aria-label="Location"
              value={place}
              onChange={(e) => choose(e.target.value)}
            />
          </label>
          <datalist id="locations">
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </datalist>
          <label>
            <Search />
            <input
              type="search"
              list="suggestions"
              placeholder={kind === 'hostels' ? 'Search by hostel name or area' : 'Search by name or course'}
              aria-label="Search listings"
              value={query}
              onChange={(e) => type(e.target.value)}
            />
          </label>
          <datalist id="suggestions">
            {query &&
              items[kind]
                .filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))
                .slice(0, 7)
                .map((r) => <option key={r.id}>{r.name}</option>)}
          </datalist>
          <button className="btn">
            Search <ArrowRight size={19} />
          </button>
        </form>
        <div className="popular">
          {cities.length > 0 && (
            <>
              <b>Locations</b>
              {cities.slice(0, 4).map((city) => (
                <Link key={city} to={'/' + kind + '?location=' + encodeURIComponent(city)}>
                  {city}
                </Link>
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
function Guides() {
  const { data, loading, error, retry } = useAsync((s) => fetchBlogs(3, s), []);
  return (
    <section>
      <div className="heading">
        <h2>Student guides</h2>
        <Link to="/journal">
          All guides <ArrowRight size={16} />
        </Link>
      </div>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorNote message={error} retry={retry} />
      ) : !data?.length ? (
        <p>No guides published yet.</p>
      ) : (
        <div className="tiles">
          {data.map((post) => (
            <Link className="listing" key={post._id} to={'/journal/' + encodeURIComponent(post.slug)}>
              {imageUrl(post.coverImage) && (
                <img
                  loading="lazy"
                  width={400}
                  height={176}
                  className="w-full h-44 object-cover"
                  src={imageUrl(post.coverImage)!}
                  alt=""
                />
              )}
              <h3 className="p-5">{post.title}</h3>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
export function HomePage({ compact = false }: { compact?: boolean }) {
  const hostels = useAsync((s) => catalogue('hostels', s, true), []),
    institutes = useAsync((s) => catalogue('institutes', s, true), []),
    colleges = useAsync((s) => catalogue('colleges', s), []);
  const promo = hostels.data?.rows.find((r) => r.offer);
  const services = [
    ['Career guidance', 'Build a profile from your interests and skills.', Compass, '/career-guidance'],
    ['Scholarship finder', 'Check eligibility and application deadlines.', Landmark, '/career/scholarships'],
    ['AI counsellor', 'Ask about a course or plan your next step.', MessagesSquare, '/career/chat'],
  ] as const;
  return (
    <>
      {!compact && (
        <Finder
          items={{
            hostels: hostels.data?.rows ?? [],
            institutes: institutes.data?.rows ?? [],
            colleges: colleges.data?.rows ?? [],
          }}
        />
      )}
      <div className="wrap home">
        {compact && <h1>Explore</h1>}
        {!compact && (
          <OfferBanner
            fallback={promo ? { to: promo.to, title: promo.name + ' · ' + promo.offer } : undefined}
          />
        )}
        <Explore />
        {kinds.map((kind, i) => {
          const { data, error, retry, loading } = [hostels, institutes, colleges][i];
          const featured = data?.rows
            .toSorted(
              (a, b) =>
                Number(!!b.photo) +
                Number(!!b.place) +
                Number(!!b.year) +
                Number(!!b.verified) -
                Number(!!a.photo) -
                Number(!!a.place) -
                Number(!!a.year) -
                Number(!!a.verified),
            )
            .slice(0, 3);
          return (
            <section key={kind}>
              <div className="heading">
                <h2>{['Featured hostels', 'Explore institutes', 'Discover colleges'][i]}</h2>
                <Link to={'/' + kind}>
                  View all {data?.total ? '(' + data.total + ')' : ''}
                  <ArrowRight size={17} />
                </Link>
              </div>
              {loading ? (
                <Loading />
              ) : error ? (
                <ErrorNote message={error} retry={retry} />
              ) : !featured?.length ? (
                <p>No published {kind} yet.</p>
              ) : (
                <div className="tiles">
                  {featured.map((item, i) => (
                    <Card priority={kind === 'hostels' && i === 0} key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
        <section>
          <h2>Plan your next step</h2>
          <div className="tiles">
            {services.map(([title, desc, Icon, to]) => (
              <Link key={to} className="guide" to={to}>
                <Icon size={26} />
                <h3>{title}</h3>
                <p>{desc}</p>
                <ArrowRight size={19} />
              </Link>
            ))}
          </div>
        </section>
        <Guides />
        <aside className="trust">
          <ShieldCheck size={32} />
          <div>
            <h3>Before you decide</h3>
            <p>
              Only listings marked verified have a recorded verification status. Confirm fees, availability
              and refund terms directly with the provider before paying.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
