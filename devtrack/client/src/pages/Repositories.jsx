import { useState } from 'react';
import useFetch from '../hooks/useFetch.js';
import useDebounce from '../hooks/useDebounce.js';
import { api } from '../services/api.js';
import AddRepoForm from '../components/AddRepoForm.jsx';
import RepoCard from '../components/RepoCard.jsx';
import SearchInput from '../components/SearchInput.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Repositories() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { data: repos, loading, error, reload } = useFetch(() => api.getRepositories(debouncedSearch), [debouncedSearch]);

  const [toRemove, setToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [actionError, setActionError] = useState('');

  async function handleAdd(input) {
    await api.addRepository(input); // errors are shown by AddRepoForm
    reload();
  }

  async function confirmRemove() {
    setRemoving(true);
    try {
      await api.deleteRepository(toRemove._id);
      reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setRemoving(false);
      setToRemove(null);
    }
  }

  return (
    <>
      <h1 className="page-title">My Repositories</h1>
      <AddRepoForm onAdd={handleAdd} />

      <div className="toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search saved repositories" />
      </div>

      <ErrorMessage message={actionError} onDismiss={() => setActionError('')} />
      {loading && !repos && <Loader label="Loading repositories…" />}
      {error && <ErrorMessage message={error} onRetry={reload} />}

      {repos && repos.length === 0 && (
        debouncedSearch ? (
          <EmptyState title="No matches" message={`No saved repository matches "${debouncedSearch}".`} />
        ) : (
          <EmptyState title="No repositories yet" message="Add a public repository above to start tracking its pull requests." />
        )
      )}

      {repos && repos.length > 0 && (
        <section className="grid repo-grid">
          {repos.map((repo) => <RepoCard key={repo._id} repo={repo} onRemove={setToRemove} />)}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(toRemove)}
        title="Remove this repository?"
        message={toRemove ? `${toRemove.owner}/${toRemove.name} and all of its bookmarked pull requests will be removed from DevTrack. Nothing changes on GitHub.` : ''}
        busy={removing}
        onConfirm={confirmRemove}
        onCancel={() => setToRemove(null)}
      />
    </>
  );
}
