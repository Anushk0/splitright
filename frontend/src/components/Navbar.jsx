import React from 'react';
import { useNavigate } from 'react-router-dom';

const Navbar = ({ showBack = false, title = '' }) => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('splitright_user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('splitright_token');
    localStorage.removeItem('splitright_user');
    window.location.href = '/login';
  };

  return (
    <nav className="navbar">
      <div className="flex items-center gap-3">
        {showBack && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(-1)}
            style={{ padding: '0.35rem 0.75rem' }}
          >
            ← Back
          </button>
        )}
        <span className="navbar-brand">⚡ SplitRight</span>
        {title && <span className="text-muted text-sm">/ {title}</span>}
      </div>
      <div className="navbar-right">
        <span className="nav-user">👤 {user.name || user.email || 'User'}</span>
        <button className="btn-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

export default Navbar;
