import React, { useEffect, useState, useCallback } from 'react';
import { Wallet, ArrowDownCircle, ArrowUpCircle, Landmark, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, StatusBadge } from '../../components/ui/UiPrimitives';

const PENDING_FUNDING_REFERENCE_KEY = 'green-wallet-pending-funding';

export default function WalletPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fundAmount, setFundAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [banks, setBanks] = useState<{ code: string; name: string }[]>([]);
  const [bankSearch, setBankSearch] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountStatus, setAccountStatus] = useState<'idle' | 'checking' | 'verified' | 'failed'>('idle');
  const [accountStatusMessage, setAccountStatusMessage] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [funding, setFunding] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [withdrawalQuote, setWithdrawalQuote] = useState<{
    gross_amount: number;
    transfer_fee: number;
    transfer_amount: number;
  } | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const filteredBanks = banks.filter((bank) =>
    `${bank.name} ${bank.code}`.toLowerCase().includes(bankSearch.trim().toLowerCase())
  );

  const fetchWallet = useCallback(async () => {
    try {
      const res = await api.get('/wallet');
      if (res.data?.success) {
        const d = res.data.data;
        setData(d);
        if (d.withdrawal_account) {
          setBankCode(d.withdrawal_account.bank_code || '');
          setAccountNumber(d.withdrawal_account.account_number || '');
          setAccountName(d.withdrawal_account.account_name || '');
        }
        return d;
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!data?.can_withdraw) return;
    api.get('/wallet/bank-account/banks')
      .then((response) => setBanks(response.data?.data || []))
      .catch((error: any) => setErr(error?.response?.data?.message || 'Could not load supported banks.'));
  }, [data?.can_withdraw]);

  useEffect(() => {
    if (!data?.can_withdraw || !bankCode || !/^\d{10}$/.test(accountNumber)) {
      setAccountName('');
      setAccountStatus('idle');
      setAccountStatusMessage('');
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setAccountStatus('checking');
      setAccountStatusMessage('Verifying account details…');
      try {
        const response = await api.post('/wallet/bank-account/resolve', {
          bank_code: bankCode,
          account_number: accountNumber,
        });
        if (!active) return;
        setAccountName(response.data?.data?.account_name || '');
        setAccountStatus('verified');
        setAccountStatusMessage('Bank account verified.');
      } catch (error: any) {
        if (!active) return;
        setAccountName('');
        setAccountStatus('failed');
        setAccountStatusMessage(error?.response?.data?.message || 'Could not verify this account.');
      }
    }, 400);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [accountNumber, bankCode, data?.can_withdraw]);

  useEffect(() => {
    const amount = Number(withdrawAmount);
    if (!data?.can_withdraw || !withdrawAmount || !Number.isFinite(amount) || amount < 100) {
      setWithdrawalQuote(null);
      setQuoteError('');
      setQuoteLoading(false);
      return;
    }

    let active = true;
    setWithdrawalQuote(null);
    setQuoteError('');
    const timer = window.setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const response = await api.post('/wallet/withdraw/quote', { amount });
        if (active) setWithdrawalQuote(response.data?.data || null);
      } catch (error: any) {
        if (active) {
          setWithdrawalQuote(null);
          setQuoteError(error?.response?.data?.message || 'Could not calculate the transfer fee.');
        }
      } finally {
        if (active) setQuoteLoading(false);
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [data?.can_withdraw, withdrawAmount]);

  useEffect(() => {
    let cancelled = false;
    const refreshAfterFunding = async () => {
      const callbackReference = new URLSearchParams(window.location.search).get('reference')
        || new URLSearchParams(window.location.search).get('tx_ref');
      const reference = sessionStorage.getItem(PENDING_FUNDING_REFERENCE_KEY) || callbackReference;
      if (!reference) {
        await fetchWallet();
        return;
      }
      sessionStorage.setItem(PENDING_FUNDING_REFERENCE_KEY, reference);

      const initialWallet = await fetchWallet();
      if (!initialWallet?.can_fund) {
        sessionStorage.removeItem(PENDING_FUNDING_REFERENCE_KEY);
        return;
      }

      for (let attempt = 0; attempt < 10; attempt += 1) {
        if (cancelled) return;
        const wallet = attempt === 0 ? initialWallet : await fetchWallet();
        const funding = wallet?.transactions?.find(
          (item: { reference: string; type: string; status: string }) =>
            item.reference === reference && item.type === 'funding'
        );
        if (!funding) {
          sessionStorage.removeItem(PENDING_FUNDING_REFERENCE_KEY);
          return;
        }
        if (funding.status !== 'pending') {
          sessionStorage.removeItem(PENDING_FUNDING_REFERENCE_KEY);
          if (funding.status === 'completed') {
            setMsg('Payment confirmed. Your balance has been updated.');
          } else {
            setErr(`Payment status: ${funding.status}. Check the wallet history below.`);
          }
          return;
        }
        if (attempt < 9) {
          await new Promise((resolve) => window.setTimeout(resolve, 2000));
        }
      }

      if (!cancelled) {
        setMsg('Payment is still processing. Your wallet will refresh when Flutterwave confirms it.');
      }
    };

    refreshAfterFunding().catch((error: any) => {
      if (!cancelled) setErr(error?.response?.data?.message || 'Could not refresh wallet balance.');
    });
    return () => {
      cancelled = true;
    };
  }, [fetchWallet]);

  const handleFund = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      setFunding(true);
      const response = await api.post('/wallet/fund/initialize', {
        amount: Number(fundAmount),
        platform: 'web',
      });
      const reference = response.data?.data?.reference;
      if (!reference || !response.data?.data?.checkout_url) {
        throw new Error('Flutterwave did not return checkout details.');
      }
      sessionStorage.setItem(PENDING_FUNDING_REFERENCE_KEY, reference);
      window.location.assign(response.data.data.checkout_url);
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Failed to fund wallet.');
      setFunding(false);
    }
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (accountStatus !== 'verified') {
      setErr('Verify the selected bank account before saving it.');
      return;
    }
    try {
      await api.put('/wallet/bank-account', {
        bank_code: bankCode,
        account_number: accountNumber,
      });
      setMsg('Verified withdrawal bank account saved.');
      fetchWallet();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Failed to save bank account.');
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    const amountCents = Math.round(Number(withdrawAmount) * 100);
    if (
      !withdrawalQuote ||
      Math.round(Number(withdrawalQuote.gross_amount) * 100) !== amountCents
    ) {
      setErr('Wait for the current withdrawal fee quote before submitting.');
      return;
    }
    try {
      setWithdrawing(true);
      const response = await api.post('/wallet/withdraw', {
        amount: Number(withdrawAmount),
        expected_transfer_fee: withdrawalQuote.transfer_fee,
      });
      const payout = response.data?.data;
      setWithdrawAmount('');
      setWithdrawalQuote(null);
      setMsg(
        `Withdrawal request submitted. Transfer fee: ₦${Number(payout?.transfer_fee || 0).toLocaleString()} · Bank payout: ₦${Number(payout?.transfer_amount || 0).toLocaleString()}.`
      );
      fetchWallet();
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'Failed to request withdrawal.');
      if (e?.response?.data?.data) setWithdrawalQuote(e.response.data.data);
    } finally {
      setWithdrawing(false);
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
              min={data?.funding_limits?.minimum || 100}
              max={data?.funding_limits?.maximum || 1000000}
              required
              placeholder="Amount (₦)"
              value={fundAmount}
              onChange={(e) => setFundAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
            />
            <p className="text-[11px] text-slate-500">
              Minimum ₦{Number(data?.funding_limits?.minimum || 100).toLocaleString()} · Maximum ₦{Number(data?.funding_limits?.maximum || 1000000).toLocaleString()}
            </p>
            <button type="submit" disabled={funding} className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] disabled:opacity-50 cursor-pointer">
              {funding ? 'Opening secure checkout…' : 'Continue to Flutterwave'}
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
                type="search"
                placeholder="Search banks"
                value={bankSearch}
                onChange={(e) => setBankSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              <select
                required
                value={bankCode}
                onChange={(e) => {
                  setBankCode(e.target.value);
                  setAccountStatus('idle');
                  setAccountName('');
                }}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              >
                <option value="">Select bank</option>
                {filteredBanks.map((bank) => (
                  <option key={bank.code} value={bank.code}>{bank.name}</option>
                ))}
              </select>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit account number"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setAccountStatus('idle');
                  setAccountName('');
                }}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Verified account name"
                value={accountName}
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs"
              />
              {accountStatusMessage && (
                <p className={`text-[11px] ${accountStatus === 'failed' ? 'text-red-600' : 'text-slate-500'}`}>
                  {accountStatusMessage}
                </p>
              )}
              <button type="submit" disabled={accountStatus !== 'verified'} className="w-full rounded-xl border border-[#00A86B] bg-[#ECFDF5] px-4 py-2 text-xs font-bold text-[#00A86B] hover:bg-[#D1FAE5] disabled:opacity-50 cursor-pointer">
                Save Bank Account
              </button>
            </form>

            <form onSubmit={handleWithdraw} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
              <h3 className="text-sm font-extrabold text-slate-900">Request Withdrawal</h3>
              <input
                type="number"
                min={100}
                step="0.01"
                required
                placeholder="Amount to withdraw (₦)"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
              />
              {quoteLoading && <p className="text-[11px] text-slate-500">Checking Flutterwave transfer fee…</p>}
              {quoteError && <p className="text-[11px] text-red-600">{quoteError}</p>}
              {withdrawalQuote && (
                <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                  <p className="flex justify-between"><span>Wallet amount</span><strong>₦{Number(withdrawalQuote.gross_amount).toLocaleString()}</strong></p>
                  <p className="flex justify-between"><span>Transfer fee</span><strong>− ₦{Number(withdrawalQuote.transfer_fee).toLocaleString()}</strong></p>
                  <p className="flex justify-between border-t border-slate-200 pt-1 text-slate-900"><span>You receive</span><strong>₦{Number(withdrawalQuote.transfer_amount).toLocaleString()}</strong></p>
                </div>
              )}
              <button type="submit" disabled={withdrawing || quoteLoading || !withdrawalQuote} className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer">
                {withdrawing ? 'Submitting…' : 'Submit Withdrawal Request'}
              </button>
            </form>
          </>
        )}
      </div>

      {/* Transactions */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-extrabold text-slate-900">
          Wallet History
        </div>
        {!data?.transactions?.length ? (
          <div className="p-6 text-center text-xs text-slate-500">No transactions yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Balance After</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.transactions.map((tx: any) => (
                <tr key={tx.id}>
                  <td className="px-4 py-3">{new Date(tx.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3"><StatusBadge label={tx.type === 'fund' || tx.type === 'funding' ? 'Funding' : tx.type} tone={tx.type === 'withdrawal' ? 'amber' : 'green'} /></td>
                  <td className="px-4 py-3 font-mono text-[11px]">{tx.reference || '—'}</td>
                  <td className="px-4 py-3">{tx.description}</td>
                  <td className="px-4 py-3 font-bold">
                    {['payment', 'withdrawal', 'platform_fee', 'booking_hold', 'earning_reversal'].includes(tx.type) ? '-' : '+'}
                    ₦{Number(tx.amount).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">{tx.status === 'pending' || tx.status === 'failed' || tx.status === 'review' ? '—' : `₦${Number(tx.balance_after).toLocaleString()}`}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={tx.status === 'completed' ? 'Successful' : tx.status === 'review' ? 'Needs review' : tx.status || 'Completed'}
                      tone={tx.status === 'completed' ? 'green' : tx.status === 'failed' || tx.status === 'review' ? 'red' : 'amber'}
                    />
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
