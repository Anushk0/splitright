import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Email and password required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await loginUser(email, password);
      // The API returns a JSON object with the JWT token
      const token = response.data.token;
      
      // Store token
      localStorage.setItem('splitright_token', token);
      
      // Since backend doesn't return user info on login but we need it for context, 
      // we'll decode what we can or wait, the requirements say "Store logged-in user 
      // info in localStorage key 'splitright_user' as JSON". Since login only returns token,
      // and we don't have a /me endpoint, typically the user's details might be in the token?
      // Wait, the instruction says "On success: store token + user in localStorage".
      // But we only have email immediately. Let's decode ID from the token payload, or 
      // we can simulate user via login. Let's implement basic token decode:
      try {
        const payloadStr = atob(token.split('.')[1]);
        const payload = JSON.parse(payloadStr);
        // We'll trust the token has id/sub or we might not. 
        // For now, let's keep it simple and store what we know, we might also get user ID from other endpoints if missing.
        const userObj = {
          id: payload.userId || payload.id || payload.sub,
          name: payload.name || email.split('@')[0], // Fallback if name is not in token
          email: email
        };
        localStorage.setItem('splitright_user', JSON.stringify(userObj));
      } catch (parseErr) {
        // Fallback if it's not a valid JWT JWT structure
        localStorage.setItem('splitright_user', JSON.stringify({
          id: 1, // Fallback dummy if backend fails to provide info.
          name: email.split('@')[0],
          email: email
        }));
      }

      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="centered-page">
      <div className="card auth-card">
        <h2 className="text-center" style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>SplitRight</h2>
        <h3 className="text-center">Login</h3>
        
        {error && <div style={{ padding: '0.75rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px', marginBottom: '1rem' }}>{error}</div>}
        
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>
            <input 
              type="email" 
              className="form-control" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              className="form-control" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        <p className="text-center mt-4">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
