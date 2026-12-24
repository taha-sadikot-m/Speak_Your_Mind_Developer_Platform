import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { authApi, errorText } from '../services/api';
import { saveSession } from '../services/auth';
import { Icon, Note, Spinner, useTitle } from '../components/ui';

const Login: React.FC = () => {
  useTitle('Sign in');
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login(email.trim(), password);
      saveSession(res.data);
      const next = sessionStorage.getItem('dev_return_to');
      sessionStorage.removeItem('dev_return_to');
      navigate(next?.startsWith('/') && !next.startsWith('/login') ? next : '/dashboard', { replace: true });
    } catch (err) {
      const refused = axios.isAxiosError(err) && err.response?.status === 401;
      setError(refused ? 'That email and password don’t match a developer account.' : errorText(err));
      setLoading(false);
    }
  };

  return (
    <div className="signin">
      <div className="signin-a chamber">
        <div>
          <p className="lab">For partner teams</p>
          <h2 style={{ marginTop: 14 }}>Give every candidate <em>the floor.</em></h2>
        </div>
        <img src="/parliament/art/rostrum-night.webp" alt="" />
      </div>
      <main className="signin-f">
        <p className="brand">
          <img src="/parliament/sym-logo.webp" alt="" width={38} height={39} />
          <span>Speak Your Mind<small>Developer portal</small></span>
        </p>
        <div>
          <h1>Sign in</h1>
          <p style={{ marginTop: 12 }}>Write interview questions, send interviews through our API, and read the results.</p>
          <form onSubmit={submit}>
            {query.get('ended') && !error && <Note>You were signed out because your session ended. Sign in to carry on where you left off.</Note>}
            {error && <Note tone="bad">{error}</Note>}
            <label className="fld">
              <span>Email address</span>
              <input className="in" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@company.com" />
            </label>
            <div className="fld">
              <label htmlFor="password">Password</label>
              <div className="in-wrap">
                <input id="password" className="in" style={{ paddingRight: 54 }} type={shown ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" className="quiet" aria-label={shown ? 'Hide password' : 'Show password'} onClick={() => setShown((v) => !v)}><Icon name={shown ? 'eye-slash' : 'eye'} /></button>
              </div>
            </div>
            <button type="submit" className="btn" disabled={loading}>{loading ? <><Spinner /> Signing in…</> : <>Sign in <Icon name="arrow-right" /></>}</button>
          </form>
          <p className="fine" style={{ marginTop: 26 }}>Your SYM contact creates developer accounts. If you can’t sign in, ask them to reset your password.</p>
        </div>
      </main>
    </div>
  );
};

export default Login;
