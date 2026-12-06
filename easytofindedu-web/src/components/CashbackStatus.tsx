import { cashbackLabels, formatCashback, type CashbackClaims } from '../lib/cashback';

export function CashbackStatus({ claims }: { claims: CashbackClaims }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {(['institute', 'hostel'] as const).map(kind => {
        const claim = claims[kind];
        if (!claim) return null;
        return (
          <div key={kind} className="rounded border border-cream-300 bg-cream-100 p-4">
            <dt className="text-sm font-medium text-ink">{kind === 'institute' ? 'Institute' : 'Hostel'} cashback</dt>
            <dd className="mt-2 text-sm text-ink-700">
              <span>{cashbackLabels[claim.status]}</span>
              {claim.amount != null && <span className="ml-2 font-semibold">{formatCashback(claim.amount)}</span>}
              {claim.updatedAt && <p className="mt-1 text-xs text-ink-500">
                Updated {new Date(claim.updatedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
              </p>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
