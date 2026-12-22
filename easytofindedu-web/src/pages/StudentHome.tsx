import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useState } from 'react';
import { WalletModal } from '../components/WalletModal';
export default function StudentHome() {
  const { user, logout } = useAuth(),
    [open, setOpen] = useState(false);
  if (!user) return <Navigate replace to="/login" />;
  if (user.role !== 'student') return <Navigate replace to="/dashboard" />;
  return (
    <div className="wrap block-pad">
      <div className="panel">
        <h1>My account</h1>
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <div className="actions">
          <Link to="/wishlist">Saved hostels</Link>
          <Link to="/career-guidance">Career profile</Link>
          <Link to="/career/recommendations">Recommendations</Link>
          <Link to="/career/chat">AI counsellor</Link>
          <Link to="/career/scholarships">Scholarships</Link>
          <button onClick={() => setOpen(true)}>Wallet & referrals</button>
        </div>
        <button className="btn" onClick={() => void logout()}>
          Log out
        </button>
      </div>
      <WalletModal isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
}
