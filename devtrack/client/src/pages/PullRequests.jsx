import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { api } from '../services/api.js';
import PRCard from '../components/PRCard.jsx';
import FilterTabs from '../components/FilterTabs.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'merged', label: 'Merged' },
  { value: 'closed', label: 'Closed' },
];

export default function PullRequests() {
  const { id } = useParams();
  const [state, setState] = useState('all');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => api.getPullRequests(id, { state, page }), [id, state, page]);

  const [busyPr, setBusyPr] = useState(null);
  const [actionError, setActionError] = useState('');

  function changeFilter(value) {
    setState(value);
    setPage(1);
  }

  async function bookmark(pr) {
    setBusyPr(pr.prNumber);
    setActionError('');
    try {
      await api.createBookmark({
        repositoryId: id,
        prNumber: pr.prNumber,
        title: pr.title,
        author: pr.author,
        status: pr.status,
        githubUrl: pr.githubUrl,
      });
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyPr(null);
    }
  }

  async function unbookmark(pr) {
    setBusyPr(pr.prNumber);
    setActionError('');
    try {
      await api.deleteBookmark(pr.bookmarkId);
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyPr(null);
    }
  }

  const repo = data && data.repository;

  return (
    <>
      <p className="breadcrumb"><Link to="/repositories">← My Repositories</Link></p>
      <h1 className="page-title">
        {repo ? <><span className="muted">{repo.owner}/</span>{repo.name}</> : 'Pull requests'}
      </h1>

      <div className="toolbar">
        <FilterTabs tabs={TABS} value={state} onChange={changeFilter} />
      </div>

      <ErrorMessage message={actionError} onDismiss={() => setActionError('')} />
      {loading && !data && <Loader label="Fetching pull requests from GitHub…" />}
      {error && <ErrorMessage message={error} onRetry={reload} />}

      {data && data.pulls.length === 0 && (
        <EmptyState
          title={page === 1 && !data.hasNextPage ? 'No pull requests found' : 'Nothing to show on this page'}
          message={
            data.hasNextPage
              ? 'Merged and Closed are filtered after GitHub returns each page, so this page can be empty. Try the next page.'
              : 'There are no pull requests for this filter.'
          }
        />
      )}

      {data && data.pulls.length > 0 && (
        <section className="stack">
          {data.pulls.map((pr) => (
            <PRCard key={pr.prNumber} pr={pr} busy={busyPr === pr.prNumber} onBookmark={bookmark} onUnbookmark={unbookmark} />
          ))}
        </section>
      )}

      {data && (page > 1 || data.hasNextPage) && (
        <div className="pager">
          <button className="btn" disabled={page === 1 || loading} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span className="muted">Page {page}</span>
          <button className="btn" disabled={!data.hasNextPage || loading} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </>
  );
}
