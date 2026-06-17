import React from 'react';

const ErrorToast = ({ message, onClose }) => {
  return (
    <div style={{
      position: 'fixed',
      top: '20px',
      right: '20px',
      backgroundColor: 'rgba(231, 76, 60, 0.9)',
      color: 'white',
      padding: '16px 24px',
      borderRadius: 'var(--r)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      zIndex: 2000,
      animation: 'slideIn 0.3s ease-out'
    }}>
      <div style={{ fontSize: '1.2rem' }}>⚠️</div>
      <div>
        <p style={{ margin: 0, fontSize: '0.9rem' }}>{message}</p>
      </div>
      <button
        onClick={onClose}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'white',
          fontSize: '1rem',
          cursor: 'pointer',
          padding: 0,
          lineHeight: 1
        }}
      >
        ×
      </button>
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default ErrorToast;