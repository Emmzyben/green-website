import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, ArrowRight, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import { Modal, StatusBadge } from '../ui/UiPrimitives';
import { formatShortDate } from '../../utils/dateTime';

interface Props {
  open: boolean;
  onClose: () => void;
  bookingId: number | null;
  patientUserId: number | null;
  providerUserId: number | null;
  patientName: string;
}

const DEPARTMENTS = [
  { key: 'Lab', label: 'Lab Request' },
  { key: 'Pharmacy', label: 'Pharmacy' },
  { key: 'Radiography', label: 'Radiology Request' },
  { key: 'Surgery', label: 'Procedure / Surgery' },
];

export default function ServicePointsModal({
  open,
  onClose,
  bookingId,
  patientUserId,
  providerUserId,
  patientName,
}: Props) {
  const [department, setDepartment] = useState('Lab');
  const [step, setStep] = useState<'last' | 'new'>('last');
  const [lastRequests, setLastRequests] = useState<any[]>([]);
  const [catalogItems, setCatalogItems] = useState<any[]>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [clinicalDetails, setClinicalDetails] = useState('');
  const [specialInstruction, setSpecialInstruction] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadDepartmentData = useCallback(async () => {
    if (!open || !patientUserId) return;
    setMsg('');
    setErr('');
    const [lastRes, itemsRes] = await Promise.allSettled([
      api.get(`/doctors/patients/${patientUserId}/service-requests?type=${encodeURIComponent(department)}`),
      api.get(
        `/doctors/service-points/items?type=${encodeURIComponent(department)}${
          providerUserId ? `&providerUserId=${providerUserId}` : ''
        }`
      ),
    ]);
    if (lastRes.status === 'fulfilled' && lastRes.value.data?.success) {
      setLastRequests(lastRes.value.data.data || []);
    }
    if (itemsRes.status === 'fulfilled' && itemsRes.value.data?.success) {
      const list = itemsRes.value.data.data?.items || [];
      setCatalogItems(list);
      setSelectedItemId(list[0]?.id ? String(list[0].id) : '');
    }
  }, [open, patientUserId, providerUserId, department]);

  useEffect(() => {
    setStep('last');
    setCart([]);
    loadDepartmentData();
  }, [department, open, loadDepartmentData]);

  const handleAddToCart = () => {
    const found = catalogItems.find((i) => String(i.id) === selectedItemId);
    if (!found) return;
    if (cart.some((c) => c.id === found.id)) return;
    setCart((prev) => [...prev, found]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingId || cart.length === 0) {
      setErr('Add at least one item before submitting.');
      return;
    }
    setErr('');
    setSubmitting(true);
    try {
      const res = await api.post(`/doctors/bookings/${bookingId}/service-requests`, {
        department,
        items: cart.map((c) => ({ itemId: c.id })),
        clinicalDetails: clinicalDetails.trim() || undefined,
        specialInstruction: specialInstruction.trim() || undefined,
      });
      if (res.data?.success) {
        setMsg(res.data.message || 'Request submitted and billed.');
        setCart([]);
        setClinicalDetails('');
        setSpecialInstruction('');
        setStep('last');
        loadDepartmentData();
      }
    } catch (error: any) {
      setErr(error?.response?.data?.message || 'Could not submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Service Points — ${patientName}`}
      subtitle="Send Lab, Pharmacy, Radiology, or Procedure requests and auto-bill the patient."
      maxWidth="max-w-4xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Left Department Menu */}
        <div className="space-y-1.5 border-r border-slate-100 pr-2">
          {DEPARTMENTS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => setDepartment(d.key)}
              className={`w-full rounded-xl px-3.5 py-2.5 text-left text-xs font-bold cursor-pointer ${
                department === d.key
                  ? 'bg-[#00A86B] text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Right Content */}
        <div className="md:col-span-3 space-y-4">
          {msg && (
            <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-semibold text-[#065F46]">
              <CheckCircle2 className="h-4 w-4 text-[#00A86B]" />
              {msg}
            </div>
          )}
          {err && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {err}
            </div>
          )}

          {step === 'last' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Last {department} Requests
                </h3>
                <button
                  type="button"
                  onClick={() => setStep('new')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
                >
                  Continue to New Request <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {lastRequests.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
                  No previous {department} requests for this patient. Click{' '}
                  <strong>Continue</strong> to create one.
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-3.5 py-2.5">Date</th>
                        <th className="px-3.5 py-2.5">Doctor</th>
                        <th className="px-3.5 py-2.5">Service</th>
                        <th className="px-3.5 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lastRequests.slice(0, 6).map((r) => (
                        <tr key={r.id}>
                          <td className="px-3.5 py-2.5 text-slate-600">
                            {formatShortDate(r.created_at)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700">
                            Dr. {r.doctor_name || 'Doctor'}
                          </td>
                          <td className="px-3.5 py-2.5 font-bold text-slate-900">
                            {r.service_name}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <StatusBadge
                              label={r.status}
                              tone={r.status === 'treated' ? 'green' : 'amber'}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  New {department} Request
                </h3>
                <button
                  type="button"
                  onClick={() => setStep('last')}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  &larr; Back to Last Requests
                </button>
              </div>

              <div className="flex gap-2">
                <select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
                >
                  {catalogItems.length === 0 ? (
                    <option value="">No {department} items in central catalog</option>
                  ) : (
                    catalogItems.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.service} — {Number(i.price || 0).toLocaleString()}
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!selectedItemId}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>

              {cart.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <p className="text-[11px] font-extrabold uppercase text-slate-500">
                    Selected Items ({cart.length})
                  </p>
                  {cart.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 border border-slate-200 text-xs"
                    >
                      <span className="font-bold text-slate-900">{c.service}</span>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-[#065F46]">
                          {Number(c.price || 0).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCart((prev) => prev.filter((x) => x.id !== c.id))}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Clinical Details
                  </label>
                  <input
                    value={clinicalDetails}
                    onChange={(e) => setClinicalDetails(e.target.value)}
                    placeholder="Indication / symptoms"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Special Instruction
                  </label>
                  <input
                    value={specialInstruction}
                    onChange={(e) => setSpecialInstruction(e.target.value)}
                    placeholder="Dosage / urgency note"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : `Submit ${department} Request & Generate Bill`}
              </button>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}
