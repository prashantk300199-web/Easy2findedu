import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, UserRound, ChevronDown, Heart, Wallet, LogOut } from 'lucide-react';
import { Wordmark } from './Logo';
import { useAuth } from '../contexts/AuthContext';
import { WalletModal } from './WalletModal';
import { links } from '../lib/navigation';
export function Navbar() {
  const { user, logout } = useAuth(),
    [open, setOpen] = useState(false),
    [wallet, setWallet] = useState(false);
  const location = useLocation(),
    toggle = useRef<HTMLButtonElement>(null),
    header = useRef<HTMLElement>(null);
  useEffect(() => setOpen(false), [location]);
  useEffect(() => {
    function close(e: PointerEvent) {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  const student = user?.role === 'student';
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <header
        ref={header}
        className="topbar"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
            toggle.current?.focus();
          }
        }}
      >
        <div className="wrap bar">
          <Wordmark size={34} />
          <nav aria-label="Primary">
            {links.slice(0, 5).map(([to, title]) => (
              <NavLink key={to} to={to}>
                {title}
              </NavLink>
            ))}
          </nav>
          <button
            ref={toggle}
            className="more"
            aria-expanded={open}
            aria-controls="menu"
            aria-label="More destinations"
            onClick={() => setOpen(!open)}
          >
            <span>
              More <ChevronDown size={15} />
            </span>
            {open ? <X /> : <Menu />}
          </button>
          <Link className="btn" to={user ? '/dashboard' : '/login'}>
            <UserRound size={17} />
            {user ? 'Account' : 'Log in'}
          </Link>
          {open && (
            <nav id="menu" aria-label="All destinations">
              {links.map(([to, title], i) => (
                <NavLink key={to} className={i < 5 ? 'small-only' : ''} to={to}>
                  {title}
                </NavLink>
              ))}
              {location.pathname !== '/career/chat' && (
                <button
                  onClick={() => {
                    setOpen(false);
                    window.dispatchEvent(new Event('open-assistant'));
                  }}
                >
                  Student assistant
                </button>
              )}
              {student && (
                <>
                  <Link to="/cashback">My Cashback</Link>
                  <Link to="/wishlist">
                    <Heart size={17} /> Saved hostels
                  </Link>
                  <button
                    onClick={() => {
                      setWallet(true);
                      setOpen(false);
                    }}
                  >
                    <Wallet size={17} /> Wallet
                  </button>
                </>
              )}
              {user && !student && <Link to="/profile">Partner profile</Link>}
              {user && (
                <button
                  onClick={() => {
                    setOpen(false);
                    void logout();
                  }}
                >
                  <LogOut size={17} /> Log out
                </button>
              )}
            </nav>
          )}
        </div>
      </header>
      <WalletModal isOpen={wallet} onClose={() => setWallet(false)} />
    </>
  );
}
