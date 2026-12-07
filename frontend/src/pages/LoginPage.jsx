import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      navigate(loggedInUser?.role === 'ROLE_ADMIN' ? '/admin' : '/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickSignIn = async (sampleEmail, samplePassword) => {
    setEmail(sampleEmail);
    setPassword(samplePassword);
    setError('');
    setLoading(true);
    try {
      const loggedInUser = await login(sampleEmail, samplePassword);
      navigate(loggedInUser?.role === 'ROLE_ADMIN' ? '/admin' : '/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-5">
          <div className="card border rounded-4">
            <div className="card-body p-4 p-md-5">
              <h3 className="fw-semibold mb-1">Sign in</h3>
              <p className="text-muted small mb-4">Access your bag, orders, and account.</p>

              {error && <div className="alert alert-danger small">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label small text-muted">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label small text-muted">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>
                <button className="btn btn-dark rounded-pill w-100 py-2" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign in'}
                </button>
              </form>

              <div className="mt-4 pt-3 border-top small text-muted">
                <div className="mb-2">Quick sign-in:</div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm rounded-pill"
                    disabled={loading}
                    onClick={() => quickSignIn('john@shopsphere.com', 'password123')}
                  >
                    Customer
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm rounded-pill"
                    disabled={loading}
                    onClick={() => quickSignIn('admin@shopsphere.com', 'admin123')}
                  >
                    Store Admin
                  </button>
                </div>
              </div>

              <div className="text-center mt-4 small text-muted">
                Don&apos;t have an account? <Link to="/register" className="text-dark fw-medium">Sign up</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
