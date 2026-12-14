import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState } from '../../components/ui/UiPrimitives';
import { formatShortDate } from '../../utils/dateTime';

export default function HospitalPatientDetailPage() {
  const { patientUserId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientUserId) return;
    api
      .get(`/providers/patients/${patientUserId}`)
      .then((res) => {
        if (res.data?.success) setData(res.data.data);
      })
      .finally(() => setLoading(false));
  }, [patientUserId]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
      </div>
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={<ArrowLeft className="h-6 w-6" />}
        title="Patient not found"
        description="Unable to load patient details."
        action={
          <button
            onClick={() => navigate('/hospital/patients')}
            className="rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Back to Patients
          </button>
        }
      />
    );
  }

  const profile = data.profile || data.patient || data;
  const records = data.records || data.consultationRecords || [];
  const admissions = data.admissions || [];

  return (
    <div>
      <button
        onClick={() => navigate('/hospital/patients')}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Patients
      </button>

      <PageHeader
        title={profile.full_name || 'Patient Profile'}
        subtitle={`Green ID: ${profile.patient_code || '—'} · ${profile.phone_number || profile.phone || 'No phone'}`}
        action={
          <button
            onClick={() => navigate(`/hospital/admit?patientUserId=${patientUserId}`)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> Admit Patient
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
          <h2 className="text-sm font-extrabold text-slate-900">Demographics</h2>
          <div className="text-xs space-y-2 text-slate-600">
            <p><strong className="text-slate-800">Gender:</strong> {profile.gender || '—'}</p>
            <p><strong className="text-slate-800">Date of Birth:</strong> {formatShortDate(profile.date_of_birth)}</p>
            <p><strong className="text-slate-800">Address:</strong> {profile.address || '—'}</p>
            <p><strong className="text-slate-800">Emergency Contact:</strong> {profile.emergency_contact || '—'}</p>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Consultation Records ({records.length})
            </h2>
            {records.length === 0 ? (
              <p className="text-xs text-slate-400">No consultation records yet.</p>
            ) : (
              <div className="space-y-3">
                {records.map((r: any) => (
                  <div key={r.id} className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold text-slate-900">{r.diagnosis}</span>
                      <span className="text-[11px] text-slate-400">
                        {formatShortDate(r.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{r.treatment_plan}</p>
                    {r.recommend_admission ? (
                      <div className="mt-2">
                        <StatusBadge label="Admission recommended" tone="amber" />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">
              Admission History ({admissions.length})
            </h2>
            {admissions.length === 0 ? (
              <p className="text-xs text-slate-400">No admissions recorded.</p>
            ) : (
              <div className="space-y-2.5">
                {admissions.map((a: any) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {a.ward_name || 'Ward'} · Bed {a.bed_number || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Admitted {formatShortDate(a.admitted_at || a.created_at)}
                      </p>
                    </div>
                    <StatusBadge
                      label={a.status || 'admitted'}
                      tone={a.status === 'discharged' ? 'slate' : 'green'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
