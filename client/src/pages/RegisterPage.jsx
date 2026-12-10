import { useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, messageFromError } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { FieldError } from '../components/UI.jsx';

export default function RegisterPage() {
  const { user, acceptSession } = useAuth(); const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' }); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  if (user) return <Navigate to="/app/overview" replace />;
  async function submit(event) { event.preventDefault(); setError(''); setLoading(true); try { const { data } = await api.post('/auth/register', form); acceptSession(data); navigate('/app/overview'); } catch (failure) { setError(messageFromError(failure)); } finally { setLoading(false); } }
  return <main className="register-page"><header className="register-header"><Link to="/" className="brand"><span className="brand-mark"><span/><span/><span/><span/></span><span>resolve<span className="brand-x">x</span></span></Link><span>Already have an account? <Link to="/">Sign in <ArrowUpRight size={13}/></Link></span></header><section className="register-card"><div className="register-badge">✳ &nbsp; GET STARTED</div><h1>Your support,<br/>all in one place.</h1><p>Join ResolveX to raise a request, see updates, and keep the conversation together.</p><form onSubmit={submit} noValidate><label className="form-field"><span>Your name <em>*</em></span><input autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Jamie Taylor"/></label><label className="form-field"><span>Work email <em>*</em></span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@company.com"/></label><label className="form-field"><span>Password <em>*</em></span><input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters"/></label><FieldError message={error}/><button className="sign-in-button" disabled={loading}>{loading ? 'Creating account…' : <>Create account <ArrowRight size={17}/></>}</button></form><small className="register-terms">By creating an account, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy.</a></small></section><div className="register-footer"><span>© 2025 ResolveX, Inc.</span><span>Simple support. Better outcomes.</span></div></main>;
}
