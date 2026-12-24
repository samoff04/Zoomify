import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, Camera, Trash2, Upload, User, SlidersHorizontal, ShieldCheck,
  Sun, Moon, Monitor, Check, Eye, EyeOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { logoutOthersAPI } from '../api/auth.api.js';
import { isRemembered } from '../utils/tokenStore.js';
import { useTheme } from '../context/ThemeContext.jsx';
import {
  updateProfileAPI, updatePreferencesAPI, changePasswordAPI, deleteAccountAPI,
} from '../api/user.api.js';
import Logo from '../components/ui/Logo.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import UserAvatar from '../components/ui/UserAvatar.jsx';
import AvatarEditor from '../components/profile/AvatarEditor.jsx';

const TABS = [
  { id: 'profile',     label: 'Profile',     icon: User },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
  { id: 'security',    label: 'Security',    icon: ShieldCheck },
];

const errorMessage = (err, fallback) => err.response?.data?.message || fallback;

function Switch({ checked, onChange, label, description, disabled }) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div>
        <p className="text-ink-900 text-sm font-medium">{label}</p>
        <p className="text-ink-500 text-[13px] mt-0.5">{description}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors duration-200 disabled:opacity-50
                    ${checked ? 'bg-ember-500' : 'bg-ink-900/20'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200
                          ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="flex items-center justify-between mb-2">
        <span className="text-[13px] font-medium text-ink-700">{label}</span>
        {hint && <span className="text-xs text-ink-400">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function ProfileTab() {
  const { user, setUser } = useAuth();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: user.name || '',
    jobTitle: user.jobTitle || '',
    bio: user.bio || '',
  });
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [pendingFile, setPendingFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const dirty =
    form.name.trim() !== user.name ||
    form.jobTitle.trim() !== (user.jobTitle || '') ||
    form.bio.trim() !== (user.bio || '') ||
    avatar !== (user.avatar || '');

  const pickFile = (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      toast.error('Choose a JPEG, PNG or WebP image');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Image is too large. Choose one under 8 MB');
      return;
    }
    setPendingFile(file);
  };

  const save = async () => {
    if (form.name.trim().length < 2) return toast.error('Name must be at least 2 characters');
    setSaving(true);
    try {
      const { data } = await updateProfileAPI({
        name: form.name,
        jobTitle: form.jobTitle,
        bio: form.bio,
        avatar: avatar || null,
      });
      setUser(data.user);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save your profile'));
    } finally {
      setSaving(false);
    }
  };

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="space-y-5">
      <div className="card">
        <p className="eyebrow mb-5">Photo</p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }}
            className={`relative rounded-full transition-all ${dragging ? 'ring-4 ring-ember-500/40 scale-105' : ''}`}
          >
            <UserAvatar name={form.name || user.name} src={avatar} className="w-28 h-28 text-5xl" />
            <button
              onClick={() => fileRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-ember-500 hover:bg-ember-600 text-white flex items-center justify-center shadow-lift transition-colors"
            >
              <Camera size={15} />
            </button>
          </div>
          <div>
            <div className="flex flex-wrap gap-2.5 mb-3">
              <button onClick={() => fileRef.current?.click()} className="btn-primary py-2.5 px-5">
                <Upload size={15} /> Upload photo
              </button>
              {avatar && (
                <button onClick={() => setAvatar('')} className="btn-ghost py-2.5 px-5">
                  <Trash2 size={15} /> Remove
                </button>
              )}
            </div>
            <p className="text-ink-500 text-[13px] max-w-xs">
              Drag an image onto your photo or upload one. You can zoom and reposition it before saving.
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }}
          />
        </div>
      </div>

      <div className="card">
        <p className="eyebrow mb-5">About you</p>
        <div className="space-y-5">
          <Field label="Full name">
            <input className="input-field" value={form.name} maxLength={50}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Headline" hint="Shown in your account menu">
            <input className="input-field" placeholder="Product designer at Studio" value={form.jobTitle} maxLength={60}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
          </Field>
          <Field label="Bio" hint={`${form.bio.length}/200`}>
            <textarea className="input-field min-h-[96px] resize-none" maxLength={200}
              placeholder="A line or two about you"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </Field>
          <Field label="Email">
            <input className="input-field opacity-70 cursor-not-allowed" value={user.email} readOnly />
          </Field>
        </div>
        <div className="flex items-center justify-between mt-7 pt-6 border-t border-ink-900/10">
          <p className="text-ink-400 text-[13px]">{memberSince && `Member since ${memberSince}`}</p>
          <button onClick={save} disabled={!dirty || saving} className="btn-primary px-7">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card !p-6">
          <p className="eyebrow mb-3">Meetings</p>
          <p className="font-display text-4xl font-semibold text-ink-900">{user.totalMeetings || 0}</p>
        </div>
        <div className="card !p-6">
          <p className="eyebrow mb-3">Minutes</p>
          <p className="font-display text-4xl font-semibold text-ink-900">{user.totalMinutes || 0}</p>
        </div>
      </div>

      <AnimatePresence>
        {pendingFile && (
          <AvatarEditor
            file={pendingFile}
            onCancel={() => setPendingFile(null)}
            onSave={(data) => { setAvatar(data); setPendingFile(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function PreferencesTab() {
  const { user, setUser } = useAuth();
  const { preference, setPreference } = useTheme();
  const [busy, setBusy] = useState(false);
  const prefs = user.preferences || {};

  const update = async (patch) => {
    const previous = user;
    setUser({ ...user, preferences: { ...prefs, ...patch } });
    setBusy(true);
    try {
      const { data } = await updatePreferencesAPI(patch);
      setUser(data.user);
    } catch (err) {
      setUser(previous);
      toast.error(errorMessage(err, 'Could not save that preference'));
    } finally {
      setBusy(false);
    }
  };

  const themes = [
    { id: 'light',  label: 'Light',  icon: Sun },
    { id: 'dark',   label: 'Dark',   icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-5">
      <div className="card">
        <p className="eyebrow mb-5">Appearance</p>
        <div className="grid grid-cols-3 gap-3">
          {themes.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setPreference(id)}
              aria-pressed={preference === id}
              className={`relative rounded-2xl border p-4 text-left transition-all
                          ${preference === id ? 'border-ink-900 bg-ink-900/[0.04]' : 'border-ink-900/15 hover:border-ink-900/35'}`}
            >
              <Icon size={18} className="text-ink-700 mb-6" />
              <p className="text-sm font-medium text-ink-900">{label}</p>
              {preference === id && (
                <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-ember-500 text-white flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="card divide-y divide-ink-900/10 !py-3">
        <div className="pb-3 pt-4"><p className="eyebrow">When you join a meeting</p></div>
        <Switch
          label="Join with microphone muted"
          description="Stay quiet until you choose to unmute."
          checked={!!prefs.joinMuted}
          disabled={busy}
          onChange={(v) => update({ joinMuted: v })}
        />
        <Switch
          label="Join with camera off"
          description="Start with your avatar instead of your video."
          checked={!!prefs.joinCameraOff}
          disabled={busy}
          onChange={(v) => update({ joinCameraOff: v })}
        />
        <Switch
          label="Turn on live captions"
          description="Show captions automatically. Works in Chrome and Edge."
          checked={!!prefs.captions}
          disabled={busy}
          onChange={(v) => update({ captions: v })}
        />
      </div>
    </div>
  );
}

function SecurityTab() {
  const navigate = useNavigate();
  const { user, setUser, clearSession, replaceToken } = useAuth();
  const hasPassword = user?.passwordSet !== false;
  const [signingOut, setSigningOut] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (pw.newPassword !== pw.confirm) return toast.error('Passwords do not match');
    setSaving(true);
    try {
      const { data } = await changePasswordAPI({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      if (data?.token) replaceToken(data.token);
      if (data?.user) setUser(data.user);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success(hasPassword ? 'Password updated' : 'Password set');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not update your password'));
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccountAPI(hasPassword ? { password: deletePassword } : { confirm: deletePassword });
      clearSession();
      toast.success('Your account was deleted');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete your account'));
      setDeleting(false);
    }
  };

  const signOutOthers = async () => {
    setSigningOut(true);
    try {
      const { data } = await logoutOthersAPI({ remember: isRemembered() });
      if (data?.token) replaceToken(data.token);
      toast.success('Signed out of all other devices');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not sign out other devices'));
    } finally {
      setSigningOut(false);
    }
  };

  const type = show ? 'text' : 'password';

  return (
    <div className="space-y-5">
      <form onSubmit={changePassword} className="card">
        <div className="flex items-center justify-between mb-5">
          <p className="eyebrow">{hasPassword ? 'Change password' : 'Set a password'}</p>
          <button type="button" onClick={() => setShow((p) => !p)} className="text-ink-500 hover:text-ink-900 text-xs flex items-center gap-1.5">
            {show ? <EyeOff size={13} /> : <Eye size={13} />} {show ? 'Hide' : 'Show'}
          </button>
        </div>
        <div className="space-y-4">
          {hasPassword && (
            <Field label="Current password">
              <input type={type} className="input-field" autoComplete="current-password" value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            </Field>
          )}
          <Field label="New password" hint="At least 6 characters">
            <input type={type} className="input-field" autoComplete="new-password" value={pw.newPassword}
              onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </Field>
          <Field label="Confirm new password">
            <input type={type} className="input-field" autoComplete="new-password" value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end mt-6">
          <button type="submit" disabled={saving || (hasPassword && !pw.currentPassword) || !pw.newPassword} className="btn-primary px-7">
            {saving ? 'Saving…' : hasPassword ? 'Update password' : 'Set password'}
          </button>
        </div>
      </form>

      <div className="card">
        <p className="eyebrow mb-3">Sessions</p>
        <h3 className="font-display text-2xl font-semibold text-ink-900 mb-2">Sign out other devices</h3>
        <p className="text-ink-500 text-sm mb-5 max-w-md">
          Ends every other active session for your account. This device stays signed in.
        </p>
        <button onClick={signOutOthers} disabled={signingOut} className="btn-ghost">
          {signingOut ? 'Signing out…' : 'Sign out other devices'}
        </button>
      </div>

      <div className="card border-ember-500/30">
        <p className="eyebrow mb-3 !text-ember-500">Danger zone</p>
        <h3 className="font-display text-2xl font-semibold text-ink-900 mb-2">Delete account</h3>
        <p className="text-ink-500 text-sm mb-5 max-w-md">
          This permanently removes your profile and the meetings you host. It cannot be undone.
        </p>
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} className="btn-ghost !border-ember-500/40 !text-ember-500 hover:!bg-ember-500/10">
            <Trash2 size={15} /> Delete my account
          </button>
        ) : (
          <div className="space-y-4 max-w-sm">
            <Field label={hasPassword ? 'Enter your password to confirm' : 'Type DELETE to confirm'}>
              <input type={hasPassword ? 'password' : 'text'} className="input-field" autoComplete={hasPassword ? 'current-password' : 'off'} value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)} />
            </Field>
            <div className="flex gap-2.5">
              <button onClick={() => { setConfirmDelete(false); setDeletePassword(''); }} className="btn-ghost flex-1">Cancel</button>
              <button onClick={deleteAccount} disabled={!deletePassword || deleting} className="btn-danger flex-1">
                {deleting ? 'Deleting…' : 'Delete forever'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('profile');
  const Active = useMemo(() => ({ profile: ProfileTab, preferences: PreferencesTab, security: SecurityTab }[tab]), [tab]);

  return (
    <div className="min-h-screen bg-paper-100">
      <header className="sticky top-0 z-30 bg-paper-100/85 backdrop-blur-md border-b border-ink-900/10">
        <div className="max-w-5xl mx-auto px-6 h-[72px] flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/dashboard" className="btn-ghost py-2 px-5 text-sm"><ArrowLeft size={14} /> Dashboard</Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 pt-14 pb-24">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <p className="eyebrow mb-4">Account</p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink-900">
            Your <em className="text-ember-500">space.</em>
          </h1>
        </motion.div>

        <div className="grid md:grid-cols-[220px_1fr] gap-8 md:gap-12">
          <nav className="flex md:flex-col gap-1.5" aria-label="Settings sections">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition-all text-left
                            ${tab === id ? 'bg-ink-900 text-paper-50' : 'text-ink-600 hover:bg-ink-900/[0.06] hover:text-ink-900'}`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </nav>
          <motion.div key={`${tab}-${user._id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <Active />
          </motion.div>
        </div>
      </main>
    </div>
  );
}
