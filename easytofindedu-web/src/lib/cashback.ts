export const cashbackLabels = {
  received: 'Request received',
  under_review: 'Eligibility under review',
  approved: 'Approved',
  paid: 'Paid',
  not_eligible: 'Not eligible',
};
export type CashbackStatus = keyof typeof cashbackLabels;
export type CashbackKind = 'institute' | 'hostel';
export type CashbackClaim = { status: CashbackStatus; amount?: number; updatedAt?: string };
export type CashbackClaims = { institute: CashbackClaim; hostel?: CashbackClaim };
export const cashbackLimits: Record<CashbackKind, number> = { institute: 17000, hostel: 4000 };
export const formatCashback = (amount: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(amount);
