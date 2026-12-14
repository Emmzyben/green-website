import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, UserPlus, Users, Eye, LogOut } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';
import { formatShortDate } from '../../utils/dateTime';

export default function HospitalPatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<any[]>([]);
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'directory' | 'admissions'>('directory');

  // Link by code modal
  const [linkOpen, setLinkOpen] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [foundPatient, setFoundPatient] = useState<any>(null);
  const [linkError, setLinkError] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [patRes, admRes] = await Promise.allSettled([
        api.get('/providers/patients'),
        api.get('/providers/admissions/active').catch(() => ({ data: { data: [] } })),
      ]);
      if (patRes.status === 'fulfilled' && patRes.value.data?.success) {
        const d = patRes.value.data.data;
        setPatients(Array.isArray(d) ? d : d?.patients || []);
        if (d?.activeAdmissions) setAdmissions(d.activeAdmissions);
      }
      if (admRes.status === 'fulfilled' && admRes.value?.data?.data) {
        const list = admRes.value.data.data;
        if (Array.isArray(list) && list.length > 0) setAdmissions(list);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLookupCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError('');
    setFoundPatient(null);
    try {
      const res = await api.get(`/providers/patients/by-code/${encodeURIComponent(codeInput.trim())}`);
      if (res.data?.success && res.data.data) {
        setFoundPatient(res.data.data);
      }
    } catch (err: any) {
      setLinkError(err?.response?.data?.message || 'Patient not found with that code.');
    }
  };

  const handleLinkPatient = async () => {
    if (!foundPatient) return;
    try {
      await api.post(`/providers/patients/${foundPatient.user_id || foundPatient.id}/link`);
      setLinkOpen(false);
      setCodeInput('');
      setFoundPatient(null);
      fetchData();
    } catch (err: any) {
      setLinkError(err?.response?.data?.message || 'Could not link patient.');
    }
  };

  const handleDischarge = async (admissionId: number) => {
    if (!window.confirm('Discharge this patient now?')) return;
    try {
      await api.post(`/providers/admissions/${admissionId}/discharge`);
      fetchData();
    } catch (err: any) {
      window.alert(err?.response?.data?.message || 'Could not discharge patient.');
    }
  };

  const filteredPatients = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.full_name || '').toLowerCase().includes(q) ||
      (p.patient_code || '').toLowerCase().includes(q) ||
      (p.phone_number || p.phone || '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Patients & Admissions"
        subtitle="View linked facility patients, look up by Green ID, and manage inpatient discharges."
        action={
          <>
            <button
              onClick={() => setLinkOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <UserPlus className="h-4 w-4 text-[#00A86B]" />
              Link by Green ID
            </button>
            <button
              onClick={() => navigate('/hospital/admit')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              Admit Patient
            </button>
          </>
        }
      />

      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('directory')}
            className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'directory'
                ? 'bg-[#00A86B] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Patient Directory ({patients.length})
          </button>
          <button
            onClick={() => setTab('admissions')}
            className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'admissions'
                ? 'bg-[#00A86B] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Admitted ({admissions.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, GRN code, phone..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : tab === 'directory' ? (
        filteredPatients.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No patients found"
            description="Patients who book at your hospital or are linked by Green ID appear here."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-5 py-3.5">Green ID</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Gender</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPatients.map((p) => {
                  const uid = p.user_id || p.patient_user_id || p.id;
                  return (
                    <tr key={uid} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {p.full_name || 'Patient'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge label={p.patient_code || '—'} tone="green" />
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {p.phone_number || p.phone || '—'}
                      </td>
                      <td className="px-5 py-3.5 capitalize text-slate-600">
                        {p.gender || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => navigate(`/hospital/patients/${uid}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : admissions.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No active inpatient admissions"
          description="Admitted patients will appear here with ward and bed details."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Patient</th>
                <th className="px-5 py-3.5">Ward / Bed</th>
                <th className="px-5 py-3.5">Admitted</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {admissions.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-bold text-slate-900">
                    {a.patient_name || 'Patient'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {a.ward_name || 'General'} · Bed {a.bed_number || '—'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {formatShortDate(a.admitted_at || a.created_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => handleDischarge(a.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Discharge
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Link Patient by Green ID"
        subtitle="Enter a patient's GRN code to link them to your hospital directory."
      >
        <form onSubmit={handleLookupCode} className="flex gap-2">
          <input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="e.g. GRN7K2M9"
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm uppercase focus:border-[#00A86B] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            Look up
          </button>
        </form>
        {linkError && <p className="mt-3 text-xs font-semibold text-red-600">{linkError}</p>}
        {foundPatient && (
          <div className="mt-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">{foundPatient.full_name}</p>
              <p className="text-xs text-slate-600">{foundPatient.patient_code}</p>
            </div>
            <button
              onClick={handleLinkPatient}
              className="rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              Link Patient
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
