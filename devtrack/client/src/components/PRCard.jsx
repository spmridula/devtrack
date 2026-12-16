import StatusBadge from './StatusBadge.jsx';
import { formatDate } from '../utils.js';

export default function PRCard({ pr, busy, onBookmark, onUnbookmark }) {
  const bookmarked = Boolean(pr.bookmarkId);
  return (
    <article className="card pr-card">
      <div className="pr-main">
        <div className="pr-title-row">
          <StatusBadge status={pr.status} />
          <a className="pr-title" href={pr.githubUrl} target="_blank" rel="noreferrer">{pr.title}</a>
        </div>
        <div className="pr-meta">
          <span>#{pr.prNumber}</span>
          <span>by {pr.author}</span>
          <span>opened {formatDate(pr.createdAt)}</span>
        </div>
      </div>
      <button
        className={bookmarked ? 'btn btn-small' : 'btn btn-small btn-primary'}
        disabled={busy}
        onClick={() => (bookmarked ? onUnbookmark(pr) : onBookmark(pr))}
      >
        {busy ? 'Saving…' : bookmarked ? 'Remove bookmark' : 'Bookmark'}
      </button>
    </article>
  );
}
