import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Photo } from './Directory';
export function Gallery({ photos, name }: { photos: (string | null | undefined)[]; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const urls = [...new Set(photos.filter(Boolean))];
  const move = (dir: number) => {
    const el = ref.current;
    if (el)
      el.scrollBy({
        left: dir * (el.firstElementChild?.clientWidth || el.clientWidth) + dir * 12,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
  };
  if (!urls.length) return <p className="my-5 text-ink-500">No photographs published yet.</p>;
  return (
    <section aria-label="Listing photos">
      <div className="gallery" tabIndex={0} ref={ref}>
        {urls.map((src, i) => (
          <div key={src}>
            <Photo src={src} name={name + ' · photo ' + (i + 1)} />
          </div>
        ))}
      </div>
      {urls.length > 1 && (
        <div className="gallery-controls">
          <span>{urls.length} photos</span>
          <button aria-label="Previous photo" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next photo" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
