import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, RefreshCw, Printer, CheckCircle2, LogOut, UserCircle } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/ui/UiPrimitives';

interface LabResultRow {
  test_name: string;
  value: string;
  measure: string;
  reference_range: string;
}

interface LabRequest {
  id: number;
  created_at: string;
  patient_name: string;
  hospital_no: string;
  patient_sex: string;
  clinic_name: string;
  doctor_name: string;
  item_name: string;
  notes: string | null;
  status: string;
  unit_price: number;
  payment_status: string;
  payment_method?: string | null;
  receipt_no?: string | null;
  lab_no?: string;
  specimen?: string;
  results_json?: string | LabResultRow[];
}

const DEFAULT_ROWS: LabResultRow[] = [
  { test_name: 'FASTING BLOOD SUGAR (FBS)', value: '', measure: 'mmol/L', reference_range: '(3.9 - 6.4)' },
  { test_name: 'CREATININE', value: '', measure: 'umol/L', reference_range: '(M:60-115; F:44-90)' },
  { test_name: 'UREA', value: '', measure: 'mmol/L', reference_range: '(2.50 - 7.50)' },
  { test_name: 'SODIUM (Na+)', value: '', measure: 'mmol/L', reference_range: '(135 - 145)' },
  { test_name: 'POTASSIUM (K+)', value: '', measure: 'mmol/L', reference_range: '(3.5 - 5.3)' },
];

export default function LabDashboardPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [hospitalName, setHospitalName] = useState('');
  const [subadminName, setSubadminName] = useState('');
  const [requests, setRequests] = useState<LabRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'completed'>('pending');

  const [selected, setSelected] = useState<LabRequest | null>(null);
  const [labNo, setLabNo] = useState('');
  const [specimen, setSpecimen] = useState('Blood');
  const [rows, setRows] = useState<LabResultRow[]>(DEFAULT_ROWS);
  const [saving, setSaving] = useState(false);
  const [printTarget, setPrintTarget] = useState<LabRequest | null>(null);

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
      window.alert(error.response?.data?.message || 'Unable to load laboratory requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, fromDate, toDate]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const openEntry = (reqItem: LabRequest) => {
    setSelected(reqItem);
    setLabNo(reqItem.lab_no || `LAB-${reqItem.id}`);
    setSpecimen(reqItem.specimen || 'Blood');
    if (reqItem.results_json) {
      try {
        const parsed = typeof reqItem.results_json === 'string'
          ? JSON.parse(reqItem.results_json)
          : reqItem.results_json;
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRows(parsed);
          return;
        }
      } catch {
        // fallback
      }
    }
    setRows([{ test_name: reqItem.item_name, value: '', measure: '', reference_range: '' }, ...DEFAULT_ROWS]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.post(`/departments/lab/${selected.id}/result`, {
        lab_no: labNo,
        specimen,
        results_json: rows,
      });
      setSelected(null);
      fetchRequests();
    } catch (error: any) {
      window.alert(error.response?.data?.message || 'Unable to save the laboratory result.');
    } finally {
      setSaving(false);
    }
  };

  const confirmCash = async (request: LabRequest) => {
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
          <FlaskConical className="h-5 w-5" />
          <div>
            <h1 className="text-base font-extrabold tracking-wide uppercase">
              {hospitalName ? `${hospitalName} — ` : ''}Laboratory Manager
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
        {/* Filter Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <button
            onClick={fetchRequests}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {/* Lab Request List */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-900 uppercase">
            Laboratory Request List
          </div>
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading lab requests...</div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No {statusFilter} lab requests found.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#008F5B] text-white text-[11px] uppercase">
                <tr>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Patient Name</th>
                  <th className="px-3 py-2.5">Hosp No</th>
                  <th className="px-3 py-2.5">Sex</th>
                  <th className="px-3 py-2.5">Investigation</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5">Sender (Doctor)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 flex gap-2">
                      {r.payment_status === 'cash_pending_approval' ? (
                        <button onClick={() => confirmCash(r)} className="rounded-lg bg-amber-50 px-2.5 py-1 font-bold text-amber-800 hover:bg-amber-100 cursor-pointer">
                          Confirm Cash
                        </button>
                      ) : r.payment_status === 'paid' ? (
                        <button
                          onClick={() => openEntry(r)}
                          className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-[#008F5B] hover:bg-emerald-100 cursor-pointer"
                        >
                          Select
                        </button>
                      ) : <span className="text-[11px] font-semibold text-amber-700">Awaiting patient payment</span>}
                      {r.status === 'completed' && (
                        <button
                          onClick={() => setPrintTarget(r)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                        >
                          <Printer className="h-3 w-3" /> Report
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono">{r.id}</td>
                    <td className="px-3 py-2.5">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-2.5 font-bold text-slate-900">{r.patient_name || 'Patient'}</td>
                    <td className="px-3 py-2.5">{r.hospital_no || '—'}</td>
                    <td className="px-3 py-2.5">{r.patient_sex || '—'}</td>
                    <td className="px-3 py-2.5 font-semibold">{r.item_name}</td>
                    <td className="px-3 py-2.5 text-right font-semibold">₦{Number(r.unit_price || 0).toLocaleString()}</td>
                    <td className="px-3 py-2.5 capitalize">
                      {r.payment_status === 'paid'
                        ? `${r.payment_method || 'paid'}${r.receipt_no ? ` · ${r.receipt_no}` : ''}`
                        : r.payment_status === 'cash_pending_approval' ? 'Cash received · confirm'
                          : 'Unpaid'}
                    </td>
                    <td className="px-3 py-2.5">{r.doctor_name || 'Doctor'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Lab Result Entry Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Lab Result Entry — ${selected?.patient_name || ''}`}
        subtitle={`Investigation: ${selected?.item_name || ''}`}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Lab No</label>
              <input
                type="text"
                value={labNo}
                onChange={(e) => setLabNo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Specimen</label>
              <input
                type="text"
                value={specimen}
                onChange={(e) => setSpecimen(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-[11px] font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">Test</th>
                  <th className="px-3 py-2">Result</th>
                  <th className="px-3 py-2">Measure</th>
                  <th className="px-3 py-2">Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-1.5 font-semibold">{row.test_name}</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) => {
                          const next = [...rows];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setRows(next);
                        }}
                        placeholder="Enter value"
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-1.5 text-slate-600">{row.measure}</td>
                    <td className="px-3 py-1.5 text-slate-500">{row.reference_range}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Lab Result & Complete'}
          </button>
        </form>
      </Modal>

      {/* Printable Lab Report Modal */}
      <Modal
        open={Boolean(printTarget)}
        onClose={() => setPrintTarget(null)}
        title="Laboratory Report"
        maxWidth="max-w-2xl"
      >
        {printTarget && (
          <div className="space-y-4 text-xs">
            <div className="text-center border-b border-slate-200 pb-3">
              <h2 className="text-lg font-extrabold text-slate-900">{printTarget.clinic_name || 'Hospital'}</h2>
              <p className="text-slate-600 font-semibold">Laboratory Report</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><span className="font-bold">Patient:</span> {printTarget.patient_name}</div>
              <div><span className="font-bold">Lab No:</span> {printTarget.lab_no || `LAB-${printTarget.id}`}</div>
              <div><span className="font-bold">Hosp No:</span> {printTarget.hospital_no || '—'}</div>
              <div><span className="font-bold">Specimen:</span> {printTarget.specimen || 'Blood'}</div>
            </div>
            <button
              onClick={() => window.print()}
              className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              Print Report
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
