import { useRef, useState } from 'react';
import { PhoneCall, X, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { serviceBase } from '../lib/endpoint';

export function StudentEnquiry() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { user } = useAuth();
  const [category, setCategory] = useState('Institute'),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [error, setError] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const values = Object.fromEntries(new FormData(form));
      if (
        !String(values.fullName).trim() ||
        !/^\d{7,15}$/.test(String(values.contactNumber).replace(/\D/g, ''))
      )
        throw Error('Enter your name and a valid contact number.');
      const res = await fetch(serviceBase + '/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
        signal: AbortSignal.timeout(18000),
      });
      if (!res.ok || !(await res.json()).success)
        throw Error('Your request could not be confirmed. Please try again.');
      setSent(true);
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="callback"
        onClick={() => {
          setSent(false);
          setError('');
          dialog.current?.showModal();
        }}
      >
        <PhoneCall size={16} />
        Request a callback
        <ArrowUpRight size={15} />
      </button>
      <dialog
        className="contact-sheet"
        aria-label="Request a callback"
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <button
          aria-label="Close callback form"
          className="sheet-close"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
        {sent ? (
          <div role="status">
            <CheckCircle2 />
            <h2>Request received</h2>
            <p>Your details are in the admin inbox. The team can now follow up by phone.</p>
            <button className="btn" onClick={() => dialog.current?.close()}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h2>Request a callback</h2>
            <p>Tell the EasyToFindEdu team what you’re looking for.</p>
            <label>
              Your name
              <input required autoComplete="name" name="fullName" maxLength={100} defaultValue={user?.name} />
            </label>
            <label>
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                required
                name="contactNumber"
                maxLength={20}
                pattern="[+0-9 ()\-]{7,20}"
                defaultValue={user?.phone}
              />
            </label>
            <label>
              Looking for
              <select name="lookingFor" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option>Institute</option>
                <option>Hostel</option>
                <option>College</option>
              </select>
            </label>
            <label>
              Preferred city or area
              <input name="area" maxLength={100} />
            </label>
            <label>
              {category === 'Hostel'
                ? 'Room preference'
                : category === 'College'
                  ? 'Stream or degree'
                  : 'Course or exam'}
              <input
                key={category}
                name={category === 'Hostel' ? 'bedType' : category === 'College' ? 'stream' : 'courseType'}
                maxLength={150}
              />
            </label>
            <small>
              Submitting shares these details with the admin team so they can call you about your enquiry.
            </small>
            {error && <p role="alert">{error}</p>}
            <button className="btn" disabled={busy}>
              {busy ? 'Sending…' : 'Send request'}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
