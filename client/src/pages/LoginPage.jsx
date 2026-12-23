import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import AuthShell from '../components/ui/AuthShell.jsx';
import GoogleButton from '../components/ui/GoogleButton.jsx';
import { Field, PasswordField, Divider, Remember, Spinner } from '../components/ui/Field.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, isAuthenticated, loading: authLoading } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);

  const redirectTo = location.state?.from || '/dashboard';
  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('Fill in all fields');
    setLoading(true);
    try {
      await login({ ...form, remember });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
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

  if (!authLoading && isAuthenticated) return <Navigate to={redirectTo} replace />;

  return (
    <AuthShell
      eyebrow="Sign in"
      title="Welcome back"
      subtitle="Pick up right where you left off."
      footer={<>New here?{' '}<Link to="/register" className="text-ink-900 font-medium hover:text-ember-500 transition-colors">Create an account</Link></>}
    >
      <GoogleButton onCredential={handleGoogle} text="signin_with" />
      <Divider>or with email</Divider>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" icon={Mail} name="email" type="email" value={form.email} onChange={handleChange}
          placeholder="you@example.com" required autoComplete="email" />
        <PasswordField icon={Lock} name="password" value={form.password} onChange={handleChange}
          placeholder="••••••••" required autoComplete="current-password" />
        <div className="flex items-center justify-between pt-1">
          <Remember checked={remember} onChange={setRemember} />
          <Link to="/forgot-password" className="text-[13px] text-ink-500 hover:text-ember-500 transition-colors">Forgot password?</Link>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full mt-2 py-3.5">
          {loading ? <Spinner /> : <>Sign in <ArrowRight size={16} /></>}
        </button>
      </form>
    </AuthShell>
  );
}
