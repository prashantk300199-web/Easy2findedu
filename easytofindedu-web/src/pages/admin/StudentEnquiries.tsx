import { useEffect, useState } from 'react';
import { RefreshCw, Mail, Phone, ChevronLeft, ChevronRight } from 'lucide-react';

const sources = [
  ['Institute fees', '/inquiries?source=institute-fees', 'inquiries'],
  ['Callbacks', '/inquiries?source=general', 'inquiries'],
  ['Visits', '/schedule-visit/admin/all?', 'scheduleVisits'],
  ['Hostel contacts', '/admin/hostels/inquiries/all?', 'inquiries'],
  ['Batch enquiries', '/enquiries/admin?', 'data'],
] as const;
type Person = { name?: string; email?: string; phone?: string };
type Row = Person & {
  _id: string;
  fullName?: string;
  contactNumber?: string;
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  studentSnapshot?: Person;
  student?: Person;
  propertyName?: string;
  propertyType?: string;
  lookingFor?: string;
  instituteName?: string;
  institute?: { name?: string };
  course?: { name?: string };
  batch?: { batchName?: string };
  hostel?: { name?: string };
  courseType?: string;
  area?: string;
  bedType?: string;
  budget?: string;
  stream?: string;
  message?: string;
  preferredDate?: string;
  preferredTime?: string;
  status: string;
  createdAt: string;
};
type Request = (
  path: string,
  init?: RequestInit,
) => Promise<{
  data: Record<string, unknown> & {
    pagination?: { pages?: number; total_pages?: number; totalPages?: number };
    totalPages?: number;
  };
}>;
export default function StudentEnquiries({ request }: { request: Request }) {
  const [tab, setTab] = useState(0),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1);
  const [rows, setRows] = useState<Row[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [version, refresh] = useState(0),
    [saving, setSaving] = useState('');
  const [title, path, field] = sources[tab];
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setRows([]);
    request(path + (path.endsWith('?') ? '' : '&') + 'limit=15&page=' + page, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(data?.[field])) throw Error('Unexpected response. Please refresh.');
        setRows(data[field] as Row[]);
        setPages(
          data.pagination?.totalPages ??
            data.pagination?.total_pages ??
            data.pagination?.pages ??
            data.totalPages ??
            1,
        );
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [request, path, field, page, version]);
  async function change(row: Row, status: string) {
    setSaving(row._id);
    setError('');
    try {
      const endpoint = tab === 2 ? '/schedule-visit/admin/' + row._id + '/status' : '/inquiries/' + row._id;
      await request(endpoint, { method: 'PATCH', body: JSON.stringify({ status }) });
      setRows((prev) => prev.map((r) => (r._id === row._id ? { ...r, status } : r)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Update failed.');
    } finally {
      setSaving('');
    }
  }
  return (
    <section className="lead-inbox">
      <div className="lead-title">
        <h2>Student enquiries</h2>
        <button onClick={() => refresh((n) => n + 1)} aria-label="Refresh enquiries">
          <RefreshCw size={18} />
        </button>
      </div>
      <nav aria-label="Enquiry type">
        {sources.map(([label], i) => (
          <button
            key={label}
            disabled={!!saving}
            aria-pressed={i === tab}
            onClick={() => {
              setTab(i);
              setPage(1);
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Loading requests…</p>
      ) : !rows.length && !error ? (
        <p>No requests in {title.toLowerCase()} yet.</p>
      ) : (
        rows.map((r) => {
          const person = r.studentSnapshot ?? r.student;
          const phone = r.contactNumber || r.studentPhone || r.phone || person?.phone,
            email = r.email || r.studentEmail || person?.email;
          return (
            <article key={r._id}>
              <div>
                <strong>{r.fullName || r.studentName || r.name || person?.name}</strong>
                {phone && (
                  <a href={'tel:' + phone}>
                    <Phone size={14} />
                    {phone}
                  </a>
                )}
                {email && (
                  <a href={'mailto:' + email}>
                    <Mail size={14} />
                    {email}
                  </a>
                )}
              </div>
              <div>
                <strong>
                  {r.instituteName || r.propertyName || r.hostel?.name || r.institute?.name || r.lookingFor}
                </strong>
                <p>
                  {[
                    r.propertyType,
                    r.course?.name,
                    r.batch?.batchName,
                    r.courseType,
                    r.bedType,
                    r.stream,
                    r.area,
                    r.budget,
                    r.preferredDate && new Date(r.preferredDate).toLocaleDateString('en-IN'),
                    r.preferredTime,
                    r.message,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <small>Received {new Date(r.createdAt).toLocaleString('en-IN')}</small>
              </div>
              {tab < 3 ? (
                <select
                  aria-label="Request status"
                  value={r.status}
                  disabled={!!saving}
                  onChange={(e) => change(r, e.target.value)}
                >
                  {(tab === 2
                    ? ['pending', 'confirmed', 'completed', 'cancelled']
                    : ['pending', 'contacted', 'closed']
                  ).map((s) => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              ) : (
                <span>{r.status}</span>
              )}
            </article>
          );
        })
      )}
      {pages > 1 && (
        <footer>
          <button aria-label="Previous requests" disabled={page === 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft />
          </button>
          Page {page} of {pages}
          <button aria-label="Next requests" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            <ChevronRight />
          </button>
        </footer>
      )}
    </section>
  );
}
