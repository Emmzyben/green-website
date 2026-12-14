import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  Phone,
  Stethoscope,
  Calendar,
  CalendarCheck,
  BedDouble,
} from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState } from '../../components/ui/UiPrimitives';
import { formatVisitDate, formatVisitTime } from '../../utils/dateTime';

interface ProviderBooking {
  id: number;
  booking_number: string;
  patient_name: string;
  patient_code?: string | null;
  patient_phone?: string | null;
  doctor_name: string;
  specialty?: string | null;
  visit_type: 'in-person' | 'telemedicine';
  scheduled_date: string;
  scheduled_start_time: string;
  patient_note?: string | null;
  status: string;
  booking_fee: number;
  payment_method: 'wallet' | 'cash';
  payment_status: string;
  cash_receipt_reference?: string | null;
  cash_doctor_amount?: number | null;
  cash_platform_amount?: number | null;
  recommend_admission?: number | boolean | null;
}

type TabKey = 'pending' | 'accepted' | 'past';
const PENDING_SET = new Set(['pending_hospital_review', 'pending_doctor_review']);
const PAST_SET = new Set(['completed', 'declined', 'cancelled', 'no_show']);

export default function FrontDeskBookingsPage() {
  const [bookings, setBookings] = useState<ProviderBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>('pending');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [checkInBooking, setCheckInBooking] = useState<ProviderBooking | null>(null);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otp, setOtp] = useState('');
  const [cashReceived, setCashReceived] = useState(false);
  const [cashReceiptReference, setCashReceiptReference] = useState('');

  const fetchBookings = useCallback(async () => {
    try {
      const res = await api.get('/providers/bookings');
      if (res.data?.success) setBookings(res.data.data || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleAccept = async (b: ProviderBooking) => {
    setCheckInBooking(b);
    setOtpRequested(false);
    setOtp('');
    setCashReceived(false);
    setCashReceiptReference('');
  };

  const requestCheckInOtp = async () => {
    if (!checkInBooking) return;
    if (checkInBooking.payment_method === 'cash' && !cashReceived) {
      setFeedback({ type: 'err', text: 'Confirm cash was received before requesting the patient OTP.' });
      return;
    }
    setBusyId(checkInBooking.id);
    setFeedback(null);
    try {
      await api.post(`/providers/bookings/${checkInBooking.id}/check-in-otp`, {
        cashReceived,
        cashReceiptReference: cashReceiptReference.trim() || undefined,
      });
      setOtpRequested(true);
      setFeedback({ type: 'ok', text: 'OTP sent. Ask the patient to share the code they received in-app, email, or push notification.' });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.response?.data?.message || 'Could not send check-in OTP.' });
    } finally {
      setBusyId(null);
    }
  };

  const verifyCheckInOtp = async () => {
    if (!checkInBooking) return;
    setBusyId(checkInBooking.id);
    setFeedback(null);
    try {
      await api.post(`/providers/bookings/${checkInBooking.id}/check-in-verify`, { otp: otp.trim() });
      setFeedback({ type: 'ok', text: `${checkInBooking.patient_name} checked in and directed to Dr. ${checkInBooking.doctor_name}'s office.` });
      setCheckInBooking(null);
      fetchBookings();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.response?.data?.message || 'Could not verify patient OTP.' });
    } finally {
      setBusyId(null);
    }
  };

  const settleCashShares = async (b: ProviderBooking) => {
    if (!window.confirm('Deduct the doctor and platform shares from the hospital wallet?')) return;
    setBusyId(b.id);
    setFeedback(null);
    try {
      await api.post(`/providers/bookings/${b.id}/cash-settlement`);
      setFeedback({ type: 'ok', text: 'Doctor and platform cash shares settled.' });
      fetchBookings();
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.response?.data?.message || 'Could not settle cash shares.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async (b: ProviderBooking) => {
    if (!window.confirm(`Decline booking #${b.booking_number} for ${b.patient_name}?`)) return;
    setBusyId(b.id);
    setFeedback(null);
    try {
      const res = await api.post(`/providers/bookings/${b.id}/decline`);
      if (res.data?.success) {
        setFeedback({ type: 'ok', text: `Booking #${b.booking_number} declined.` });
        fetchBookings();
      }
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.response?.data?.message || 'Could not decline booking.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(() => {
    let pending = 0;
    let accepted = 0;
    let past = 0;
    for (const b of bookings) {
      if (PENDING_SET.has(b.status)) pending++;
      else if (b.status === 'accepted') accepted++;
      else if (PAST_SET.has(b.status)) past++;
    }
    return { pending, accepted, past };
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (tab === 'pending' && !PENDING_SET.has(b.status)) return false;
      if (tab === 'accepted' && b.status !== 'accepted') return false;
      if (tab === 'past' && !PAST_SET.has(b.status)) return false;
      if (!q) return true;
      return (
        (b.patient_name || '').toLowerCase().includes(q) ||
        (b.patient_code || '').toLowerCase().includes(q) ||
        (b.booking_number || '').toLowerCase().includes(q) ||
        (b.doctor_name || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, tab, search]);

  return (
    <div>
      <PageHeader
        title="Front Desk Bookings"
        subtitle="Verify arriving patients, accept their booking, and direct them to the doctor's office."
      />

      {feedback && (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {(
            [
              { key: 'pending', label: `Awaiting Check-In (${counts.pending})` },
              { key: 'accepted', label: `With Doctor (${counts.accepted})` },
              { key: 'past', label: `Past (${counts.past})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                tab === t.key
                  ? 'bg-[#00A86B] text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, code, booking #, doctor..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:border-[#00A86B] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="h-6 w-6" />}
          title={
            tab === 'pending'
              ? 'No patients waiting at reception'
              : tab === 'accepted'
                ? 'No patients currently with a doctor'
                : 'No past bookings'
          }
          description="Incoming patient appointments will appear here for front-desk check-in."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((b) => {
            const isPending = PENDING_SET.has(b.status);
            const isBusy = busyId === b.id;

            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-400">#{b.booking_number}</span>
                    {isPending ? (
                      <StatusBadge label="Awaiting check-in" tone="amber" />
                    ) : b.status === 'accepted' ? (
                      <StatusBadge label="With doctor" tone="sky" />
                    ) : b.status === 'completed' ? (
                      <StatusBadge label="Completed" tone="green" />
                    ) : (
                      <StatusBadge label={b.status} tone="slate" />
                    )}
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">{b.patient_name}</h3>
                      <p className="text-xs text-slate-500">
                        {b.patient_code ? `${b.patient_code} · ` : ''}
                        {b.visit_type === 'telemedicine' ? 'Telemedicine' : 'In-person visit'}
                      </p>
                    </div>
                    {b.patient_phone && (
                      <a
                        href={`tel:${b.patient_phone}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ECFDF5] text-[#00A86B] hover:bg-[#D1FAE5]"
                        title={b.patient_phone}
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 space-y-1.5 text-xs text-slate-700 mb-3">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-semibold">
                        Dr. {b.doctor_name}
                        {b.specialty ? ` · ${b.specialty}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">₦</span>
                      <span>₦{Number(b.booking_fee || 0).toLocaleString()} · {b.payment_method === 'wallet' ? 'Wallet' : 'Cash'} · {b.payment_status.replace(/_/g, ' ')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {formatVisitDate(b.scheduled_date)} at{' '}
                        {formatVisitTime(b.scheduled_start_time)}
                      </span>
                    </div>
                  </div>

                  {b.patient_note && (
                    <p className="text-xs text-slate-500 mb-3">Note: {b.patient_note}</p>
                  )}

                  {b.recommend_admission ? (
                    <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                      <BedDouble className="h-3.5 w-3.5" />
                      Doctor recommended admission
                    </div>
                  ) : null}
                </div>

                {isPending && (
                  <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => handleDecline(b)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-100 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      Decline
                    </button>
                    <button
                      onClick={() => handleAccept(b)}
                      disabled={isBusy}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {isBusy ? 'Loading...' : 'Verify Patient & Check In'}
                    </button>
                  </div>
                )}
                {b.payment_status === 'cash_settlement_due' && b.status === 'accepted' && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="mb-2 text-[11px] text-slate-500">
                      Receipt {b.cash_receipt_reference || 'recorded'} · Due ₦{(Number(b.cash_doctor_amount || 0) + Number(b.cash_platform_amount || 0)).toLocaleString()}
                    </p>
                    <button
                      onClick={() => settleCashShares(b)}
                      disabled={isBusy}
                      className="w-full rounded-xl bg-sky-50 px-4 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusy ? 'Settling...' : 'Settle doctor & platform shares'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {checkInBooking && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Verify patient check-in</h2>
            <p className="mt-2 text-sm text-slate-600">
              {checkInBooking.patient_name} · ₦{Number(checkInBooking.booking_fee || 0).toLocaleString()} · {checkInBooking.payment_method === 'wallet' ? 'Wallet payment held' : 'Cash payment'}
            </p>
            {checkInBooking.payment_method === 'cash' && (
              <div className="mt-4 space-y-3">
                <label className="flex items-start gap-2 text-sm font-medium text-slate-700">
                  <input type="checkbox" checked={cashReceived} onChange={(event) => setCashReceived(event.target.checked)} />
                  I confirm the patient paid cash at the front desk
                </label>
                <input
                  value={cashReceiptReference}
                  onChange={(event) => setCashReceiptReference(event.target.value)}
                  placeholder="Cash receipt reference (optional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            )}
            {otpRequested && (
              <div className="mt-4">
                <p className="text-xs text-slate-500">Enter the code the patient received. Do not approve unless the patient is present.</p>
                <input
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-3 text-center text-lg tracking-[0.4em]"
                />
              </div>
            )}
            <div className="mt-5 flex gap-2">
              <button onClick={() => setCheckInBooking(null)} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Close</button>
              {!otpRequested ? (
                <button
                  onClick={requestCheckInOtp}
                  disabled={busyId === checkInBooking.id || (checkInBooking.payment_method === 'cash' && !cashReceived)}
                  className="flex-1 rounded-xl bg-[#00A86B] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {busyId === checkInBooking.id ? 'Sending...' : 'Send patient OTP'}
                </button>
              ) : (
                <button
                  onClick={verifyCheckInOtp}
                  disabled={otp.length !== 6 || busyId === checkInBooking.id}
                  className="flex-1 rounded-xl bg-[#00A86B] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                  {busyId === checkInBooking.id ? 'Verifying...' : 'Verify & approve'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
