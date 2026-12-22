import { House, Compass, GraduationCap, Heart, UserRound } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
export function MobileBottomNav() {
  const { user } = useAuth();
  const items = [
    ['/', 'Home', House],
    ['/explore', 'Explore', Compass],
    ['/career-guidance', 'Career', GraduationCap],
    ['/wishlist', 'Saved', Heart],
    [user ? '/dashboard' : '/login', 'Profile', UserRound],
  ] as const;
  return (
    <nav className="bottom" aria-label="Mobile">
      {items.map(([to, title, Icon]) => (
        <NavLink key={title} to={to}>
          <Icon size={21} />
          {title}
        </NavLink>
      ))}
    </nav>
  );
}
