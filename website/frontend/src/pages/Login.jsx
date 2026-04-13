import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: name.trim() })
      });
      
      if (res.ok) {
        login(name.trim());
        navigate('/onboarding');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="glass-panel">
        <h2 className="section-title" style={{ justifyContent: 'center', marginBottom: '2rem' }}>
          {/* Welcome to <span style={{ color: 'var(--accent)' }}></span> */}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Enter your name to start</label>
            <input 
              type="text" 
              className="text-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
              autoFocus
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading || !name.trim()}>
            {loading ? 'Entering...' : 'Get Started'}
          </button>
        </form>
      </div>
    </div>
  );
}
