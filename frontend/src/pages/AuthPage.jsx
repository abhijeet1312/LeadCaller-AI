import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Zap, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', company_name: '' });
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) { await login(form.email, form.password); }
      else { await signup(form); }
      toast.success(isLogin ? 'Welcome back!' : 'Account created!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Something went wrong');
    } finally { setLoading(false); }
  };

  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-accent/20 via-bg-primary to-bg-secondary items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          {[...Array(20)].map((_, i) => (
            <div key={i} className="absolute rounded-full bg-accent"
              style={{ width: Math.random()*300+50, height: Math.random()*300+50, left: `${Math.random()*100}%`, top: `${Math.random()*100}%`, filter: 'blur(80px)', opacity: Math.random()*0.5 }} />
          ))}
        </div>
        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-accent/30 flex items-center justify-center">
              <Zap className="w-7 h-7 text-accent-light" />
            </div>
            <div>
              <h1 className="font-[var(--font-display)] text-3xl font-bold">LeadCaller AI</h1>
              <p className="text-text-muted text-sm">Voice-Powered Lead Qualification</p>
            </div>
          </div>
          <h2 className="font-[var(--font-display)] text-4xl font-bold leading-tight mb-4">
            Stop chasing dead leads.<br />
            <span className="text-accent-light">Let AI call them first.</span>
          </h2>
          <p className="text-text-secondary text-lg leading-relaxed">
            Your AI agent calls every lead within 60 seconds, qualifies them with smart questions, and sends you only the serious buyers.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-6">
            {[{ num: '60s', desc: 'Speed to call' }, { num: '85%', desc: 'Qualification accuracy' }, { num: '5hrs', desc: 'Saved daily' }].map(s => (
              <div key={s.num}>
                <div className="font-[var(--font-display)] text-2xl font-bold text-accent-light">{s.num}</div>
                <div className="text-xs text-text-muted mt-1">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex-1 lg:max-w-lg flex items-center justify-center p-6 lg:p-12 bg-bg-secondary">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center"><Zap className="w-5 h-5 text-accent-light" /></div>
            <h1 className="font-[var(--font-display)] font-bold text-xl">LeadCaller AI</h1>
          </div>
          <h2 className="font-[var(--font-display)] text-2xl font-bold mb-1">{isLogin ? 'Welcome back' : 'Create account'}</h2>
          <p className="text-text-muted text-sm mb-8">{isLogin ? 'Sign in to your dashboard' : 'Start qualifying leads with AI'}</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (<>
              <Inp label="Full Name" value={form.name} onChange={v => update('name', v)} required />
              <Inp label="Phone" value={form.phone} onChange={v => update('phone', v)} type="tel" required />
              <Inp label="Company (optional)" value={form.company_name} onChange={v => update('company_name', v)} />
            </>)}
            <Inp label="Email" value={form.email} onChange={v => update('email', v)} type="email" required />
            <div className="relative">
              <Inp label="Password" value={form.password} onChange={v => update('password', v)} type={showPw ? 'text' : 'password'} required />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-9 text-text-muted hover:text-text-primary">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-lg bg-accent hover:bg-accent/80 text-white font-semibold text-sm transition-colors disabled:opacity-50 mt-2">
              {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
          <p className="text-center text-sm text-text-muted mt-6">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
            <button onClick={() => setIsLogin(!isLogin)} className="text-accent-light hover:underline font-medium">
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function Inp({ label, value, onChange, type = 'text', required = false }) {
  return (
    <div>
      <label className="block text-xs font-medium text-text-secondary mb-1.5">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} required={required}
        className="w-full px-3 py-2.5 rounded-lg bg-bg-card border border-border text-sm focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-colors" />
    </div>
  );
}
