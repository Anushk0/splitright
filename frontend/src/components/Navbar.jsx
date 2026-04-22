import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useWebSocket } from '../hooks/useWebSocket';

const Navbar = ({ showBack = false, title = '' }) => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('splitright_user') || '{}');
  
  // Real-time connectivity status
  const { isConnected, activeUsers } = useWebSocket();

  const handleLogout = () => {
    localStorage.removeItem('splitright_token');
    localStorage.removeItem('splitright_user');
    window.location.href = '/login';
  };

  return (
    <nav className="navbar">
      <div className="flex items-center gap-4">
        {showBack && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(-1)}
          >
            ← Back
          </button>
        )}
        <span className="navbar-brand">⚡ SplitRight</span>
        
        {/* Live User Count Indicator */}
        <div className="live-status">
          <div className={`pulse-dot ${isConnected ? 'online' : ''}`}></div>
          <span>{isConnected ? `${activeUsers} online` : 'Connecting...'}</span>
        </div>

        {title && <span className="nav-user" style={{ fontWeight: 500 }}>/ {title}</span>}
      </div>
      <div className="navbar-right">
        <span className="nav-user">👤 {user.name || user.email || 'User'}</span>
        <button className="btn-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

export default Navbar;
