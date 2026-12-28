import { useState } from 'react';

export default function ShareModal({
  isOpen,
  onClose,
  shareUrl,
  isPublic,
  onTogglePublic,
}) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1000);
    } catch {
      alert('Failed to copy share link.');
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box" role="dialog" aria-modal="true" aria-label="Share project">
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
          &times;
        </button>
        <h3>Share Project</h3>

        <div className="share-toggle-row">
          <span>Public</span>
          <label className="share-switch">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => onTogglePublic(e.target.checked)}
            />
            <span className="share-slider" />
          </label>
        </div>

        {isPublic ? (
          <div>
            <label htmlFor="share-url-input">Share Link</label>
            <div className="share-url-row">
              <input id="share-url-input" type="text" value={shareUrl} readOnly />
              <button
                type="button"
                className="copy-btn"
                title="Copy"
                onClick={handleCopy}
              >
                {copied ? '✓' : '📋'}
              </button>
            </div>
          </div>
        ) : (
          <div className="private-message">
            Enable Public to create a shareable link.
          </div>
        )}
      </div>
    </div>
  );
}
