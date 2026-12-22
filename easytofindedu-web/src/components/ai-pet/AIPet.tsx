import { useCallback, useEffect, useMemo, useState } from 'react';
import { Owl } from './Owl';
import { useLocation } from 'react-router-dom';
import { lazy, Suspense } from 'react';
const AIPetChat = lazy(() => import('./AIPetChat').then((m) => ({ default: m.AIPetChat })));

export function AIPet() {
  const location = useLocation();
  const pathname = location.pathname;
  const [open, setOpen] = useState(false);
  const [contextIds, setContextIds] = useState<{
    hostels?: string[];
    institutes?: string[];
    colleges?: string[];
  }>({});
  const [hidden, hide] = useState(() => localStorage.getItem('etf_hide_assistant') === 'yes');
  useEffect(() => {
    const show = () => {
      hide(false);
      setOpen(true);
      localStorage.removeItem('etf_hide_assistant');
    };
    window.addEventListener('open-assistant', show);
    return () => window.removeEventListener('open-assistant', show);
  }, []);
  // Keep the mobile launcher in the header, clear of bottom navigation. Hide the pet on routes where it would interfere (admin / dashboards / login).
  const shouldHide = useMemo(() => {
    if (!pathname) return false;
    if (
      pathname.startsWith('/admin') ||
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/hostel-dashboard') ||
      pathname.startsWith('/institute-dashboard') ||
      pathname.startsWith('/institute-registration') ||
      pathname.startsWith('/institute-owner') ||
      pathname.startsWith('/college-dashboard') ||
      pathname.startsWith('/college-registration') ||
      pathname.startsWith('/college-owner') ||
      pathname === '/login' ||
      pathname === '/career/chat'
    ) {
      return true;
    }
    return false;
  }, [pathname]);

  // Read the currently-viewed hostel/institute/college id off the URL so the
  // pet can offer contextual comparisons.
  useEffect(() => {
    const set: { hostels?: string[]; institutes?: string[]; colleges?: string[] } = {};
    const hostel = pathname.match(/^\/hostels\/([^/?#]+)/);
    const inst = pathname.match(/^\/institutes\/([^/?#]+)/);
    const coll = pathname.match(/^\/colleges\/([^/?#]+)/);
    if (hostel) set.hostels = [hostel[1]];
    if (inst) set.institutes = [inst[1]];
    if (coll) set.colleges = [coll[1]];
    setContextIds(set);
  }, [pathname]);

  const handleListingsShown = useCallback(
    (buckets: { hostels: string[]; institutes: string[]; colleges: string[] }) => {
      setContextIds((prev) => ({
        hostels: prev.hostels ? Array.from(new Set([...prev.hostels, ...buckets.hostels])) : buckets.hostels,
        institutes: prev.institutes
          ? Array.from(new Set([...prev.institutes, ...buckets.institutes]))
          : buckets.institutes,
        colleges: prev.colleges
          ? Array.from(new Set([...prev.colleges, ...buckets.colleges]))
          : buckets.colleges,
      }));
    },
    [],
  );

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  if (shouldHide || hidden) return null;
  return (
    <>
      {!open && (
        <button
          className="assistant fixed motion-safe:transition-transform motion-safe:hover:scale-105"
          title="Ask Ollie, your student assistant"
          aria-label="Open student assistant"
          onClick={() => setOpen(true)}
        >
          <Owl />
          <span>Ask Ollie</span>
        </button>
      )}{' '}
      {open && (
        <Suspense
          fallback={
            <p role="status" className="assistant">
              Opening chat…
            </p>
          }
        >
          <AIPetChat
            open={open}
            onClose={() => setOpen(false)}
            onHide={() => {
              setOpen(false);
              hide(true);
              localStorage.setItem('etf_hide_assistant', 'yes');
            }}
            pathname={pathname}
            contextListingIds={contextIds}
            onListingsShown={handleListingsShown}
          />
        </Suspense>
      )}
    </>
  );
}

export default AIPet;
