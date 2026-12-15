import React, { useEffect, useState } from 'react';
import { Bell, Lock, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { Modal } from './ui/UiPrimitives';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../utils/passwordPolicy';

export default function AccountSettingsCard() {
  const [prefs, setPrefs] = useState({
    emailEnabled: true,
    pushEnabled: true,
    inAppEnabled: true,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Change password modal
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  useEffect(() => {
    api
      .get('/notifications/preferences')
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setPrefs(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const togglePref = async (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setSavingPrefs(true);
    try {
      await api.patch('/notifications/preferences', next);
    } catch {
      setPrefs(prefs);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword(newPassword)) {
      setPwError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwError('');
    setPwLoading(true);
    try {
      const res = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (res.data?.success) {
        setPwSuccess('Password updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setPwOpen(false);
          setPwSuccess('');
        }, 1200);
      }
    } catch (err: any) {
      setPwError(err?.response?.data?.message || 'Could not change password.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
      {/* Notification Toggles */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4.5 w-4.5 text-[#00A86B]" />
            <h3 className="text-base font-extrabold text-slate-900">Notifications</h3>
          </div>
          {savingPrefs && <span className="text-[11px] text-slate-400">Saving...</span>}
        </div>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/50">
          {(
            [
              {
                key: 'inAppEnabled',
                label: 'In-App Notifications',
                desc: 'Show alerts in the portal notification bell',
              },
              {
                key: 'emailEnabled',
                label: 'Email Notifications',
                desc: 'Receive booking and affiliation updates by email',
              },
              {
                key: 'pushEnabled',
                label: 'Mobile Push Notifications',
                desc: 'Send push alerts to your signed-in mobile devices',
              },
            ] as const
          ).map((item) => {
            const enabled = prefs[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{item.label}</p>
                  <p className="text-[11px] text-slate-500">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => togglePref(item.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                    enabled ? 'bg-[#00A86B]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Security / Change Password */}
      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#00A86B]">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-slate-900">Account Password</p>
            <p className="text-xs text-slate-500">Update your password to keep your account secure</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setPwError('');
            setPwSuccess('');
            setPwOpen(true);
          }}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Change Password
        </button>
      </div>

      <Modal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title="Change Password"
        subtitle="Choose a password with at least 8 characters, an uppercase letter, a number, and a special character."
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {pwError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2 text-xs font-semibold text-[#065F46]">
              <CheckCircle2 className="h-4 w-4 text-[#00A86B]" />
              {pwSuccess}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Current Password *
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              New Password *
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Confirm New Password *
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={pwLoading}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {pwLoading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
