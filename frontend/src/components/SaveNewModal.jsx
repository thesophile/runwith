import { useState } from 'react';

export default function SaveNewModal({ isOpen, onClose, onSave }) {
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      alert('Please enter a name for the code.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({ name: trimmed, is_public: isPublic });
      setName('');
      setIsPublic(true);
      onClose();
    } catch (err) {
      alert(err.message || 'Failed to create project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box" role="dialog" aria-modal="true" aria-label="New project">
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
          &times;
        </button>
        <h3>New Project</h3>
        <form onSubmit={handleSubmit}>
          <label htmlFor="new-project-name">Project name</label>
          <input
            type="text"
            id="new-project-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="my-awesome-project"
            required
            autoFocus
          />

          <label className="modal-checkbox-label">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Public
          </label>

          <div className="modal-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save'}
            </button>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
