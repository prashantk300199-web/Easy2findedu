import { Link } from 'react-router-dom';
import { Globe2, Laptop } from 'lucide-react';
export function ProspectPage({ kind }: { kind: 'abroad' | 'online' }) {
  const abroad = kind === 'abroad',
    Icon = abroad ? Globe2 : Laptop;
  return (
    <section className="wrap block-pad">
      <div className="panel">
        <Icon size={32} />
        <h1>{abroad ? 'Study abroad' : 'Online courses'}</h1>
        <p>
          There is no searchable catalogue for this section yet. Use this checklist when comparing your
          options.
        </p>
        {(abroad
          ? [
              [
                'Entry requirements',
                'Check the required subjects, transcripts and language tests with the university.',
              ],
              ['Total budget', 'Include application fees, tuition, housing, insurance and travel.'],
              ['Deadlines', 'Confirm intake, funding and application dates with each institution.'],
            ]
          : [
              [
                'Recognition',
                'Confirm who issues the certificate and whether your target university or employer accepts it.',
              ],
              ['Learning format', 'Check live timings, access to recordings and how questions are answered.'],
              ['Fees', 'Ask about exam charges, study materials, renewal dates and refunds.'],
            ]
        ).map(([t, d]) => (
          <details key={t}>
            <summary>{t}</summary>
            <p>{d}</p>
          </details>
        ))}
        <Link className="btn" to={abroad ? '/career/scholarships' : '/institutes?mode=Online'}>
          {abroad ? 'Explore scholarships' : 'Find institutes with online classes'}
        </Link>
      </div>
    </section>
  );
}
