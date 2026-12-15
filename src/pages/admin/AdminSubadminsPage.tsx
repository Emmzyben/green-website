import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, RefreshCw, Save, ShieldCheck, X } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge } from '../../components/ui/UiPrimitives';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../../utils/passwordPolicy';

type SubadminPermission = 'hospital_review' | 'ambulance_review' | 'account_status' | 'catalog_manage';

interface PlatformSubadmin {
  id: number;
  email: string;
  full_name: string;
  status: 'active' | 'suspended';
  permissions: SubadminPermission[];
  created_at: string;
  created_by_email: string;
}

const PERMISSIONS: { key: SubadminPermission; label: string; detail: string }[] = [
  { key: 'hospital_review', label: 'Review hospitals', detail: 'View and approve/reject hospital applications and approvals.' },
  { key: 'ambulance_review', label: 'Review ambulances', detail: 'View and approve/reject ambulance applications and units.' },
  { key: 'account_status', label: 'Manage account status', detail: 'Suspend and restore non-admin accounts.' },
  { key: 'catalog_manage', label: 'Manage Item & Price Catalog', detail: 'Add, edit, and remove catalog items and prices.' },
];

export default function AdminSubadminsPage() {
  const [subadmins, setSubadmins] = useState<PlatformSubadmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [emailWarning, setEmailWarning] = useState('');
  const [message, setMessage] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [permissions, setPermissions] = useState<SubadminPermission[]>([
    'hospital_review',
    'ambulance_review',
    'account_status',
    'catalog_manage',
  ]);
  const [status, setStatus] = useState<'active' | 'suspended'>('active');
  const [editing, setEditing] = useState<PlatformSubadmin | null>(null);

  const loadSubadmins = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/subadmins');
      if (!response.data?.success || !Array.isArray(response.data.data)) {
        throw new Error(response.data?.message || 'Subadmins could not be loaded.');
      }
      setSubadmins(response.data.data);
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message || requestError?.message || 'Subadmins could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubadmins();
  }, [loadSubadmins]);

  const clearForm = () => {
    setFullName('');
    setEmail('');
    setPassword('');
    setPermissions(['hospital_review', 'ambulance_review', 'account_status', 'catalog_manage']);
    setStatus('active');
    setEditing(null);
  };

  const togglePermission = (permission: SubadminPermission) => {
    setPermissions((current) => current.includes(permission)
      ? current.filter((value) => value !== permission)
      : [...current, permission]);
  };

  const startEditing = (subadmin: PlatformSubadmin) => {
    setEditing(subadmin);
    setFullName(subadmin.full_name);
    setEmail(subadmin.email);
    setPermissions(subadmin.permissions);
    setStatus(subadmin.status);
    setMessage('');
    setError('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setEmailWarning('');
    setMessage('');
    if (!editing && !isStrongPassword(password)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const response = await api.patch(`/admin/subadmins/${editing.id}`, {
          full_name: fullName.trim(),
          status,
          permissions,
        });
        if (!response.data?.success) throw new Error(response.data?.message || 'Subadmin could not be updated.');
        setMessage(`${fullName} updated.`);
        clearForm();
      } else {
        const response = await api.post('/admin/subadmins', {
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          permissions,
        });
        if (!response.data?.success) {
          throw new Error(response.data?.message || 'Subadmin could not be created.');
        }
        const notification = response.data.data?.email_sent
          ? `${fullName} created. Login details were emailed to ${email.trim()}.`
          : `${fullName} was created, but the login email could not be sent. Check the mail configuration and contact the subadmin with the password you set.`;
        clearForm();
        await loadSubadmins();
        if (response.data.data?.email_sent) setMessage(notification);
        else setEmailWarning(notification);
        return;
      }
      await loadSubadmins();
    } catch (requestError: any) {
      setError(requestError?.response?.data?.message || requestError?.message || 'Subadmin could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Platform subadmins"
        subtitle="Create restricted platform accounts. Subadmins never have permission to approve withdrawals."
        action={
          <button type="button" onClick={loadSubadmins} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />

      {message && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
      {emailWarning && <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{emailWarning}</div>}
      {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">{editing ? 'Edit subadmin access' : 'Add a subadmin'}</h2>
          {editing && (
            <button type="button" onClick={clearForm} className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800">
              <X className="h-4 w-4" /> Cancel
            </button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-700">
            Full name
            <input required maxLength={150} value={fullName} onChange={(event) => setFullName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-500" />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Email
            <input required type="email" maxLength={190} disabled={Boolean(editing)} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-500 disabled:bg-slate-50" />
          </label>
          {!editing && (
            <label className="text-xs font-bold text-slate-700 sm:col-span-2">
              Password
              <input required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-emerald-500" />
              <span className="mt-1 block font-normal text-slate-500">{PASSWORD_POLICY_MESSAGE} The subadmin will receive this password with their login email.</span>
            </label>
          )}
        </div>
        {editing && (
          <label className="mt-3 block text-xs font-bold text-slate-700">
            Account status
            <select value={status} onChange={(event) => setStatus(event.target.value as 'active' | 'suspended')} className="mt-1.5 block rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </label>
        )}
        <fieldset className="mt-4">
          <legend className="text-xs font-extrabold text-slate-800">Permissions</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {PERMISSIONS.map((permission) => (
              <label key={permission.key} className="flex cursor-pointer gap-2 rounded-xl border border-slate-200 p-3">
                <input type="checkbox" checked={permissions.includes(permission.key)} onChange={() => togglePermission(permission.key)} className="mt-0.5 accent-emerald-600" />
                <span>
                  <span className="block text-xs font-bold text-slate-800">{permission.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">{permission.detail}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Withdrawal approval is reserved for platform admins and cannot be granted here.</p>
        </fieldset>
        <button type="submit" disabled={saving || permissions.length === 0} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
          {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {saving ? 'Saving...' : editing ? 'Save access' : 'Create subadmin'}
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> Existing subadmins
          </h2>
        </div>
        {loading ? <div className="p-6 text-sm text-slate-500">Loading subadmins...</div> : subadmins.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No platform subadmins have been created.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {subadmins.map((subadmin) => (
              <div key={subadmin.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">{subadmin.full_name}</p>
                  <p className="text-xs text-slate-500">{subadmin.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {subadmin.permissions.map((permission) => (
                      <span key={permission} className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                        {PERMISSIONS.find((entry) => entry.key === permission)?.label || permission}
                      </span>
                    ))}
                    <StatusBadge label={subadmin.status} tone={subadmin.status === 'active' ? 'green' : 'red'} />
                  </div>
                </div>
                <button type="button" onClick={() => startEditing(subadmin)} className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:self-auto">
                  <Pencil className="h-3.5 w-3.5" /> Edit access
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
