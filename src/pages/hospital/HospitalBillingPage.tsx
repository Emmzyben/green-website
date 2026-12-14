import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Receipt, Search, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, StatusBadge, EmptyState } from '../../components/ui/UiPrimitives';
import { formatShortDate } from '../../utils/dateTime';

export default function HospitalBillingPage() {
  const [bills, setBills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'cash_pending_approval' | 'paid'>('all');

  const fetchBills = useCallback(async () => {
    try {
      const res = await api.get('/providers/billing');
      if (res.data?.success) setBills(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const totals = useMemo(() => {
    let unpaid = 0;
    let paid = 0;
    for (const b of bills) {
      const amt = Number(b.unit_price || 0);
      if (b.status === 'paid') paid += amt;
      else if (b.status === 'unpaid' || b.status === 'cash_pending_approval') unpaid += amt;
    }
    return { unpaid, paid };
  }, [bills]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills.filter((b) => {
      if (statusFilter === 'unpaid' && !['unpaid', 'cash_pending_approval'].includes(b.status)) return false;
      if (!['all', 'unpaid'].includes(statusFilter) && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (b.patient_name || '').toLowerCase().includes(q) ||
        (b.patient_code || '').toLowerCase().includes(q) ||
        (b.service_name || '').toLowerCase().includes(q) ||
        (b.booking_number || '').toLowerCase().includes(q)
      );
    });
  }, [bills, statusFilter, search]);

  return (
    <div>
      <PageHeader
        title="Patient Billing"
        subtitle="Itemized bills automatically generated from doctor Service Point requests."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Total Billed Items"
          value={bills.length}
          icon={<Receipt className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          label="Unpaid Total"
          value={totals.unpaid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          icon={<Receipt className="h-5 w-5" />}
          tone="amber"
          onClick={() => setStatusFilter('unpaid')}
        />
        <StatCard
          label="Collected (Paid)"
          value={totals.paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
          onClick={() => setStatusFilter('paid')}
        />
      </div>

      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {(['all', 'unpaid', 'cash_pending_approval', 'paid'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-xl px-4 py-2 text-xs font-bold capitalize cursor-pointer ${
                statusFilter === s
                  ? 'bg-[#00A86B] text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {s === 'cash_pending_approval' ? 'Cash awaiting confirmation' : s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, GRN, or service..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No patient bills yet"
          description="When doctors request Lab, Pharmacy, or Radiology items, bills appear here automatically."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Patient</th>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Dept</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-900">{b.patient_name}</p>
                    <p className="text-[11px] text-slate-500">
                      {b.patient_code} · #{b.booking_number}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-800">{b.service_name}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge label={b.department} tone="sky" />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {formatShortDate(b.created_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold tabular-nums text-slate-900">
                    {Number(b.unit_price || 0).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge
                      label={b.status === 'cash_pending_approval' ? 'Cash awaiting department approval' : b.status}
                      tone={b.status === 'paid' ? 'green' : 'amber'}
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="text-xs font-semibold text-slate-500">
                      {b.status === 'paid'
                        ? `${b.payment_method || 'Paid'} · ${b.receipt_no || 'confirmed'}`
                        : b.status === 'cash_pending_approval'
                          ? 'Department must confirm receipt'
                          : 'Patient payment due'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
