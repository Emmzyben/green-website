import React, { useEffect, useState } from 'react';
import { Calendar, FileText, Stethoscope } from 'lucide-react';
import api from '../../api/client';
import { Modal, StatusBadge } from '../ui/UiPrimitives';
import { formatShortDate, formatVisitTime } from '../../utils/dateTime';

interface Props {
  open: boolean;
  onClose: () => void;
  patientUserId: number | null;
  patientName: string;
}

export default function PatientHistoryModal({
  open,
  onClose,
  patientUserId,
  patientName,
}: Props) {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<any>(null);

  useEffect(() => {
    if (!open || !patientUserId) return;
    setLoading(true);
    setSelected(null);
    api
      .get(`/doctors/patients/${patientUserId}/history`)
      .then((res) => {
        if (res.data?.success) {
          const list = res.data.data || [];
          setRecords(list);
          if (list.length > 0) setSelected(list[0]);
        }
      })
      .finally(() => setLoading(false));
  }, [open, patientUserId]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Consultation History — ${patientName}`}
      subtitle="Select any previous consultation to view what the doctor wrote."
      maxWidth="max-w-4xl"
    >
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-xl bg-slate-50 p-8 text-center text-xs text-slate-500">
          No previous consultations recorded for this patient yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* Left: Previous Consultations Table */}
          <div className="md:col-span-2 border border-slate-200 rounded-xl overflow-hidden max-h-[60vh] overflow-y-auto">
            <div className="bg-slate-50 px-3.5 py-2.5 border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-500">
              Previous Consultations ({records.length})
            </div>
            <div className="divide-y divide-slate-100">
              {records.map((r) => {
                const isSelected = selected?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelected(r)}
                    className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#ECFDF5]' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 truncate">
                        {r.diagnosis || 'Consultation'}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                        {formatShortDate(r.scheduled_date || r.created_at)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                      Dr. {r.doctor_name || 'Doctor'} · {r.facility_name || 'Hospital'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Consultation Details */}
          <div className="md:col-span-3">
            {selected ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Stethoscope className="h-3.5 w-3.5 text-[#00A86B]" />
                      Dr. {selected.doctor_name || 'Doctor'}
                    </p>
                    <p className="text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatShortDate(selected.scheduled_date || selected.created_at)} at{' '}
                      {formatVisitTime(selected.scheduled_start_time)} · {selected.facility_name}
                    </p>
                  </div>
                  <StatusBadge label={`#${selected.booking_number}`} tone="green" />
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <p className="text-[10px] font-extrabold uppercase text-slate-400 mb-1">
                    Consultation Diagnosis
                  </p>
                  <p className="text-sm font-bold text-slate-900">{selected.diagnosis}</p>
                </div>

                {selected.clinical_notes && (
                  <div className="rounded-xl bg-white border border-slate-200 p-3">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 mb-1">
                      Clinical Notes
                    </p>
                    <p className="text-slate-700 leading-relaxed">{selected.clinical_notes}</p>
                  </div>
                )}

                {selected.treatment_plan && (
                  <div className="rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0] p-3">
                    <p className="text-[10px] font-extrabold uppercase text-[#065F46] mb-1">
                      Treatment Plan
                    </p>
                    <p className="text-slate-800 leading-relaxed">{selected.treatment_plan}</p>
                  </div>
                )}

                {selected.prescription && (
                  <div className="rounded-xl bg-sky-50/60 border border-sky-200 p-3">
                    <p className="text-[10px] font-extrabold uppercase text-sky-800 mb-1">
                      Prescription Made
                    </p>
                    <p className="text-slate-800 leading-relaxed">{selected.prescription}</p>
                  </div>
                )}

                {selected.recommend_admission ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                    <p className="font-bold text-amber-900">Admission Recommended</p>
                    {selected.admission_reason && (
                      <p className="mt-0.5 text-amber-800">{selected.admission_reason}</p>
                    )}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                <FileText className="h-4 w-4 mr-1.5" /> Select a consultation on the left
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
