import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { forgotPasswordAPI } from '../api/auth.api.js';
import AuthShell from '../components/ui/AuthShell.jsx';
import { Field, Spinner } from '../components/ui/Field.jsx';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await forgotPasswordAPI(email);
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Reset your password"
      subtitle="Enter your email and we will send a reset link."
      footer={<Link to="/login" className="inline-flex items-center gap-1.5 text-ink-900 font-medium hover:text-ember-500 transition-colors"><ArrowLeft size={14} /> Back to sign in</Link>}
    >
      {sent ? (
        <div className="text-center py-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-moss-500/15 text-moss-500 flex items-center justify-center mb-5 animate-float">
            <MailCheck size={26} />
          </div>
          <p className="text-ink-900 font-medium mb-1.5">Check your inbox</p>
          <p className="text-ink-500 text-sm leading-relaxed">
            If an account exists for <span className="text-ink-900">{email}</span>, a reset link is on its way. It expires in 30 minutes.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Email" icon={Mail} type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com" required autoComplete="email" />
          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? <Spinner /> : <>Send reset link <ArrowRight size={16} /></>}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
