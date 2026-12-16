import { Link } from 'react-router-dom';

export default function RepoCard({ repo, onRemove }) {
  return (
    <article className="card repo-card">
      <div className="repo-head">
        <h3 className="repo-title">
          <span className="muted">{repo.owner}/</span>{repo.name}
        </h3>
        {repo.language && <span className="chip">{repo.language}</span>}
      </div>
      <p className="repo-desc">{repo.description || 'No description provided.'}</p>
      <div className="repo-actions">
        <Link className="btn btn-primary btn-small" to={`/repositories/${repo._id}/pulls`}>View pull requests</Link>
        <a className="btn btn-small" href={repo.githubUrl} target="_blank" rel="noreferrer">Open on GitHub</a>
        <button className="btn btn-small btn-ghost btn-danger-text" onClick={() => onRemove(repo)}>Remove</button>
      </div>
    </article>
  );
}
