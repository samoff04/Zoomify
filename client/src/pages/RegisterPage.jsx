import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/ui/Logo.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import AuthAside from '../components/ui/AuthAside.jsx';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { register, isAuthenticated, loading: authLoading } = useAuth();
  const [form, setForm]       = useState({ name: '', email: '', password: '' });
  const [show, setShow]       = useState(false);
  const [loading, setLoading] = useState(false);

  const redirectTo = location.state?.from || '/dashboard';

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return toast.error('Fill in all fields');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await register(form);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const strength = form.password.length === 0 ? 0
    : form.password.length < 6 ? 1
    : form.password.length < 10 ? 2 : 3;

  const strengthColors = ['', 'bg-ember-500', 'bg-ember-300', 'bg-moss-500'];
  const strengthLabels = ['', 'Weak', 'Fair', 'Strong'];

  if (!authLoading && isAuthenticated) return <Navigate to={redirectTo} replace />;

  return (
    <div className="min-h-screen bg-paper-100 grid lg:grid-cols-[1fr_1.05fr]">
      <AuthAside />

      <div className="relative flex items-center justify-center px-6 py-12">
        <div className="absolute inset-0 dot-grid opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_50%,#000,transparent)]" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-[400px]"
        >
          <div className="lg:hidden mb-12"><Logo size="md" /></div>
          <div className="fixed top-5 right-5 z-20"><ThemeToggle /></div>

          <p className="eyebrow mb-4">Create account</p>
          <h1 className="font-display text-[56px] leading-[1] tracking-tight text-ink-900 mb-3">Get started</h1>
          <p className="text-ink-500 mb-9">Free to use. No credit card needed.</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-ink-600 text-[13px] mb-2 font-medium">Full name</label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
                <input name="name" type="text" value={form.name} onChange={handleChange}
                  placeholder="Jane Smith" required className="input-field pl-11" />
              </div>
            </div>

            <div>
              <label className="block text-ink-600 text-[13px] mb-2 font-medium">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
                <input name="email" type="email" value={form.email} onChange={handleChange}
                  placeholder="you@example.com" required className="input-field pl-11" />
              </div>
            </div>

            <div>
              <label className="block text-ink-600 text-[13px] mb-2 font-medium">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
                <input name="password" type={show ? 'text' : 'password'} value={form.password}
                  onChange={handleChange} placeholder="Min. 6 characters" required
                  className="input-field pl-11 pr-11" />
                <button type="button" onClick={() => setShow(!show)} aria-label="Toggle password visibility"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition-colors">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-3">
                  <div className="flex gap-1.5 mb-1.5">
                    {[1,2,3].map((i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300
                        ${i <= strength ? strengthColors[strength] : 'bg-ink-900/10'}`} />
                    ))}
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-ink-400">{strengthLabels[strength]}</p>
                </div>
              )}
            </div>

            <motion.button
              type="submit" disabled={loading}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="btn-primary w-full mt-3 py-3.5"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-paper-50/30 border-t-paper-50 rounded-full animate-spin" />
              ) : (
                <> Create account <ArrowRight size={16} /> </>
              )}
            </motion.button>
          </form>

          <p className="text-center text-ink-500 text-sm mt-9">
            Already have an account?{' '}
            <Link to="/login" className="text-ink-900 font-medium underline underline-offset-4 decoration-ink-900/30 hover:decoration-ember-500 transition-colors">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
