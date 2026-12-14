import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pill, RefreshCw, CheckCircle2, LogOut, UserCircle } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/ui/UiPrimitives';

interface PharmacyRequest {
  id: number;
  created_at: string;
  patient_name: string;
  hospital_no: string;
  patient_sex: string;
  doctor_name: string;
  item_name: string;
  unit_price: number;
  notes: string | null;
  status: string;
  qty_requested?: number;
  qty_dispensed?: number;
  dispense_notes?: string;
  payment_status: string;
  payment_method?: string | null;
  receipt_no?: string | null;
}

export default function PharmacyDashboardPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [hospitalName, setHospitalName] = useState('');
  const [subadminName, setSubadminName] = useState('');
  const [requests, setRequests] = useState<PharmacyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'completed'>('pending');

  const [selected, setSelected] = useState<PharmacyRequest | null>(null);
  const [qtyRequested, setQtyRequested] = useState('1');
  const [qtyDispensed, setQtyDispensed] = useState('1');
  const [dispenseNotes, setDispenseNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { status: statusFilter };
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await api.get('/departments/requests', { params });
      setHospitalName(res.data?.data?.hospital_name || '');
      setSubadminName(res.data?.data?.subadmin_name || '');
      setRequests(res.data?.data?.requests ?? []);
    } catch (error: any) {
      window.alert(error.response?.data?.message || 'Unable to load pharmacy requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, fromDate, toDate]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const openDetails = (reqItem: PharmacyRequest) => {
    setSelected(reqItem);
    setQtyRequested(String(reqItem.qty_requested ?? 1));
    setQtyDispensed(String(reqItem.qty_dispensed ?? 1));
    setDispenseNotes(reqItem.dispense_notes || reqItem.notes || '');
  };

  const handleDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.post(`/departments/pharmacy/${selected.id}/dispense`, {
        qty_requested: Number(qtyRequested) || 1,
        qty_dispensed: Number(qtyDispensed) || 1,
        unit_cost: selected.unit_price || 0,
        notes: dispenseNotes,
      });
      setSelected(null);
      fetchRequests();
    } catch (error: any) {
      window.alert(error.response?.data?.message || 'Unable to save dispensing details.');
    } finally {
      setSaving(false);
    }
  };

  const confirmCash = async (request: PharmacyRequest) => {
    if (!window.confirm(`Confirm that cash was received for ${request.item_name} (₦${Number(request.unit_price).toLocaleString()})?`)) return;
    try {
      await api.post(`/departments/requests/${request.id}/cash-approval`);
      fetchRequests();
    } catch (error: any) {
      window.alert(error.response?.data?.message || 'Unable to confirm cash payment.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-[#00A86B] text-white px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5">
          <Pill className="h-5 w-5" />
          <div>
            <h1 className="text-base font-extrabold tracking-wide uppercase">
              {hospitalName ? `${hospitalName} — ` : ''}Pharmacy
            </h1>
            <p className="mt-0.5 text-xs font-medium text-white/85">
              {subadminName || 'Department Staff'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/department/profile')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25 cursor-pointer"
          >
            <UserCircle className="h-3.5 w-3.5" /> Profile
          </button>
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">From</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">To</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs">
              <option value="pending">Pending</option>
              <option value="completed">Dispensed</option>
            </select>
          </div>
          <button onClick={fetchRequests} className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-900 uppercase">
            Prescription Request List
          </div>
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading drug requests...</div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No {statusFilter} prescriptions found.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#008F5B] text-white text-[11px] uppercase">
                <tr>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Req ID</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Patient Name</th>
                  <th className="px-3 py-2.5">Sex</th>
                  <th className="px-3 py-2.5">Hospital No</th>
                  <th className="px-3 py-2.5">Drug / Item</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5">Doctor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5">
                      {r.payment_status === 'cash_pending_approval' ? (
                        <button onClick={() => confirmCash(r)} className="rounded-lg bg-amber-50 px-2.5 py-1 font-bold text-amber-800 hover:bg-amber-100 cursor-pointer">Confirm Cash</button>
                      ) : r.payment_status === 'paid' ? (
                        <button onClick={() => openDetails(r)} className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-[#008F5B] hover:bg-emerald-100 cursor-pointer">Select</button>
                      ) : <span className="text-[11px] font-semibold text-amber-700">Awaiting payment</span>}
                    </td>
                    <td className="px-3 py-2.5 font-mono">{r.id}</td>
                    <td className="px-3 py-2.5">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-2.5 font-bold text-slate-900">{r.patient_name || 'Patient'}</td>
                    <td className="px-3 py-2.5">{r.patient_sex || '—'}</td>
                    <td className="px-3 py-2.5">{r.hospital_no || '—'}</td>
                    <td className="px-3 py-2.5 font-semibold">{r.item_name}</td>
                    <td className="px-3 py-2.5 text-right font-semibold">₦{Number(r.unit_price || 0).toLocaleString()}</td>
                    <td className="px-3 py-2.5 capitalize">
                      {r.payment_status === 'paid'
                        ? `${r.payment_method || 'paid'}${r.receipt_no ? ` · ${r.receipt_no}` : ''}`
                        : r.payment_status === 'cash_pending_approval' ? 'Cash received · confirm' : 'Unpaid'}
                    </td>
                    <td className="px-3 py-2.5">{r.doctor_name || 'Doctor'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Prescription Request Details — ${selected?.patient_name || ''}`}
        subtitle={`Prescribed Item: ${selected?.item_name || ''}`}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <form onSubmit={handleDispense} className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Qty Requested</label>
                <input type="number" min={1} value={qtyRequested} onChange={(e) => setQtyRequested(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Qty Dispensed</label>
                <input type="number" min={0} value={qtyDispensed} onChange={(e) => setQtyDispensed(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Unit Cost (₦)</label>
                <input type="text" readOnly value={Number(selected.unit_price || 0).toLocaleString()} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Dosage / Dispensing Notes</label>
              <textarea rows={3} value={dispenseNotes} onChange={(e) => setDispenseNotes(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2.5 font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? 'Dispensing...' : 'OK — Dispense & Complete'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
