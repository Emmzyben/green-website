import React, { useEffect, useState, useCallback } from 'react';
import { Wallet, ArrowDownCircle, ArrowUpCircle, Landmark, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, StatusBadge } from '../../components/ui/UiPrimitives';

export default function WalletPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fundAmount, setFundAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const fetchWallet = useCallback(async () => {
    try {
      const res = await api.get('/wallet');
      if (res.data?.success) {
        const d = res.data.data;
        setData(d);
        if (d.withdrawal_account) {
          setBankName(d.withdrawal_account.bank_name || '');
          setAccountNumber(d.withdrawal_account.account_number || '');
          setAccountName(d.withdrawal_account.account_name || '');
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWallet();
  }, [fetchWallet]);

  const handleFund = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/wallet/fund', { amount: Number(fundAmount) });
      setFundAmount('');
      setMsg('Wallet funded successfully.');
      fetchWallet();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Failed to fund wallet.');
    }
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.put('/wallet/bank-account', {
        bank_name: bankName,
        account_number: accountNumber,
        account_name: accountName,
      });
      setMsg('Withdrawal bank account saved.');
      fetchWallet();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Failed to save bank account.');
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/wallet/withdraw', { amount: Number(withdrawAmount) });
      setWithdrawAmount('');
      setMsg('Withdrawal request submitted for admin approval.');
      fetchWallet();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Failed to request withdrawal.');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Wallet & Payouts" subtitle="Manage your balance, withdrawal bank account, and payouts." />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard label="Available Balance" value={`₦${Number(data?.balance || 0).toLocaleString()}`} icon={<Wallet className="h-5 w-5" />} tone="green" />
        <StatCard label="Pending / Held" value={`₦${Number(data?.pending_balance || 0).toLocaleString()}`} icon={<ArrowDownCircle className="h-5 w-5" />} tone="amber" />
        <StatCard label="Total Earned" value={`₦${Number(data?.total_earned || 0).toLocaleString()}`} icon={<ArrowDownCircle className="h-5 w-5" />} tone="sky" />
        <StatCard label="Total Withdrawn" value={`₦${Number(data?.total_withdrawn || 0).toLocaleString()}`} icon={<ArrowUpCircle className="h-5 w-5" />} tone="slate" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {data?.can_fund && (
          <form onSubmit={handleFund} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
            <h3 className="text-sm font-extrabold text-slate-900">Fund Wallet</h3>
            <input
              type="number"
              min={100}
              required
              placeholder="Amount (₦)"
              value={fundAmount}
              onChange={(e) => setFundAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
            />
            <button type="submit" className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer">
              Add Funds
            </button>
          </form>
        )}

        {data?.can_withdraw && (
          <>
            <form onSubmit={handleSaveBank} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Landmark className="h-4 w-4 text-[#00A86B]" /> Withdrawal Bank Account
              </h3>
              <input
                type="text"
                required
                placeholder="Bank Name (e.g. GTBank)"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Account Number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Account Name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              <button type="submit" className="w-full rounded-xl border border-[#00A86B] bg-[#ECFDF5] px-4 py-2 text-xs font-bold text-[#00A86B] hover:bg-[#D1FAE5] cursor-pointer">
                Save Bank Account
              </button>
            </form>

            <form onSubmit={handleWithdraw} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
              <h3 className="text-sm font-extrabold text-slate-900">Request Withdrawal</h3>
              <input
                type="number"
                min={100}
                required
                placeholder="Amount to withdraw (₦)"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              <button type="submit" className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer">
                Submit Withdrawal Request
              </button>
            </form>
          </>
        )}
      </div>

      {/* Transactions */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-extrabold text-slate-900">
          Recent Transactions
        </div>
        {!data?.transactions?.length ? (
          <div className="p-6 text-center text-xs text-slate-500">No transactions yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.transactions.map((tx: any) => (
                <tr key={tx.id}>
                  <td className="px-4 py-3">{new Date(tx.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3"><StatusBadge label={tx.type} tone={tx.type === 'withdrawal' ? 'amber' : 'green'} /></td>
                  <td className="px-4 py-3">{tx.description}</td>
                  <td className="px-4 py-3 font-bold">₦{Number(tx.amount).toLocaleString()}</td>
                  <td className="px-4 py-3">₦{Number(tx.balance_after).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
