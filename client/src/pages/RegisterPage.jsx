import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import AuthShell from '../components/ui/AuthShell.jsx';
import GoogleButton from '../components/ui/GoogleButton.jsx';
import { Field, PasswordField, Divider, Remember, Spinner } from '../components/ui/Field.jsx';

const strengthColors = ['', 'bg-ember-500', 'bg-amber-400', 'bg-moss-500'];
const strengthLabels = ['', 'Weak', 'Fair', 'Strong'];

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { register, loginWithGoogle, isAuthenticated, loading: authLoading } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);

  const redirectTo = location.state?.from || '/dashboard';
  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return toast.error('Fill in all fields');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await register({ ...form, remember });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credential) => {
    try {
      await loginWithGoogle(credential, remember);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Google sign-in failed');
    }
  };

  const strength = form.password.length === 0 ? 0 : form.password.length < 6 ? 1 : form.password.length < 10 ? 2 : 3;

  if (!authLoading && isAuthenticated) return <Navigate to={redirectTo} replace />;

  return (
    <AuthShell
      eyebrow="Create account"
      title="Get started"
      subtitle="Free to use. No credit card needed."
      footer={<>Already have an account?{' '}<Link to="/login" className="text-ink-900 font-medium hover:text-ember-500 transition-colors">Sign in</Link></>}
    >
      <GoogleButton onCredential={handleGoogle} text="signup_with" />
      <Divider>or with email</Divider>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" icon={User} name="name" type="text" value={form.name} onChange={handleChange}
          placeholder="Jane Smith" required autoComplete="name" />
        <Field label="Email" icon={Mail} name="email" type="email" value={form.email} onChange={handleChange}
          placeholder="you@example.com" required autoComplete="email" />
        <div>
          <PasswordField icon={Lock} name="password" value={form.password} onChange={handleChange}
            placeholder="Min. 6 characters" required autoComplete="new-password" />
          {form.password && (
            <div className="mt-3">
              <div className="flex gap-1.5 mb-1.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${i <= strength ? strengthColors[strength] : 'bg-ink-900/10'}`} />
                ))}
              </div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-400">{strengthLabels[strength]}</p>
            </div>
          )}
        </div>
        <div className="pt-1"><Remember checked={remember} onChange={setRemember} /></div>
        <button type="submit" disabled={loading} className="btn-primary w-full mt-2 py-3.5">
          {loading ? <Spinner /> : <>Create account <ArrowRight size={16} /></>}
        </button>
      </form>
    </AuthShell>
  );
}
