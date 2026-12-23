import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { resetPasswordAPI } from '../api/auth.api.js';
import AuthShell from '../components/ui/AuthShell.jsx';
import { PasswordField, Spinner } from '../components/ui/Field.jsx';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error('Password must be at least 6 characters');
    if (password !== confirm) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      await resetPasswordAPI(token, password);
      toast.success('Password updated. Sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset link is invalid or expired');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Choose a new password"
      subtitle="Signing in on every device will be required again."
      footer={<Link to="/login" className="inline-flex items-center gap-1.5 text-ink-900 font-medium hover:text-ember-500 transition-colors"><ArrowLeft size={14} /> Back to sign in</Link>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField label="New password" icon={Lock} value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="Min. 6 characters" required autoComplete="new-password" />
        <PasswordField label="Confirm password" icon={Lock} value={confirm} onChange={(e) => setConfirm(e.target.value)}
          placeholder="Repeat password" required autoComplete="new-password" />
        <button type="submit" disabled={loading} className="btn-primary w-full mt-2 py-3.5">
          {loading ? <Spinner /> : <>Update password <ArrowRight size={16} /></>}
        </button>
      </form>
    </AuthShell>
  );
}
