import { useState } from 'react';
import ConfirmDialog from './ConfirmDialog.jsx';
import ErrorMessage from './ErrorMessage.jsx';

const MAX = 1000;

// Shows a note and lets the user add, edit or delete it. onSave(text) returns a promise.
export default function NoteEditor({ note, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  async function save(text) {
    setSaving(true);
    setError('');
    try {
      await onSave(text);
      setEditing(false);
      setConfirming(false);
    } catch (err) {
      setError(err.message);
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="note-editor">
        <textarea
          className="input"
          rows={3}
          maxLength={MAX}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Why does this PR matter?"
          aria-label="Personal note"
        />
        <div className="note-footer">
          <span className="muted small">{draft.length}/{MAX}</span>
          <span className="note-buttons">
            <button className="btn btn-small" onClick={() => { setEditing(false); setDraft(note); setError(''); }} disabled={saving}>Cancel</button>
            <button className="btn btn-small btn-primary" onClick={() => save(draft)} disabled={saving}>{saving ? 'Saving…' : 'Save note'}</button>
          </span>
        </div>
        <ErrorMessage message={error} />
      </div>
    );
  }

  return (
    <div className="note-view">
      {note ? <p className="note-text">{note}</p> : <p className="muted small">No note yet.</p>}
      <div className="note-buttons">
        <button className="btn btn-small" onClick={() => { setDraft(note); setEditing(true); }}>{note ? 'Edit note' : 'Add note'}</button>
        {note && <button className="btn btn-small btn-ghost btn-danger-text" onClick={() => setConfirming(true)}>Delete note</button>}
      </div>
      <ErrorMessage message={error} />
      <ConfirmDialog
        open={confirming}
        title="Delete this note?"
        message="The note will be removed. The bookmark itself stays."
        confirmLabel="Delete note"
        busy={saving}
        onConfirm={() => save('')}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
