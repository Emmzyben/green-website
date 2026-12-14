import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BedDouble, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge } from '../../components/ui/UiPrimitives';
import { formatShortDate } from '../../utils/dateTime';

export default function AdmitPatientPage() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<any[]>([]);
  const [beds, setBeds] = useState<any[]>([]);
  const [bookingId, setBookingId] = useState('');
  const [bedId, setBedId] = useState('');
  const [patientStatus, setPatientStatus] = useState<'stable' | 'waiting' | 'critical'>('stable');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [pRes, bRes] = await Promise.allSettled([
        api.get('/providers/admissions/pending'),
        api.get('/providers/capacity/beds'),
      ]);
      if (pRes.status === 'fulfilled' && pRes.value.data?.success) {
        setPending(pRes.value.data.data || []);
      }
      if (bRes.status === 'fulfilled' && bRes.value.data?.success) {
        const allBeds = bRes.value.data.data || [];
        const freeBeds = allBeds.filter((b: any) => b.status === 'available' || !b.is_occupied);
        setBeds(freeBeds.length > 0 ? freeBeds : allBeds);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSelectPending = (item: any) => {
    setBookingId(String(item.booking_id || item.id));
  };

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingId) {
      setError('Select a completed consultation / booking ID to admit the patient.');
      return;
    }
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/providers/admissions', {
        bookingId: Number(bookingId),
        bedId: bedId ? Number(bedId) : undefined,
        patientStatus,
      });
      if (res.data?.success) {
        setMessage('Patient admitted successfully.');
        setBookingId('');
        setBedId('');
        fetchData();
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not admit patient.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Admit Patient"
        subtitle="Admit patients from completed consultations or doctor admission recommendations."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Doctor Recommended Admissions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-extrabold text-slate-900 mb-1">
            Eligible &amp; Recommended ({pending.length})
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Completed consultations eligible for inpatient admission.
          </p>

          {pending.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">
              No pending doctor admission recommendations.
            </div>
          ) : (
            <div className="space-y-3">
              {pending.map((p) => (
                <div
                  key={p.booking_id || p.id}
                  className="rounded-xl border border-slate-200 p-4 hover:border-[#A7F3D0] transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-slate-900">
                      {p.patient_name || 'Patient'}
                    </span>
                    <StatusBadge
                      label={p.recommend_admission ? 'Doctor Recommended' : 'Eligible'}
                      tone={p.recommend_admission ? 'amber' : 'slate'}
                    />
                  </div>
                  <p className="text-xs text-slate-600">
                    Booking #{p.booking_number || p.booking_id || p.id} · Dr. {p.doctor_name} ·{' '}
                    {formatShortDate(p.scheduled_date || p.created_at)}
                  </p>
                  {p.admission_reason && (
                    <p className="mt-1.5 text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5">
                      Reason: {p.admission_reason}
                    </p>
                  )}
                  <button
                    onClick={() => handleSelectPending(p)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
                  >
                    <BedDouble className="h-3.5 w-3.5" /> Select for Admission
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Admission Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 h-fit">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">Assign Bed &amp; Admit</h2>

          {message && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-[#065F46]">
              <CheckCircle2 className="h-4 w-4 text-[#00A86B]" />
              {message}
              <button
                onClick={() => navigate('/hospital/patients')}
                className="ml-auto underline font-bold cursor-pointer"
              >
                View Admitted
              </button>
            </div>
          )}
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleAdmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Completed Booking ID *
              </label>
              <input
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                required
                placeholder="Select from the left or enter booking ID"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Assign Bed (optional)
              </label>
              <select
                value={bedId}
                onChange={(e) => setBedId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              >
                <option value="">Assign bed later</option>
                {beds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.ward_name || 'Ward'} — Bed {b.bed_number || b.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Patient Condition
              </label>
              <select
                value={patientStatus}
                onChange={(e) => setPatientStatus(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              >
                <option value="stable">Stable</option>
                <option value="waiting">Waiting</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              {loading ? 'Admitting...' : 'Confirm Admission'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
