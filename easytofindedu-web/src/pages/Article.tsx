import { useParams, Link } from 'react-router-dom';
import { get } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { ErrorNote, Spinner } from '../components/primitives';
export default function Article() {
  const { slug } = useParams();
  const { data, loading, error, retry } = useAsync(
    (s) => get<{ title: string; content: string }>('/blogs/' + encodeURIComponent(slug!), s),
    [slug],
  );
  return (
    <article className="wrap block-pad">
      <div className="panel">
        <Link to="/journal">← Student guides</Link>
        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorNote message={error} retry={retry} />
        ) : (
          <>
            <h1>{data?.title}</h1>
            <p className="whitespace-pre-line">
              {new DOMParser().parseFromString(data?.content ?? '', 'text/html').body.textContent}
            </p>
          </>
        )}
      </div>
    </article>
  );
}
