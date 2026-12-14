import React, { useEffect, useState, useCallback } from 'react';
import { Wallet, Landmark, CheckCircle2, XCircle, Clock } from 'lucide-react';
import api from '../../api/client';
import { StatCard, StatusBadge } from '../ui/UiPrimitives';

export default function AdminWalletPanel() {
  const [overview, setOverview] = useState<any>(null);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [loading, setLoading] = useState(true);
  const [bookingSplit, setBookingSplit] = useState({ hospital_percent: '60', doctor_percent: '35', platform_percent: '5' });
  const [splitSaving, setSplitSaving] = useState(false);
  const [splitMessage, setSplitMessage] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, wRes, splitRes] = await Promise.allSettled([
        api.get('/admin/wallet/overview'),
        api.get('/admin/wallet/withdrawals', { params: { status: statusFilter } }),
        api.get('/admin/wallet/booking-split'),
      ]);
      if (ovRes.status === 'fulfilled') setOverview(ovRes.value.data?.data ?? null);
      if (wRes.status === 'fulfilled') setWithdrawals(wRes.value.data?.data ?? []);
      if (splitRes.status === 'fulfilled' && splitRes.value.data?.data) {
        setBookingSplit({
          hospital_percent: String(splitRes.value.data.data.hospital_percent),
          doctor_percent: String(splitRes.value.data.data.doctor_percent),
          platform_percent: String(splitRes.value.data.data.platform_percent),
        });
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReview = async (id: number, action: 'approve' | 'reject') => {
    await api.patch(`/admin/wallet/withdrawals/${id}`, { action });
    loadData();
  };

  const saveBookingSplit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSplitSaving(true);
    setSplitMessage('');
    try {
      await api.put('/admin/wallet/booking-split', {
        hospital_percent: Number(bookingSplit.hospital_percent),
        doctor_percent: Number(bookingSplit.doctor_percent),
        platform_percent: Number(bookingSplit.platform_percent),
      });
      setSplitMessage('Doctor booking revenue split saved.');
    } catch (error: any) {
      setSplitMessage(error?.response?.data?.message || 'Could not save revenue split.');
    } finally {
      setSplitSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          label="Total Platform Funds"
          value={`₦${Number(overview?.total_platform_funds || 0).toLocaleString()}`}
          icon={<Wallet className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Platform Fee Balance"
          value={`₦${Number(overview?.platform_fee_balance || 0).toLocaleString()}`}
          icon={<Landmark className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          label="Pending Cash Platform Fees"
          value={`₦${Number(overview?.pending_platform_fee_balance || 0).toLocaleString()}`}
          hint="Awaiting hospital wallet settlement"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Pending Withdrawals"
          value={`₦${Number(overview?.pending_withdrawals_total || 0).toLocaleString()}`}
          hint={`${overview?.pending_withdrawals_count || 0} requests`}
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <form onSubmit={saveBookingSplit} className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-extrabold text-slate-900">Doctor Booking Revenue Split</h3>
          <p className="text-xs text-slate-500">The percentages must add up to 100%. Changes apply to new bookings only.</p>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {([
            ['hospital_percent', 'Hospital %'],
            ['doctor_percent', 'Doctor %'],
            ['platform_percent', 'Platform fee %'],
          ] as const).map(([field, label]) => (
            <label key={field} className="text-xs font-bold text-slate-600">
              {label}
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={bookingSplit[field]}
                onChange={(event) => setBookingSplit((current) => ({ ...current, [field]: event.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900"
                required
              />
            </label>
          ))}
        </div>
        {splitMessage && <p className="mt-3 text-xs font-semibold text-slate-600">{splitMessage}</p>}
        <button
          type="submit"
          disabled={splitSaving}
          className="mt-4 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          {splitSaving ? 'Saving...' : 'Save booking split'}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">Withdrawal Requests</h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading withdrawals...</div>
        ) : withdrawals.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No {statusFilter} withdrawal requests.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">User / Role</th>
                <th className="px-4 py-3">Bank Details</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {withdrawals.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {w.full_name || w.email}
                    <span className="block text-[11px] font-normal text-slate-500 uppercase">{w.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    {w.bank_name} · {w.account_number}
                    <span className="block text-[11px] text-slate-500">{w.account_name}</span>
                  </td>
                  <td className="px-4 py-3 font-extrabold">₦{Number(w.amount).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={w.status}
                      tone={w.status === 'approved' ? 'green' : w.status === 'rejected' ? 'red' : 'amber'}
                    />
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {w.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleReview(w.id, 'approve')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#00A86B] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Approve
                        </button>
                        <button
                          onClick={() => handleReview(w.id, 'reject')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 cursor-pointer"
                        >
                          <XCircle className="h-3 w-3" /> Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
