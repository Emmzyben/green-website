import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, UserCircle, LogOut } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../../utils/passwordPolicy';

export default function DepartmentProfilePage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [profile, setProfile] = useState<{
    full_name: string;
    email: string;
    department: string;
    hospital_name: string;
  } | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api
      .get('/departments/profile')
      .then((res) => setProfile(res.data?.data ?? null))
      .catch(() => {});
  }, []);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!isStrongPassword(newPassword)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    setSaving(true);
    try {
      await api.patch('/departments/password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setSuccess('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-[#00A86B] text-white px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/department/${profile?.department || 'lab'}`)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-bold hover:bg-white/25 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <h1 className="text-base font-extrabold tracking-wide uppercase">
            {profile?.hospital_name ? `${profile.hospital_name} — ` : ''}Staff Profile
          </h1>
        </div>
        <button
          onClick={logout}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-sm font-extrabold text-slate-900">
            <UserCircle className="h-5 w-5 text-[#00A86B]" />
            Account Information
          </div>
          {profile ? (
            <div className="grid grid-cols-2 gap-3 text-xs pt-2">
              <div>
                <span className="text-slate-500 block">Full Name</span>
                <span className="font-bold text-slate-900">{profile.full_name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Email</span>
                <span className="font-bold text-slate-900">{profile.email}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Hospital</span>
                <span className="font-bold text-slate-900">{profile.hospital_name || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Department</span>
                <span className="font-bold uppercase text-[#008F5B]">{profile.department}</span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Loading profile...</div>
          )}
        </div>

        <form onSubmit={handlePasswordUpdate} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <KeyRound className="h-4 w-4 text-[#00A86B]" />
            Update Password
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              {success}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">{PASSWORD_POLICY_MESSAGE}</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </main>
    </div>
  );
}
