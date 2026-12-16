import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import { api } from '../services/api.js';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDate } from '../utils.js';

export default function Dashboard() {
  const stats = useFetch(() => api.getStats(), []);
  const recent = useFetch(() => api.getBookmarks(), []);

  if (stats.loading && !stats.data) return <Loader label="Loading dashboard…" />;
  if (stats.error) return <ErrorMessage message={stats.error} onRetry={stats.reload} />;

  const { repositories, bookmarks, status } = stats.data;

  return (
    <>
      <h1 className="page-title">Dashboard</h1>

      <section className="grid stats-grid" aria-label="Overview">
        <StatCard label="Tracked repositories" value={repositories} />
        <StatCard label="Bookmarked pull requests" value={bookmarks} />
      </section>

      <h2 className="section-title">Bookmarked PRs by status</h2>
      <section className="grid stats-grid three" aria-label="Pull request status">
        <StatCard label="Open" value={status.open} tone="open" />
        <StatCard label="Merged" value={status.merged} tone="merged" />
        <StatCard label="Closed" value={status.closed} tone="closed" />
      </section>

      <h2 className="section-title">Recent bookmarks</h2>
      {recent.loading && !recent.data && <Loader />}
      {recent.error && <ErrorMessage message={recent.error} onRetry={recent.reload} />}
      {recent.data && recent.data.length === 0 && (
        <EmptyState
          title={repositories === 0 ? 'Start by adding a repository' : 'No bookmarks yet'}
          message={repositories === 0 ? 'Save a public GitHub repository, then bookmark the pull requests you want to follow.' : 'Open a repository and bookmark a pull request to see it here.'}
          action={<Link className="btn btn-primary" to="/repositories">{repositories === 0 ? 'Add a repository' : 'Go to repositories'}</Link>}
        />
      )}
      {recent.data && recent.data.length > 0 && (
        <ul className="list card">
          {recent.data.slice(0, 5).map((b) => (
            <li key={b._id} className="list-item">
              <StatusBadge status={b.status} />
              <a href={b.githubUrl} target="_blank" rel="noreferrer" className="pr-title">{b.title}</a>
              <span className="muted small">
                {b.repository ? `${b.repository.owner}/${b.repository.name}` : 'unknown repo'} #{b.prNumber} · saved {formatDate(b.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
