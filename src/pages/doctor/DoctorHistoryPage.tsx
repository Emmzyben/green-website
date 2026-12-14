import React, { useEffect, useState, useMemo } from 'react';
import { History, Search, FileText, Video, MapPin, Calendar } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';
import { formatVisitDate, formatVisitTime, formatFullDate, formatShortDate } from '../../utils/dateTime';
import { getImageUrl } from '../../utils/image';

const STATUS_FILTERS = ['All', 'Completed', 'Declined', 'Cancelled'] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

export default function DoctorHistoryPage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => {
    api
      .get('/doctors/bookings?filter=former')
      .then((res) => {
        if (res.data?.success) setRecords(res.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const completedCount = useMemo(
    () => records.filter((r) => r.status === 'completed').length,
    [records]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchesStatus =
        statusFilter === 'All' ||
        String(r.status || '').toLowerCase() === statusFilter.toLowerCase();
      const matchesSearch =
        !q ||
        (r.patient_name || '').toLowerCase().includes(q) ||
        (r.booking_number || '').toLowerCase().includes(q) ||
        (r.patient_code || '').toLowerCase().includes(q) ||
        (r.diagnosis || '').toLowerCase().includes(q) ||
        (r.facility_name || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [records, statusFilter, search]);

  const renderAvatar = (item: any, sizeClass = 'h-9 w-9') => {
    const img = getImageUrl(item?.patient_image || item?.image_url);
    if (img) {
      return (
        <img
          src={img}
          alt={item?.patient_name || 'Patient'}
          className={`${sizeClass} rounded-full object-cover border border-slate-200 shrink-0`}
        />
      );
    }
    return (
      <div
        className={`flex ${sizeClass} items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-extrabold text-[#00A86B] shrink-0`}
      >
        {(item?.patient_name || 'P').charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title="Past Appointments"
        subtitle="View past visits, diagnoses, prescriptions, and follow-up instructions."
        action={
          <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#065F46]">
            {completedCount} Completed
          </span>
        }
      />

      {/* Search + Status Filter Chips */}
      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f;
            const count =
              f === 'All'
                ? records.length
                : records.filter((r) => String(r.status || '').toLowerCase() === f.toLowerCase())
                    .length;
            return (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                  active
                    ? 'bg-[#00A86B] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, ID, booking #, diagnosis..."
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
          icon={<History className="h-6 w-6" />}
          title="No Past Appointments Found"
          description={
            search
              ? 'No past appointments match your search.'
              : 'Completed, cancelled, and declined appointments will appear here.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Patient</th>
                <th className="px-5 py-3.5">Visit &amp; Hospital</th>
                <th className="px-5 py-3.5">Date &amp; Time</th>
                <th className="px-5 py-3.5">Diagnosis</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Clinical Record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => {
                const hasRecord =
                  r.status === 'completed' &&
                  (Boolean(r.diagnosis) || Boolean(r.treatment_plan) || Boolean(r.clinical_notes));
                const isTele = r.visit_type === 'telemedicine';
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {renderAvatar(r)}
                        <div>
                          <p className="font-bold text-slate-900">{r.patient_name}</p>
                          <p className="text-[11px] text-slate-500">
                            #{r.booking_number}
                            {r.patient_code ? ` · ${r.patient_code}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-semibold text-slate-800">{r.facility_name}</p>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        {isTele ? (
                          <Video className="h-3 w-3 text-purple-600" />
                        ) : (
                          <MapPin className="h-3 w-3 text-[#00A86B]" />
                        )}
                        {isTele ? 'Video Visit' : 'In-Person Visit'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {formatVisitDate(r.scheduled_date)} · {formatVisitTime(r.scheduled_start_time)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 max-w-xs truncate">
                      {r.diagnosis || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        label={r.status}
                        tone={
                          r.status === 'completed'
                            ? 'green'
                            : r.status === 'declined'
                              ? 'red'
                              : 'slate'
                        }
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {hasRecord ? (
                        <button
                          onClick={() => setSelected(r)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" /> View Record
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Full Clinical Record Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Visit Notes & Clinical Record"
        subtitle={
          selected
            ? `${selected.patient_name} · Patient #${selected.patient_code || '—'}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-4 text-xs text-slate-700">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              {renderAvatar(selected, 'h-11 w-11')}
              <div className="flex-1">
                <p className="font-extrabold text-slate-900">
                  Booking #{selected.booking_number}
                </p>
                <p className="text-slate-600 mt-0.5">{selected.facility_name}</p>
                <p className="text-slate-500 mt-0.5 flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-[#00A86B]" />
                  {formatFullDate(selected.scheduled_date)} at{' '}
                  {formatVisitTime(selected.scheduled_start_time)}
                </p>
              </div>
              <StatusBadge label="Completed" tone="green" />
            </div>

            {selected.patient_note && (
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                  Patient Chief Complaint
                </p>
                <p className="italic text-slate-700">&ldquo;{selected.patient_note}&rdquo;</p>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                Clinical Diagnosis
              </p>
              <p className="text-sm font-bold text-slate-900">
                {selected.diagnosis || 'Clinical evaluation documented'}
              </p>
            </div>

            {selected.treatment_plan && (
              <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#065F46] mb-1">
                  Treatment Plan &amp; Advice
                </p>
                <p className="leading-relaxed text-slate-800">{selected.treatment_plan}</p>
              </div>
            )}

            {selected.prescription && (
              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-800 mb-1">
                  Prescriptions &amp; Medications
                </p>
                <p className="leading-relaxed text-slate-800">{selected.prescription}</p>
              </div>
            )}

            {selected.clinical_notes && (
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                  Doctor Clinical Notes
                </p>
                <p className="leading-relaxed">{selected.clinical_notes}</p>
              </div>
            )}

            {(selected.next_steps || selected.follow_up_date) && (
              <div className="rounded-xl border border-slate-200 p-3.5 space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Follow-Up Instructions
                </p>
                {selected.next_steps && <p>{selected.next_steps}</p>}
                {selected.follow_up_date && (
                  <p className="font-bold text-sky-700">
                    Scheduled Follow-up: {formatShortDate(selected.follow_up_date)}
                  </p>
                )}
              </div>
            )}

            {selected.recommend_admission ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5">
                <p className="font-bold text-amber-900">Admission Recommended</p>
                {selected.admission_reason && (
                  <p className="mt-1 text-amber-800">{selected.admission_reason}</p>
                )}
              </div>
            ) : null}
          </div>
        )}
      </Modal>
    </div>
  );
}
