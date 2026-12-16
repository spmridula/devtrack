import { useState } from 'react';
import ErrorMessage from './ErrorMessage.jsx';

// onAdd(input) must return a promise; if it rejects, the message is shown here.
export default function AddRepoForm({ onAdd }) {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim()) {
      setError('Enter a repository like facebook/react or paste a GitHub URL.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onAdd(input.trim());
      setInput('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card add-form" onSubmit={handleSubmit}>
      <label htmlFor="repo-input" className="label">Add a public GitHub repository</label>
      <div className="add-row">
        <input
          id="repo-input"
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="owner/name or https://github.com/owner/name"
          disabled={submitting}
        />
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add repository'}
        </button>
      </div>
      <ErrorMessage message={error} onDismiss={() => setError('')} />
    </form>
  );
}
