import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Tag, X, GraduationCap } from 'lucide-react';
import { serviceBase, guidanceBase } from '../lib/endpoint';
import './offer-banner.css';

export type BannerDesign = {
  title: string;
  description: string;
  button: string;
  destination: string;
  image: string;
  mobileImage: string;
  theme: 'teal' | 'navy' | 'gold';
};
export type Campaign = BannerDesign & {
  _id: string;
  startsAt: string;
  endsAt: string;
  updatedAt: string;
  enabled: boolean;
};
const scholarship: BannerDesign = {
  title: 'Find scholarships for your studies',
  description: 'Check eligibility, award amounts and application deadlines.',
  button: 'Browse scholarships',
  destination: '/career/scholarships',
  image: '',
  mobileImage: '',
  theme: 'gold',
};
const origin =
  import.meta.env.DEV && import.meta.env.VITE_PREVIEW_INSTITUTES === 'true' ? guidanceBase : serviceBase;

export function BannerCard({
  design,
  preview = false,
  onDismiss,
  guide = false,
}: {
  design: BannerDesign;
  preview?: boolean;
  onDismiss?: () => void;
  guide?: boolean;
}) {
  const [failed, setFailed] = useState('');
  const artwork = design.image && failed !== design.image + design.mobileImage;
  const content = artwork ? (
    <picture>
      {design.mobileImage && <source media="(max-width:600px)" srcSet={design.mobileImage} />}
      <img
        src={design.image}
        alt={design.title}
        onError={() => setFailed(design.image + design.mobileImage)}
      />
    </picture>
  ) : (
    <>
      <div className="ribbon-art" aria-hidden="true">
        <span>{guide ? <GraduationCap /> : <Tag />}</span>
      </div>
      <div className="ribbon-copy">
        <strong>{design.title}</strong>
        {design.description && <span>{design.description}</span>}
      </div>
      <span className="ribbon-cta">
        {design.button}
        <ArrowRight size={17} />
      </span>
    </>
  );
  return (
    <aside
      className={'offer-ribbon tone-' + design.theme + (artwork ? ' artwork' : '')}
      aria-label={guide ? 'Scholarship finder' : 'Featured offer'}
    >
      {preview ? (
        <div className="ribbon-body">{content}</div>
      ) : (
        <Link className="ribbon-body" to={design.destination}>
          {content}
        </Link>
      )}
      {onDismiss ? (
        <button aria-label="Dismiss promotion" onClick={onDismiss}>
          <X size={17} />
        </button>
      ) : (
        <span className="ribbon-close" aria-hidden="true">
          <X size={17} />
        </span>
      )}
    </aside>
  );
}

export function OfferBanner({ fallback }: { fallback?: { title: string; to: string } }) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [dismissed, dismiss] = useState(() => sessionStorage.getItem('etf.homeBanner'));
  useEffect(() => {
    let request: AbortController | undefined;
    const refresh = async () => {
      if (document.hidden) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      try {
        const res = await fetch(origin + '/home-banners/current', {
          cache: 'no-store',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (!res.ok) throw Error('HTTP ' + res.status);
        const json = await res.json();
        if (!json.success || !json.data || !('banner' in json.data))
          throw Error('Unexpected promotion response');
        if (!controller.signal.aborted) setCampaign(json.data.banner);
      } catch (err) {
        if (!controller.signal.aborted) {
          console.warn('Homepage offer unavailable.', err);
          setCampaign(null);
        }
      }
    };
    void refresh();
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      request?.abort();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  useEffect(() => {
    if (!campaign) return;
    const delay = Date.parse(campaign.endsAt) - Date.now();
    if (delay > 2147483647) return;
    const timer = setTimeout(() => setCampaign(null), Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [campaign]);
  const active = campaign && Date.parse(campaign.endsAt) > Date.now() ? campaign : null;
  const design: BannerDesign =
    active ??
    (fallback
      ? {
          ...scholarship,
          title: fallback.title,
          description: 'See the hostel listing for offer details and availability.',
          button: 'View offer',
          destination: fallback.to,
          theme: 'teal',
        }
      : scholarship);
  const key = active ? active._id + active.updatedAt : design.destination + design.title;
  if (dismissed === key) return null;
  return (
    <BannerCard
      key={key}
      design={design}
      guide={!active && !fallback}
      onDismiss={() => {
        dismiss(key);
        sessionStorage.setItem('etf.homeBanner', key);
      }}
    />
  );
}
