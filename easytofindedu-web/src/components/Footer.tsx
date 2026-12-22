import { Link } from 'react-router-dom';
import { Wordmark } from './Logo';
import { links } from '../lib/navigation';
export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div>
          <Wordmark light size={32} />
          <p>© {new Date().getFullYear()} EasyToFindEdu</p>
        </div>
        {[links.slice(0, 3), links.slice(3, 7), [...links.slice(7), ['/login', 'Partner login']]].map(
          (group, i) => (
            <div key={i}>
              <b>{['Discover', 'Plan your career', 'Resources'][i]}</b>
              {group.map(([to, text]) => (
                <Link key={to} to={to}>
                  {text}
                </Link>
              ))}
            </div>
          ),
        )}
      </div>
    </footer>
  );
}
