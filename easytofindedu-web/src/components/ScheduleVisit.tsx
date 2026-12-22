import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, CheckCircle2, X } from 'lucide-react';
import { serviceBase } from '../lib/endpoint';
import { useAuth } from '../contexts/AuthContext';

interface ScheduleVisitProps {
  propertyId: string;
  propertyType: 'hostel' | 'college' | 'institute';
  propertyName: string;
}
function localDay() {
  const now = new Date();
  return new Date(now.getTime() - 60000 * now.getTimezoneOffset()).toISOString().slice(0, 10);
}
export function ScheduleVisit({ propertyId, propertyType, propertyName }: ScheduleVisitProps) {
  const { user, getToken } = useAuth();
  const modal = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [error, setError] = useState('');
  const [date, setDate] = useState(localDay);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const when = new Date(values.preferredDate + 'T' + values.preferredTime);
    if (!Number.isFinite(when.getTime()) || when.getTime() <= Date.now()) {
      setError('Choose a date and time in the future.');
      return;
    }
    if (
      !String(values.studentName).trim() ||
      !/^\d{7,15}$/.test(String(values.studentPhone).replace(/\D/g, ''))
    ) {
      setError('Check your name and phone number.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const token = getToken();
      const response = await fetch(serviceBase + '/schedule-visit', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        signal: AbortSignal.timeout(18000),
        body: JSON.stringify({ ...values, propertyId, propertyType }),
      });
      if (!response.ok || !(await response.json()).success)
        throw Error('We could not confirm your request. Please try again.');
      setSent(true);
    } catch {
      setError('We could not confirm your request. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="visit-control">
        <button
          className="btn"
          aria-haspopup="dialog"
          onClick={() => {
            setDate(localDay());
            setSent(false);
            setError('');
            modal.current?.showModal();
          }}
        >
          <CalendarDays size={19} />
          Schedule a visit
        </button>
      </div>
      {createPortal(
        <dialog
          className="contact-sheet visit-form"
          ref={modal}
          role="dialog"
          aria-label="Schedule a visit"
          onCancel={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <button
            className="sheet-close"
            aria-label="Close visit form"
            disabled={busy}
            onClick={() => modal.current?.close()}
          >
            <X size={20} />
          </button>
          {sent ? (
            <div role="status">
              <CheckCircle2 size={34} />
              <h2>Visit requested</h2>
              <p>
                Your request for {propertyName} has been sent. Please wait for confirmation before travelling.
              </p>
              <button className="btn" onClick={() => modal.current?.close()}>
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <h2>Schedule a visit</h2>
              <div className="visit-address">
                <CalendarDays size={20} />
                <strong>{propertyName}</strong>
              </div>
              <label>
                Full name
                <input
                  name="studentName"
                  autoComplete="name"
                  required
                  maxLength={100}
                  defaultValue={user?.name}
                />
              </label>
              <label>
                Phone number
                <input
                  name="studentPhone"
                  autoComplete="tel"
                  required
                  type="tel"
                  pattern="[+0-9 ()\-]{7,20}"
                  maxLength={20}
                  defaultValue={user?.phone}
                />
              </label>
              <label>
                Email address
                <input
                  name="studentEmail"
                  type="email"
                  required
                  autoComplete="email"
                  defaultValue={user?.email}
                />
              </label>
              <div className="visit-date">
                <label>
                  Preferred date
                  <input name="preferredDate" required type="date" min={date} />
                </label>
                <label>
                  Preferred time
                  <input name="preferredTime" required type="time" />
                </label>
              </div>
              <label>
                Message (optional)
                <textarea
                  name="message"
                  rows={2}
                  maxLength={1000}
                  placeholder="Anything the team should know?"
                />
              </label>
              <small>The admin team will receive your details and contact you to confirm the visit.</small>
              {error && <p role="alert">{error}</p>}
              <button className="btn" disabled={busy}>
                {busy ? 'Sending…' : 'Request visit'}
              </button>
            </form>
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}
