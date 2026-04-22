import React from 'react';

const LoadingSkeleton = ({ count = 3 }) => {
  return (
    <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {[...Array(count)].map((_, i) => (
        <div key={i} className="card" style={{ boxShadow: 'none', border: '1px solid var(--border)' }}>
          <div className="skeleton-bar" style={{ width: '40%', height: '20px', marginBottom: '16px' }}></div>
          <div className="skeleton-bar" style={{ width: '80%' }}></div>
          <div className="skeleton-bar" style={{ width: '60%' }}></div>
        </div>
      ))}
    </div>
  );
};

export default LoadingSkeleton;
