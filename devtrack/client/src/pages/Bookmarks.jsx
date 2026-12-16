import { useState } from 'react';
import useFetch from '../hooks/useFetch.js';
import useDebounce from '../hooks/useDebounce.js';
import { api } from '../services/api.js';
import FilterTabs from '../components/FilterTabs.jsx';
import SearchInput from '../components/SearchInput.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import NoteEditor from '../components/NoteEditor.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDate } from '../utils.js';

const GROUPS = [
  { value: 'open', label: 'Open' },
  { value: 'merged', label: 'Merged' },
  { value: 'closed', label: 'Closed' },
];

export default function Bookmarks() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const debouncedSearch = useDebounce(search, 300);
  // The server filters by search; status tabs filter locally so the counts stay accurate.
  const { data, loading, error, reload } = useFetch(() => api.getBookmarks({ search: debouncedSearch }), [debouncedSearch]);

  const [toRemove, setToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [actionError, setActionError] = useState('');

  async function saveNote(bookmark, text) {
    await api.updateNote(bookmark._id, text); // NoteEditor shows any error
    reload();
  }

  async function confirmRemove() {
    setRemoving(true);
    try {
      await api.deleteBookmark(toRemove._id);
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setRemoving(false);
      setToRemove(null);
    }
  }

  const all = data || [];
  const counts = { all: all.length, open: 0, merged: 0, closed: 0 };
  all.forEach((b) => { counts[b.status] += 1; });
  const tabs = [{ value: 'all', label: 'All', count: counts.all }, ...GROUPS.map((g) => ({ ...g, count: counts[g.value] }))];
  const visibleGroups = GROUPS.filter((g) => status === 'all' || status === g.value);

  return (
    <>
      <h1 className="page-title">Bookmarks</h1>

      <div className="toolbar">
        <FilterTabs tabs={tabs} value={status} onChange={setStatus} />
        <SearchInput value={search} onChange={setSearch} placeholder="Search title, author or note" />
      </div>

      <ErrorMessage message={actionError} onDismiss={() => setActionError('')} />
      {loading && !data && <Loader label="Loading bookmarks…" />}
      {error && <ErrorMessage message={error} onRetry={reload} />}

      {data && all.length === 0 && (
        debouncedSearch ? (
          <EmptyState title="No matches" message={`No bookmark matches "${debouncedSearch}".`} />
        ) : (
          <EmptyState title="No bookmarks yet" message="Open a repository, then bookmark the pull requests you want to keep an eye on." />
        )
      )}

      {data && all.length > 0 && counts[status] === 0 && status !== 'all' && (
        <EmptyState title={`No ${status} bookmarks`} message="Pick another status to see your other bookmarks." />
      )}

      {visibleGroups.map((group) => {
        const items = all.filter((b) => b.status === group.value);
        if (items.length === 0) return null;
        return (
          <section key={group.value} className="group">
            <h2 className="section-title">{group.label} <span className="muted">({items.length})</span></h2>
            <div className="stack">
              {items.map((b) => (
                <article key={b._id} className="card bookmark-card">
                  <div className="bookmark-head">
                    <div>
                      <div className="pr-title-row">
                        <StatusBadge status={b.status} />
                        <a className="pr-title" href={b.githubUrl} target="_blank" rel="noreferrer">{b.title}</a>
                      </div>
                      <div className="pr-meta">
                        <span>{b.repository ? `${b.repository.owner}/${b.repository.name}` : 'unknown repo'}</span>
                        <span>#{b.prNumber}</span>
                        <span>by {b.author}</span>
                        <span>saved {formatDate(b.createdAt)}</span>
                      </div>
                    </div>
                    <button className="btn btn-small btn-ghost btn-danger-text" onClick={() => setToRemove(b)}>Remove</button>
                  </div>
                  <NoteEditor note={b.personalNote} onSave={(text) => saveNote(b, text)} />
                </article>
              ))}
            </div>
          </section>
        );
      })}

      <ConfirmDialog
        open={Boolean(toRemove)}
        title="Remove this bookmark?"
        message={toRemove ? `"${toRemove.title}" and its note will be removed from DevTrack.` : ''}
        busy={removing}
        onConfirm={confirmRemove}
        onCancel={() => setToRemove(null)}
      />
    </>
  );
}
