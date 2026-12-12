import React from 'react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center py-5"
      role="status"
      aria-live="polite"
    >
      <div
        className="spinner-border"
        style={{ color: 'var(--gold)', width: '2.6rem', height: '2.6rem' }}
      />
      <p className="text-secondary mt-3 mb-0">{label}</p>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card-surface p-2 h-100">
      <div className="skeleton" style={{ height: 300, width: '100%' }} />
      <div className="skeleton mt-3" style={{ height: 16, width: '80%' }} />
      <div className="skeleton mt-2" style={{ height: 14, width: '50%' }} />
      <div className="skeleton mt-2" style={{ height: 20, width: '40%' }} />
    </div>
  );
}

export function EmptyState({
  icon = 'bi-inbox',
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction,
}) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`}></i>
      <h5 className="mb-2">{title}</h5>
      {message && <p className="mb-3">{message}</p>}
      {actionLabel && (
        <button className="btn btn-boutique-primary" onClick={onAction}>
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong. Please try again.' }) {
  return (
    <div className="empty-state">
      <i className="bi bi-exclamation-triangle" style={{ color: '#e0754c' }}></i>
      <p className="mb-0">{message}</p>
    </div>
  );
}

export function ConfirmDialog({
  show,
  title = 'Are you sure?',
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
  danger = false,
}) {
  if (!show) return null;
  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div
          className="modal-content"
          style={{
            background: 'var(--card-bg)',
            color: 'var(--text-primary)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <div className="modal-header border-0">
            <h5 className="modal-title">{title}</h5>
            <button
              type="button"
              className="btn-close"
              onClick={onCancel}
              aria-label="Close"
            ></button>
          </div>
          <div className="modal-body">
            <p className="text-secondary mb-0">{message}</p>
          </div>
          <div className="modal-footer border-0">
            <button className="btn btn-light" onClick={onCancel}>
              Cancel
            </button>
            <button
              className={`btn ${danger ? 'btn-danger' : 'btn-boutique-primary'}`}
              onClick={onConfirm}
            >
              <span>{confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
