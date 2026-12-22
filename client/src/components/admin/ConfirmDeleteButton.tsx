import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

interface ConfirmDeleteButtonProps {
  onConfirm: () => Promise<void> | void;
  ariaLabel?: string;
  label?: string;
}

export const ConfirmDeleteButton: React.FC<ConfirmDeleteButtonProps> = ({
  onConfirm,
  ariaLabel = 'Delete item',
  label,
}) => {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (confirming) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
        <button
          type="button"
          className="btn btn--primary btn--sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
            } finally {
              setBusy(false);
              setConfirming(false);
            }
          }}
        >
          {busy ? '...' : 'Confirm Delete'}
        </button>
        <button
          type="button"
          className="btn btn--outline-dark btn--sm"
          disabled={busy}
          onClick={() => setConfirming(false)}
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      className="btn btn--outline-dark btn--sm"
      aria-label={ariaLabel}
      onClick={() => setConfirming(true)}
    >
      <Trash2 size={14} aria-hidden="true" />
      {label && <span>{label}</span>}
    </button>
  );
};
