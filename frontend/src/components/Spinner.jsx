import React from 'react';

const Spinner = ({ size = '3rem', color = 'var(--cobalt)' }) => {
  return (
    <div style={{
      width: size,
      height: size,
      border: `3px solid rgba(26, 107, 255, 0.1)`,
      borderTopColor: color,
      borderRadius: '50%',
      animation: 'spin 1s linear infinite',
      display: 'inline-block'
    }}>
    <style>{`
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    `}</style>
    </div>
  );
};

export default Spinner;