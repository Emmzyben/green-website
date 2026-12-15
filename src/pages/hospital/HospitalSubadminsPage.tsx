import React, { useEffect, useState } from 'react';
import { UserPlus, ShieldCheck, Power, CheckCircle2, XCircle, Pencil } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, EmptyState } from '../../components/ui/UiPrimitives';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../../utils/passwordPolicy';

interface Subadmin {
  id: number;
  user_id: number;
  department: 'lab' | 'radiology' | 'pharmacy' | 'procedure';
  full_name: string;
  email: string;
  is_active: number;
  created_at: string;
}

const DEPT_LABELS: Record<string, string> = {
  lab: 'Laboratory',
  radiology: 'Radiology',
  pharmacy: 'Pharmacy',
  procedure: 'Procedure / Surgery',
};

export default function HospitalSubadminsPage() {
  const [subadmins, setSubadmins] = useState<Subadmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState<'lab' | 'radiology' | 'pharmacy' | 'procedure'>('lab');
  const [editingSubadmin, setEditingSubadmin] = useState<Subadmin | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchSubadmins = async () => {
    setLoading(true);
    try {
      const res = await api.get('/providers/subadmins');
      setSubadmins(res.data?.data ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubadmins();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if ((!editingSubadmin || password) && !isStrongPassword(password)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    setSubmitting(true);
    try {
      if (editingSubadmin) {
        await api.patch(`/providers/subadmins/${editingSubadmin.id}`, {
          full_name: fullName.trim(),
          password: password || undefined,
        });
        setSuccess('Subadmin updated');
      } else {
        await api.post('/providers/subadmins', {
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          department,
        });
        setSuccess(`Subadmin created for ${DEPT_LABELS[department]}`);
      }
      setEditingSubadmin(null);
      setFullName('');
      setEmail('');
      setPassword('');
      await fetchSubadmins();
    } catch (err: any) {
      setError(err?.response?.data?.message || `Failed to ${editingSubadmin ? 'update' : 'create'} subadmin`);
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = (subadmin: Subadmin) => {
    setEditingSubadmin(subadmin);
    setFullName(subadmin.full_name);
    setEmail(subadmin.email);
    setDepartment(subadmin.department);
    setPassword('');
    setError('');
    setSuccess('');
  };

  const cancelEditing = () => {
    setEditingSubadmin(null);
    setFullName('');
    setEmail('');
    setDepartment('lab');
    setPassword('');
    setError('');
  };

  const handleToggle = async (id: number) => {
    try {
      await api.patch(`/providers/subadmins/${id}/toggle`);
      fetchSubadmins();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Department Subadmins"
        subtitle="Create login credentials for Laboratory, Radiology, Pharmacy, and Procedure staff."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            {editingSubadmin ? <Pencil className="h-4 w-4 text-[#00A86B]" /> : <UserPlus className="h-4 w-4 text-[#00A86B]" />}
            {editingSubadmin ? 'Edit Department Subadmin' : 'Add Department Subadmin'}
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
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Dr. Musa Ibrahim"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as any)}
              disabled={Boolean(editingSubadmin)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            >
              <option value="lab">Laboratory</option>
              <option value="radiology">Radiology</option>
              <option value="pharmacy">Pharmacy</option>
              <option value="procedure">Procedure / Surgery</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Login Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={Boolean(editingSubadmin)}
              placeholder="lab@hospital.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required={!editingSubadmin}
              minLength={editingSubadmin ? undefined : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editingSubadmin ? 'Leave blank to keep current password' : 'Create a strong password'}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
            {!editingSubadmin && <p className="mt-1 text-xs text-slate-500">{PASSWORD_POLICY_MESSAGE}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (editingSubadmin ? 'Saving...' : 'Creating...') : (editingSubadmin ? 'Save Changes' : 'Create Subadmin')}
          </button>
          {editingSubadmin && (
            <button
              type="button"
              onClick={cancelEditing}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </form>

        {/* Subadmin List */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading subadmins...</div>
          ) : subadmins.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<ShieldCheck className="h-8 w-8 text-slate-300" />}
                title="No department subadmins yet"
                description="Create login credentials on the left for your Lab, Radiology, and Pharmacy teams."
              />
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Staff Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subadmins.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-bold text-slate-900">{s.full_name}</td>
                    <td className="px-4 py-3 text-slate-600">{s.email}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                        {DEPT_LABELS[s.department] || s.department}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {s.is_active ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400 font-bold">
                          <XCircle className="h-3.5 w-3.5" /> Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(s)}
                          aria-label={`Edit ${s.full_name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Power className="h-3 w-3" />
                          {s.is_active ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
