import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CheckCircle2,
  MapPin,
  Video,
  FileText,
  Phone,
  Calendar,
  BedDouble,
  Building2,
  AlertCircle,
  Clock,
  History,
  Stethoscope,
} from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';
import PatientHistoryModal from '../../components/doctor/PatientHistoryModal';
import ServicePointsModal from '../../components/doctor/ServicePointsModal';
import { formatVisitDate, formatVisitTime } from '../../utils/dateTime';
import { getImageUrl } from '../../utils/image';

interface DoctorBooking {
  id: number;
  booking_number: string;
  patient_user_id?: number;
  patient_name: string;
  patient_code: string;
  patient_gender?: string | null;
  patient_phone?: string | null;
  patient_image?: string | null;
  image_url?: string | null;
  provider_user_id?: number;
  facility_name: string;
  visit_type: 'in-person' | 'telemedicine';
  scheduled_date: string;
  scheduled_start_time: string;
  patient_note?: string | null;
  status: string;
}

interface BookingDetail {
  consultation: null | {
    diagnosis: string;
    clinical_notes?: string | null;
    prescription?: string | null;
    treatment_plan: string;
    next_steps?: string | null;
  };
  services: Array<{
    id: number;
    service_name: string;
    department: string;
    service_status: string;
    unit_price: number;
    payment_status: string;
    payment_method?: string | null;
    results_json?: unknown;
    report_html?: string | null;
    dispense_notes?: string | null;
  }>;
  service_billing: { total: number };
}

export default function DoctorDashboardPage() {
  const [bookings, setBookings] = useState<DoctorBooking[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'all' | 'checked-in' | 'awaiting'>('all');
  const [hospitalFilter, setHospitalFilter] = useState<string>('all');

  // End Session / Care Notes Modal
  const [selected, setSelected] = useState<DoctorBooking | null>(null);
  const [historyTarget, setHistoryTarget] = useState<DoctorBooking | null>(null);
  const [bookingDetailsTarget, setBookingDetailsTarget] = useState<DoctorBooking | null>(null);
  const [bookingDetails, setBookingDetails] = useState<BookingDetail | null>(null);
  const [bookingDetailsLoading, setBookingDetailsLoading] = useState(false);
  const [bookingDetailsError, setBookingDetailsError] = useState('');
  const [servicePointsTarget, setServicePointsTarget] = useState<DoctorBooking | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [prescription, setPrescription] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [recommendAdmission, setRecommendAdmission] = useState(false);
  const [admissionReason, setAdmissionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [bRes, pRes] = await Promise.allSettled([
        api.get('/doctors/bookings?filter=active'),
        api.get('/doctors/profile'),
      ]);
      if (bRes.status === 'fulfilled' && bRes.value.data?.success) {
        setBookings(bRes.value.data.data || []);
      }
      if (pRes.status === 'fulfilled' && pRes.value.data?.success) {
        setProfile(pRes.value.data.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const openBookingDetails = async (booking: DoctorBooking) => {
    setBookingDetailsTarget(booking);
    setBookingDetails(null);
    setBookingDetailsError('');
    setBookingDetailsLoading(true);
    try {
      const response = await api.get(`/doctors/bookings/${booking.id}/details`);
      setBookingDetails(response.data?.data || null);
    } catch (error: any) {
      setBookingDetailsError(error.response?.data?.message || 'Unable to load booking details.');
    } finally {
      setBookingDetailsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const affiliations: any[] = profile?.affiliations || [];
  const activeAffiliations = affiliations.filter((a) => a.affiliation_status === 'active');
  const hasActiveAffiliation = activeAffiliations.length > 0;
  const isPendingAffiliation = !hasActiveAffiliation && profile?.affiliation_status === 'pending';
  const isDeclinedAffiliation = !hasActiveAffiliation && profile?.affiliation_status === 'declined';

  const AWAITING_STATUSES = new Set(['pending_hospital_review', 'pending_doctor_review']);

  const allActiveBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (b.status !== 'accepted' && !AWAITING_STATUSES.has(b.status)) return false;
      if (hospitalFilter !== 'all' && b.facility_name !== hospitalFilter) return false;
      return true;
    });
  }, [bookings, hospitalFilter]);

  const checkedIn = useMemo(
    () => allActiveBookings.filter((b) => b.status === 'accepted'),
    [allActiveBookings]
  );
  const awaitingCheckIn = useMemo(
    () => allActiveBookings.filter((b) => AWAITING_STATUSES.has(b.status)),
    [allActiveBookings]
  );

  const todayStr = new Date().toISOString().split('T')[0];
  const todayCount = useMemo(
    () => allActiveBookings.filter((b) => (b.scheduled_date || '').startsWith(todayStr)).length,
    [allActiveBookings, todayStr]
  );

  const nextUpPatient = checkedIn.length > 0 ? checkedIn[0] : null;

  const displayed = useMemo(() => {
    if (filterTab === 'checked-in') return checkedIn;
    if (filterTab === 'awaiting') return awaitingCheckIn;
    return allActiveBookings;
  }, [filterTab, allActiveBookings, checkedIn, awaitingCheckIn]);

  const openCompleteModal = (b: DoctorBooking) => {
    setSelected(b);
    setDiagnosis('');
    setTreatmentPlan('');
    setClinicalNotes('');
    setPrescription('');
    setFollowUpDate('');
    setRecommendAdmission(false);
    setAdmissionReason('');
    setModalError('');
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (!diagnosis.trim() || !treatmentPlan.trim()) {
      setModalError('Diagnosis and treatment plan are required to end the session.');
      return;
    }
    setModalError('');
    setSubmitting(true);
    try {
      const res = await api.post(`/doctors/bookings/${selected.id}/complete`, {
        diagnosis: diagnosis.trim(),
        treatmentPlan: treatmentPlan.trim(),
        clinicalNotes: clinicalNotes.trim() || undefined,
        prescription: prescription.trim() || undefined,
        followUpDate: followUpDate.trim() || undefined,
        recommendAdmission,
        admissionReason: recommendAdmission ? admissionReason.trim() || undefined : undefined,
      });
      if (res.data?.success) {
        setBannerMsg(
          recommendAdmission
            ? `Session ended for ${selected.patient_name} and admission recommendation sent to hospital.`
            : `Consultation completed and saved for ${selected.patient_name}.`
        );
        setSelected(null);
        fetchData();
      }
    } catch (err: any) {
      setModalError(err?.response?.data?.message || 'Could not complete consultation.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderAvatar = (item: DoctorBooking, sizeClass = 'h-10 w-10') => {
    const img = getImageUrl(item.patient_image || item.image_url);
    if (img) {
      return (
        <img
          src={img}
          alt={item.patient_name}
          className={`${sizeClass} rounded-full object-cover border border-slate-200 shrink-0`}
        />
      );
    }
    return (
      <div
        className={`flex ${sizeClass} items-center justify-center rounded-full bg-[#ECFDF5] text-sm font-extrabold text-[#00A86B] shrink-0`}
      >
        {(item.patient_name || 'P').charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title={profile?.full_name ? `Welcome, Dr. ${profile.full_name}` : 'Doctor Dashboard'}
        subtitle={
          profile?.specialty
            ? `${profile.specialty} · Patients checked in by hospital front desk`
            : 'Patients checked in by the hospital front desk are ready for consultation.'
        }
      />

      {bannerMsg && (
        <div className="mb-5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-[#065F46]">
          {bannerMsg}
        </div>
      )}

      {/* Affiliation Status Banner */}
      {(isPendingAffiliation || isDeclinedAffiliation) && (
        <div
          className={`mb-6 rounded-2xl border p-4 flex items-start gap-3 ${
            isPendingAffiliation
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-extrabold">
              {isPendingAffiliation
                ? 'Hospital Affiliation Pending Approval'
                : 'Hospital Affiliation Declined'}
            </p>
            <p className="mt-0.5">
              {isPendingAffiliation
                ? `Your affiliation request to ${profile?.facility_name || 'the hospital'} is awaiting approval.`
                : `Your affiliation request to ${profile?.facility_name || 'the hospital'} was declined. You can link another hospital from your Profile page.`}
            </p>
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Checked-In Queue"
          value={checkedIn.length}
          hint={checkedIn.length > 0 ? 'Ready for consultation' : 'None checked in yet'}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
          onClick={() => setFilterTab('checked-in')}
        />
        <StatCard
          label="Awaiting Front Desk"
          value={awaitingCheckIn.length}
          hint="Booked, not yet checked in"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
          onClick={() => setFilterTab('awaiting')}
        />
        <StatCard
          label="Today's Bookings"
          value={todayCount}
          hint="Scheduled for today"
          icon={<Calendar className="h-5 w-5" />}
          tone="sky"
          onClick={() => setFilterTab('all')}
        />
        <StatCard
          label="Affiliated Hospitals"
          value={activeAffiliations.length}
          hint="Active hospital links"
          icon={<Building2 className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      {/* Next Consultation Spotlight Hero Card */}
      {nextUpPatient && (
        <div className="mb-6 rounded-2xl border border-[#A7F3D0] bg-gradient-to-r from-[#ECFDF5] to-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A86B] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
              Next Consultation
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#065F46]">
              {nextUpPatient.visit_type === 'telemedicine' ? (
                <Video className="h-3.5 w-3.5 text-purple-600" />
              ) : (
                <MapPin className="h-3.5 w-3.5 text-[#00A86B]" />
              )}
              {nextUpPatient.visit_type === 'telemedicine' ? 'Video Visit' : 'In-Person Visit'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {renderAvatar(nextUpPatient, 'h-12 w-12')}
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {nextUpPatient.patient_name}
                </h2>
                <p className="text-xs text-slate-600">
                  {nextUpPatient.patient_code} · {nextUpPatient.facility_name} ·{' '}
                  {formatVisitDate(nextUpPatient.scheduled_date)} at{' '}
                  {formatVisitTime(nextUpPatient.scheduled_start_time)}
                </p>
                {nextUpPatient.patient_note && (
                  <p className="mt-1 text-xs text-slate-600 italic">
                    &ldquo;{nextUpPatient.patient_note}&rdquo;
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => setHistoryTarget(nextUpPatient)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <History className="h-4 w-4 text-[#00A86B]" />
                History
              </button>
              <button
                onClick={() => setServicePointsTarget(nextUpPatient)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#00A86B]/30 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-[#00A86B] hover:bg-emerald-100 cursor-pointer"
              >
                <Stethoscope className="h-4 w-4" />
                ServicePoints
              </button>
              <button
                onClick={() => openCompleteModal(nextUpPatient)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
              >
                <FileText className="h-4 w-4" />
                End Session &amp; Add Notes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs + Hospital Filter */}
      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: `All Bookings (${allActiveBookings.length})` },
              { key: 'checked-in', label: `Checked In (${checkedIn.length})` },
              { key: 'awaiting', label: `Awaiting Front Desk (${awaitingCheckIn.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setFilterTab(t.key)}
              className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                filterTab === t.key
                  ? 'bg-[#00A86B] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeAffiliations.length > 1 && (
          <select
            value={hospitalFilter}
            onChange={(e) => setHospitalFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-[#00A86B] focus:outline-none"
          >
            <option value="all">All Hospitals</option>
            {activeAffiliations.map((a) => (
              <option key={a.provider_user_id} value={a.facility_name}>
                {a.facility_name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : displayed.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="No bookings in this view"
          description="Patients who booked you—both awaiting front-desk check-in and already checked in—will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayed.map((item) => {
            const isCheckedIn = item.status === 'accepted';
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-400">#{item.booking_number}</span>
                    <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => setHistoryTarget(item)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5 text-[#00A86B]" />
                    History
                  </button>
                  <button
                    onClick={() => setServicePointsTarget(item)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#00A86B]/30 bg-emerald-50 px-3 py-2 text-xs font-bold text-[#00A86B] hover:bg-emerald-100 cursor-pointer"
                  >
                    <Stethoscope className="h-3.5 w-3.5" />
                    ServicePoints
                  </button>
                  <button
                    onClick={() => openBookingDetails(item)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Visit Details
                  </button>
                </div>

                {isCheckedIn ? (
                      <StatusBadge label="Checked in" tone="green" />
                    ) : (
                      <StatusBadge label="Awaiting front desk" tone="amber" />
                    )}
                  </div>

                  <div className="flex items-center justify-between mb-3 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {renderAvatar(item)}
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-slate-900 truncate">
                          {item.patient_name}
                        </h3>
                        <p className="text-xs text-slate-500 truncate">
                          {item.patient_code}
                          {item.patient_gender ? ` · ${item.patient_gender}` : ''} ·{' '}
                          {item.facility_name}
                        </p>
                      </div>
                    </div>
                    {item.patient_phone && (
                      <a
                        href={`tel:${item.patient_phone}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ECFDF5] text-[#00A86B] shrink-0"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 space-y-1 mb-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {formatVisitDate(item.scheduled_date)} at{' '}
                        {formatVisitTime(item.scheduled_start_time)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.visit_type === 'telemedicine' ? (
                        <Video className="h-3.5 w-3.5 text-purple-500" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-[#00A86B]" />
                      )}
                      <span className="capitalize">{item.visit_type}</span>
                    </div>
                  </div>

                  {item.patient_note && (
                    <p className="text-xs text-slate-500 mb-3">Patient note: {item.patient_note}</p>
                  )}
                </div>

                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => setHistoryTarget(item)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5 text-[#00A86B]" />
                    History
                  </button>
                  <button
                    onClick={() => setServicePointsTarget(item)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#00A86B]/30 bg-emerald-50 px-3 py-2 text-xs font-bold text-[#00A86B] hover:bg-emerald-100 cursor-pointer"
                  >
                    <Stethoscope className="h-3.5 w-3.5" />
                    ServicePoints
                  </button>
                </div>

                {isCheckedIn ? (
                  <button
                    onClick={() => openCompleteModal(item)}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
                  >
                    <FileText className="h-4 w-4" />
                    End Session &amp; Add Notes
                  </button>
                ) : (
                  <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-center text-[11px] font-semibold text-amber-800">
                    Waiting for hospital front desk to check in this patient
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Complete Consultation / Recommend Admission Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`End Session — ${selected?.patient_name || ''}`}
        subtitle="Record diagnosis, treatment plan, and optionally recommend hospital admission."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleComplete} className="space-y-4">
          {modalError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {modalError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Diagnosis *</label>
            <input
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              required
              placeholder="Primary clinical diagnosis"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Treatment Plan / Next Steps *
            </label>
            <textarea
              rows={3}
              value={treatmentPlan}
              onChange={(e) => setTreatmentPlan(e.target.value)}
              required
              placeholder="Care instructions for the patient"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Prescription</label>
              <textarea
                rows={2}
                value={prescription}
                onChange={(e) => setPrescription(e.target.value)}
                placeholder="Medications & dosage"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Follow-up Date (YYYY-MM-DD)
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Clinical Notes</label>
            <textarea
              rows={2}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Additional observations"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          {/* Recommend Admission Toggle */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
            <label className="flex items-center gap-2.5 text-xs font-bold text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={recommendAdmission}
                onChange={(e) => setRecommendAdmission(e.target.checked)}
                className="accent-amber-600 h-4 w-4"
              />
              <BedDouble className="h-4 w-4 text-amber-600" />
              Recommend Patient for Hospital Admission
            </label>
            {recommendAdmission && (
              <input
                value={admissionReason}
                onChange={(e) => setAdmissionReason(e.target.value)}
                placeholder="Reason for admission (sent to hospital admin)"
                className="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs focus:border-amber-500 focus:outline-none"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Save Notes & End Session'}
          </button>
        </form>
      </Modal>

      <PatientHistoryModal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        patientUserId={historyTarget?.patient_user_id ?? null}
        patientName={historyTarget?.patient_name ?? ''}
      />

      <Modal
        open={Boolean(bookingDetailsTarget)}
        onClose={() => { setBookingDetailsTarget(null); setBookingDetails(null); setBookingDetailsError(''); }}
        title={`Booking Details — ${bookingDetailsTarget?.patient_name || ''}`}
        subtitle={`Booking #${bookingDetailsTarget?.booking_number || ''}`}
        maxWidth="max-w-3xl"
      >
        {bookingDetailsLoading ? (
          <div className="py-8 text-center text-sm text-slate-500">Loading consultation and service records...</div>
        ) : bookingDetailsError ? (
          <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{bookingDetailsError}</div>
        ) : bookingDetails ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto text-sm">
            {bookingDetails.consultation ? (
              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-2 font-bold text-slate-900">Consultation Notes</h3>
                <p><strong>Diagnosis:</strong> {bookingDetails.consultation.diagnosis}</p>
                {bookingDetails.consultation.clinical_notes ? <p className="mt-2"><strong>Clinical notes:</strong> {bookingDetails.consultation.clinical_notes}</p> : null}
                {bookingDetails.consultation.treatment_plan ? <p className="mt-2"><strong>Treatment plan:</strong> {bookingDetails.consultation.treatment_plan}</p> : null}
                {bookingDetails.consultation.prescription ? <p className="mt-2"><strong>Prescription:</strong> {bookingDetails.consultation.prescription}</p> : null}
                {bookingDetails.consultation.next_steps ? <p className="mt-2"><strong>Next steps:</strong> {bookingDetails.consultation.next_steps}</p> : null}
              </section>
            ) : <p className="rounded-xl bg-slate-50 p-4 text-slate-600">Consultation notes have not been entered for this booking.</p>}
            <section className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Requested Services & Reports</h3>
                <span className="font-bold text-emerald-700">Total ₦{Number(bookingDetails.service_billing?.total || 0).toLocaleString()}</span>
              </div>
              {bookingDetails.services.length === 0 ? <p className="text-slate-500">No services were requested.</p> : (
                <div className="space-y-3">
                  {bookingDetails.services.map((service) => (
                    <div key={service.id} className="rounded-lg bg-slate-50 p-3">
                      <div className="flex flex-wrap justify-between gap-2">
                        <strong>{service.service_name} · {service.department}</strong>
                        <span>₦{Number(service.unit_price || 0).toLocaleString()} · {service.payment_status === 'paid' ? `Paid ${service.payment_method || ''}` : service.payment_status.replace(/_/g, ' ')}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">Status: {service.service_status.replace(/_/g, ' ')}</p>
                      {service.results_json ? <p className="mt-2 whitespace-pre-wrap text-xs"><strong>Lab result:</strong> {typeof service.results_json === 'string' ? service.results_json : JSON.stringify(service.results_json)}</p> : null}
                      {service.report_html ? <p className="mt-2 whitespace-pre-wrap text-xs"><strong>Radiology report:</strong> {service.report_html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim()}</p> : null}
                      {service.dispense_notes ? <p className="mt-2 text-xs"><strong>Dispensing notes:</strong> {service.dispense_notes}</p> : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </Modal>

      <ServicePointsModal
        open={Boolean(servicePointsTarget)}
        onClose={() => setServicePointsTarget(null)}
        bookingId={servicePointsTarget?.id ?? null}
        patientUserId={servicePointsTarget?.patient_user_id ?? null}
        providerUserId={servicePointsTarget?.provider_user_id ?? null}
        patientName={servicePointsTarget?.patient_name ?? ''}
      />
    </div>
  );
}
