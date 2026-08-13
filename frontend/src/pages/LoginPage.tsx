import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../api/AuthContext';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative"
      style={{ background: 'url(/BG.jpg) center/cover no-repeat fixed', backgroundColor: 'var(--sidebar-bg)' }}>
      <div className="w-full max-w-md p-8 z-10" style={{ background: 'var(--bg-card)', borderRadius: 10, border: '1px solid var(--border-color)', boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
        <div className="flex flex-col items-center mb-6">
          <img src="/logo.png" alt="Logo" className="mb-3" style={{ width: 64, height: 64, borderRadius: 8 }} />
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>RSUD Dr. Murjani</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>DIGI-CARE</p>
        </div>
        {error && (
          <div className="p-3 rounded-md mb-4 text-sm" style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}>{error}</div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Username</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-md text-sm"
              style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }} required />
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-2.5 rounded-md font-medium text-sm"
            style={{ background: 'var(--brand)', color: '#fff', opacity: loading ? 0.6 : 1 }}>
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}