import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LockKeyhole, BookOpen, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { serviceBase } from '../lib/endpoint';
import type { Institute } from '../lib/types';

type Course = NonNullable<Institute['courseFees']>[number];
type PrivateFees = {
  courseFees: Course[];
  structures: {
    course?: { name?: string };
    actualFee?: number;
    registrationAmount?: number;
    easyToFindOfferPrice?: number;
    refundPolicy?: string;
  }[];
  feeClarity?: string;
  refundPolicy?: string;
  feeIncludesGst?: boolean;
};
const fields = [
  ['totalPayableAmount', 'Total payable'],
  ['registrationFee', 'Registration'],
  ['admissionFee', 'Admission'],
  ['courseFee', 'Course'],
  ['monthlyFee', 'Monthly'],
  ['quarterlyFee', 'Quarterly'],
  ['materialFee', 'Materials'],
  ['kitFee', 'Kit'],
  ['examFee', 'Exam'],
  ['certificationFee', 'Certification'],
  ['otherCharges', 'Other charges'],
] as const;
function price(value: unknown) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const number = Number(raw.replaceAll(',', '').replace(/^₹/, ''));
  return Number.isFinite(number) ? '₹' + number.toLocaleString('en-IN') : raw;
}
export function InstituteFees({ institute }: { institute: Institute }) {
  const { user, getToken } = useAuth();
  return (
    <FeePanel
      key={institute._id + '-' + user?._id}
      institute={institute}
      student={user?.role === 'student'}
      token={getToken()}
    />
  );
}
function FeePanel({
  institute,
  student,
  token,
}: {
  institute: Institute;
  student: boolean;
  token: string | null;
}) {
  const [data, setData] = useState<PrivateFees | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const ref = useRef<HTMLElement>(null);
  const courses = (institute.courseFees ?? []).filter(Boolean);
  const available = institute.hasFeeDetails ?? courses.some((c) => fields.some(([k]) => !!c[k]));
  useEffect(() => {
    if (location.hash === '#fees') ref.current?.scrollIntoView({ block: 'start' });
  }, []);
  async function unlock() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(serviceBase + '/institutes/' + institute._id + '/fee-access', {
        method: 'POST',
        credentials: token ? 'omit' : 'include',
        cache: 'no-store',
        signal: AbortSignal.timeout(18000),
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify({ shareContact: true }),
      });
      if (response.status === 401 || response.status === 403)
        throw Error('Sign in with a verified student account to continue.');
      if (!response.ok) throw Error('Fee information is unavailable. Please try again later.');
      const result = await response.json();
      if (!Array.isArray(result.data?.courseFees) || !Array.isArray(result.data?.structures))
        throw Error('We could not verify these fees.');
      setData(result.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load fees. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section id="fees" className="fee-panel" ref={ref}>
      <div className="fee-heading">
        <BookOpen size={22} />
        <h2>Courses &amp; fees</h2>
      </div>
      {courses.map((c, i) => (
        <details key={c.courseId || i}>
          <summary>
            {c.courseName || 'Course ' + (i + 1)}
            <small>{[c.category, c.duration, c.mode].filter(Boolean).join(' · ')}</small>
          </summary>
          {c.eligibility && <p>Eligibility · {c.eligibility}</p>}
          <p>
            {c.description ||
              (!c.eligibility ? 'Ask the institute about its syllabus and entry requirements.' : '')}
          </p>
        </details>
      ))}
      {data ? (
        <div className="fee-breakdown">
          <p role="status">
            <ShieldCheck size={18} /> Your request has been shared with the admin team.
          </p>
          {data.courseFees.map((c, i) => (
            <article key={i}>
              <h3>{c.courseName || 'Course fees'}</h3>
              <dl>
                {fields.map(
                  ([k, title]) =>
                    price(c[k]) && (
                      <div key={k}>
                        <dt>{title}</dt>
                        <dd>{price(c[k])}</dd>
                      </div>
                    ),
                )}
              </dl>
              {typeof (c.feeIncludesGst ?? data.feeIncludesGst) === 'boolean' && (
                <small>{(c.feeIncludesGst ?? data.feeIncludesGst) ? 'GST included' : 'GST extra'}</small>
              )}
            </article>
          ))}
          {data.structures.map((s, i) => (
            <article key={i}>
              <h3>{s.course?.name || 'Fee structure'}</h3>
              {s.actualFee != null && <p>Tuition · {price(s.actualFee)}</p>}
              {s.registrationAmount != null && <p>Registration · {price(s.registrationAmount)}</p>}
              {s.easyToFindOfferPrice != null && <p>Offer · {price(s.easyToFindOfferPrice)}</p>}
              <p>{s.refundPolicy}</p>
            </article>
          ))}
          <p>{data.feeClarity}</p>
          <p>{data.refundPolicy}</p>
        </div>
      ) : available ? (
        <div className="fee-lock">
          <LockKeyhole size={21} />
          <div>
            <h3>Student fee breakdown</h3>
            <p>
              {student
                ? 'By requesting fees, you share your name, email, phone number if available and institute choice with the EasyToFindEdu admin team for follow-up.'
                : 'Sign in with a student account to request tuition, registration and other published charges.'}
            </p>
            {error && <p role="alert">{error}</p>}
            {!student || error.startsWith('Sign in') ? (
              <Link className="btn" to={'/login?institute=' + encodeURIComponent(institute._id)}>
                Sign in to view fees <ArrowRight size={17} />
              </Link>
            ) : (
              <button className="btn" disabled={busy} onClick={unlock}>
                {busy ? 'Requesting…' : 'Share details & view fees'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <p>Fees have not been published for this institute.</p>
      )}
    </section>
  );
}
