import { useEffect, useState, type FormEvent } from 'react';

type AdminRequest = (path: string, init?: RequestInit) => Promise<any>;
type Field = {
  name: string;
  label: string;
  type?: 'textarea' | 'number' | 'checkbox';
  options?: string[];
  required?: boolean;
  min?: number;
  maxLength?: number;
};
type RecordData = {
  _id: string;
  title?: string;
  courseName?: string;
  status?: string;
  category?: string;
  stream?: string;
  degreeType?: string;
  coverImage?: { url?: string };
  duration?: { value?: number; unit?: string };
  [key: string]: unknown;
};

const blogFields: Field[] = [
  { name: 'title', label: 'Title', required: true },
  { name: 'category', label: 'Category', required: true },
  { name: 'authorName', label: 'Author' },
  { name: 'status', label: 'Status', options: ['Draft', 'Published'] },
  { name: 'tags', label: 'Tags (comma-separated)' },
  { name: 'excerpt', label: 'Excerpt', type: 'textarea', maxLength: 300 },
  { name: 'content', label: 'Content (HTML)', type: 'textarea', required: true },
];

const courseFields: Field[] = [
  { name: 'courseName', label: 'Course name', required: true },
  { name: 'standardDescription', label: 'Standard description', type: 'textarea', maxLength: 3000 },
  { name: 'fullForm', label: 'Full form' },
  { name: 'degreeType', label: 'Degree type', options: ['UG', 'PG', 'Diploma', 'Ph.D', 'Certificate'] },
  { name: 'stream', label: 'Stream', required: true },
  { name: 'specialization', label: 'Specialization', required: true },
  { name: 'durationValue', label: 'Duration', type: 'number', required: true, min: 0.5 },
  { name: 'durationUnit', label: 'Duration unit', options: ['Years', 'Months', 'Weeks'] },
  { name: 'semesters', label: 'Semesters', type: 'number', required: true, min: 0 },
  { name: 'intakeSeats', label: 'Intake seats', type: 'number', required: true, min: 1 },
  { name: 'eligibility', label: 'Eligibility', type: 'textarea', required: true },
  { name: 'requiredSubjects', label: 'Required subjects (one per line)', type: 'textarea' },
  { name: 'entranceExamsAccepted', label: 'Accepted entrance exams (one per line)', type: 'textarea' },
  { name: 'internshipIncluded', label: 'Internship included', type: 'checkbox' },
];

const fieldClass = 'w-full rounded border border-night-700 bg-night-900 px-3 py-2 text-cream-100';
const buttonClass = 'rounded border border-night-700 px-3 py-2 text-sm text-cream-100 hover:border-gold-500 disabled:opacity-50';

const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Request failed.';

function initialValue(field: Field, record: Partial<RecordData>) {
  const value = field.name === 'durationValue' ? record.duration?.value
    : field.name === 'durationUnit' ? record.duration?.unit : record[field.name];
  return Array.isArray(value) ? value.join(field.name === 'tags' ? ', ' : '\n')
    : String(value ?? field.options?.[0] ?? '');
}

export function ContentAdminView({ kind, request }: { kind: 'blogs' | 'courses'; request: AdminRequest }) {
  const isBlog = kind === 'blogs';
  const endpoint = isBlog ? '/blogs' : '/college-courses';
  const label = isBlog ? 'Blog' : 'Master course';
  const fields = isBlog ? blogFields : courseFields;
  const [rows, setRows] = useState<RecordData[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Partial<RecordData> | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const path = isBlog ? '/blogs/admin/list' : endpoint;
    const params = new URLSearchParams({ page: String(page), limit: '20', search });
    request(`${path}?${params}`)
      .then(result => {
        if (!active) return;
        const pagination = isBlog ? result.data.pagination : result.pagination;
        const lastPage = Math.max(1, isBlog ? pagination.pages : pagination.totalPages);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setRows(isBlog ? result.data.blogs : result.data);
        setPages(lastPage);
        setTotal(pagination.total);
      })
      .catch(error => {
        if (!active) return;
        setRows([]);
        setError(errorMessage(error));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [endpoint, isBlog, page, refresh, request, search]);

  function find(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPage(1);
    setSearch(String(new FormData(event.currentTarget).get('search') ?? '').trim());
    setRefresh(value => value + 1);
  }

  async function edit(record: RecordData) {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const path = isBlog ? `/blogs/admin/${record._id}` : `${endpoint}/${record._id}`;
      const result = await request(path);
      setEditor(result.data);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    setStatus('');
    try {
      if (isBlog) {
        const content = String(form.get('content') ?? '');
        if (!String(form.get('excerpt') ?? '').trim()) {
          const plain = new DOMParser().parseFromString(content, 'text/html').body.textContent ?? '';
          form.set('excerpt', plain.trim().slice(0, 300) || String(form.get('title')).slice(0, 300));
        }
        const cover = form.get('coverImage');
        if (cover instanceof File && cover.size === 0) form.delete('coverImage');
      }
      const value = (name: string) => String(form.get(name) ?? '').trim();
      const list = (name: string) => value(name).split(/\r?\n/).map(item => item.trim()).filter(Boolean);
      const body = isBlog ? form : JSON.stringify({
        courseName: value('courseName'),
        standardDescription: value('standardDescription'),
        fullForm: value('fullForm'),
        degreeType: value('degreeType'),
        stream: value('stream'),
        specialization: value('specialization'),
        duration: { value: Number(value('durationValue')), unit: value('durationUnit') },
        semesters: Number(value('semesters')),
        intakeSeats: Number(value('intakeSeats')),
        eligibility: value('eligibility'),
        requiredSubjects: list('requiredSubjects'),
        entranceExamsAccepted: list('entranceExamsAccepted'),
        internshipIncluded: form.has('internshipIncluded'),
      });
      await request(editor?._id ? `${endpoint}/${editor._id}` : endpoint, {
        method: editor?._id ? 'PUT' : 'POST', body,
      });
      setEditor(null);
      setStatus(`${label} saved.`);
      setRefresh(value => value + 1);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove(record: RecordData) {
    if (!window.confirm(`Delete “${record.title ?? record.courseName}”?`)) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await request(`${endpoint}/${record._id}`, { method: 'DELETE' });
      setStatus(`${label} deleted.`);
      setRefresh(value => value + 1);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream-100/70">{loading ? 'Loading records…' : `${total} records`}</p>
        {!editor && <button type="button" className={buttonClass} disabled={busy}
          onClick={() => { setError(''); setStatus(''); setEditor({}); }}>Add {label.toLowerCase()}</button>}
      </div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {status && <p role="status" className="text-sm text-green-300">{status}</p>}
      {editor ? (
        <form onSubmit={save} className="space-y-4 rounded border border-night-700 bg-night-800 p-5">
          <h2 className="text-lg text-cream-100">{editor._id ? 'Edit' : 'Add'} {label.toLowerCase()}</h2>
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            {fields.map(field => (
              <label key={field.name} className={`space-y-1 text-sm text-cream-100/80 ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
                <span className="block">{field.label}</span>
                {field.options ? (
                  <select name={field.name} className={fieldClass} defaultValue={initialValue(field, editor)}>
                    {field.options.map(option => <option key={option}>{option}</option>)}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea name={field.name} className={fieldClass} defaultValue={initialValue(field, editor)}
                    required={field.required} maxLength={field.maxLength} rows={field.name === 'content' ? 12 : 3} />
                ) : field.type === 'checkbox' ? (
                  <input name={field.name} type="checkbox" defaultChecked={editor[field.name] === true} />
                ) : (
                  <input name={field.name} className={fieldClass} type={field.type ?? 'text'}
                    defaultValue={initialValue(field, editor)} required={field.required}
                    min={field.min} step={field.name === 'durationValue' ? 'any' : undefined} />
                )}
              </label>
            ))}
            {isBlog && (
              <label className="space-y-1 text-sm text-cream-100/80 sm:col-span-2">
                <span className="block">{editor.coverImage?.url ? 'Replace cover image' : 'Cover image'}</span>
                {editor.coverImage?.url && <img src={editor.coverImage.url} alt="Current cover" className="max-h-32 rounded" />}
                <input name="coverImage" type="file" accept="image/*" className={fieldClass} />
              </label>
            )}
          </fieldset>
          <div className="flex gap-2">
            <button className={buttonClass} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" className={buttonClass} disabled={busy}
              onClick={() => { setError(''); setEditor(null); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <form onSubmit={find} className="flex items-end gap-2">
            <label className="block max-w-md flex-1 text-sm text-cream-100/80">
              Search {isBlog ? 'blogs' : 'master courses'}
              <input name="search" type="search" className={fieldClass} defaultValue={search} />
            </label>
            <button className={buttonClass} disabled={busy}>Search</button>
          </form>
          <ul className="divide-y divide-night-700 rounded border border-night-700">
            {rows.map(record => (
              <li key={record._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium text-cream-100">{record.title ?? record.courseName}</p>
                  <p className="text-sm text-cream-100/60">
                    {(isBlog ? [record.category, record.status] : [record.degreeType, record.stream, record.specialization]).filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" className={buttonClass} disabled={busy || loading} onClick={() => void edit(record)}>Edit</button>
                  <button type="button" className={buttonClass} disabled={busy || loading} onClick={() => void remove(record)}>Delete</button>
                </div>
              </li>
            ))}
            {!loading && !error && rows.length === 0 && <li className="p-4 text-cream-100/70">No records found.</li>}
          </ul>
          {pages > 1 && (
            <div className="flex items-center gap-3 text-sm text-cream-100/70">
              <button type="button" className={buttonClass} disabled={busy || loading || page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button type="button" className={buttonClass} disabled={busy || loading || page >= pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
