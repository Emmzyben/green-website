import React, { useState, useEffect, useCallback } from 'react';
import { UserPlus, CheckCircle2, XCircle, Stethoscope, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';
import { getImageUrl } from '../../utils/image';

export default function HospitalStaffPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteSpecialty, setInviteSpecialty] = useState('');
  const [inviteMsg, setInviteMsg] = useState('');
  const [detailDoctor, setDetailDoctor] = useState<any | null>(null);

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await api.get('/providers/doctors');
      if (res.data?.success) setDoctors(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const handleAccept = async (doctorId: number) => {
    await api.post(`/providers/doctors/${doctorId}/accept`);
    fetchDoctors();
  };

  const handleDecline = async (doctorId: number) => {
    await api.post(`/providers/doctors/${doctorId}/decline`);
    fetchDoctors();
  };

  const handleRemove = async (doctorId: number, name: string) => {
    if (!window.confirm(`Unlink Dr. ${name} from your hospital?`)) return;
    await api.delete(`/providers/doctors/${doctorId}`);
    fetchDoctors();
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteMsg('');
    try {
      const res = await api.post('/providers/doctors/invite', {
        email: inviteEmail.trim(),
        specialty: inviteSpecialty.trim() || undefined,
      });
      if (res.data?.success) {
        setInviteMsg('Invitation sent!');
        setInviteEmail('');
        fetchDoctors();
      }
    } catch (err: any) {
      setInviteMsg(err?.response?.data?.message || 'Could not send invitation.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Doctors & Staff"
        subtitle="Manage affiliated doctors, pending affiliation requests, and staff roster."
        action={
          <button
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> Invite Doctor
          </button>
        }
      />

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="h-6 w-6" />}
          title="No doctors linked yet"
          description="Invite a doctor by email or approve incoming doctor affiliation requests."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((d) => {
            const isPending = d.affiliation_status === 'pending';
            return (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col items-start gap-3">
                      {getImageUrl(d.profile_image || d.image_url) ? (
                        <img
                          src={getImageUrl(d.profile_image || d.image_url) || ''}
                          alt={d.full_name}
                          className="h-20 w-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#00A86B] font-extrabold text-2xl shrink-0">
                          {(d.full_name || 'D')[0]}
                        </div>
                      )}
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          Dr. {d.full_name}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 mt-0.5">
                          {d.specialty || 'Physician'}
                          {d.department ? ` · ${d.department}` : ''}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      label={isPending ? 'Pending' : d.affiliation_status || 'Active'}
                      tone={isPending ? 'amber' : 'green'}
                    />
                  </div>
                  <p className="text-xs text-slate-500">{d.email || d.phone || '—'}</p>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => setDetailDoctor(d)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Details
                  </button>
                  {isPending ? (
                    <>
                      <button
                        onClick={() => handleDecline(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Decline
                      </button>
                      <button
                        onClick={() => handleAccept(d.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#00A86B] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleRemove(d.id, d.full_name)}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Unlink
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Doctor"
        subtitle="Send a hospital affiliation invitation to a registered doctor."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Doctor Email *</label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
              placeholder="doctor@example.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Specialty / Role
            </label>
            <input
              value={inviteSpecialty}
              onChange={(e) => setInviteSpecialty(e.target.value)}
              placeholder="e.g. Cardiology"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          {inviteMsg && <p className="text-xs font-semibold text-[#065F46]">{inviteMsg}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            Send Invitation
          </button>
        </form>
      </Modal>

      {/* Doctor Details Modal */}
      <Modal
        open={Boolean(detailDoctor)}
        onClose={() => setDetailDoctor(null)}
        title={`Dr. ${detailDoctor?.full_name || ''}`}
        subtitle={detailDoctor?.specialty || 'Medical Doctor'}
        maxWidth="max-w-lg"
      >
        {detailDoctor && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3">
              {getImageUrl(detailDoctor.profile_image || detailDoctor.image_url) ? (
                <img
                  src={getImageUrl(detailDoctor.profile_image || detailDoctor.image_url) || ''}
                  alt={detailDoctor.full_name}
                  className="h-14 w-14 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#00A86B] font-extrabold text-base">
                  {(detailDoctor.full_name || 'D')[0]}
                </div>
              )}
              <div>
                <p className="text-sm font-extrabold text-slate-900">Dr. {detailDoctor.full_name}</p>
                <p className="text-xs text-slate-500">{detailDoctor.specialty || 'Medical Doctor'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div>
                <span className="text-slate-500 block">Email</span>
                <span className="font-bold text-slate-900">{detailDoctor.email || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Phone</span>
                <span className="font-bold text-slate-900">{detailDoctor.phone || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">License Number</span>
                <span className="font-bold text-slate-900">{detailDoctor.license_number || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Department</span>
                <span className="font-bold text-slate-900">{detailDoctor.department || '—'}</span>
              </div>
            </div>

            {detailDoctor.bio && (
              <div>
                <span className="font-bold text-slate-700 block mb-1">Bio / Notes</span>
                <p className="text-slate-600 leading-relaxed">{detailDoctor.bio}</p>
              </div>
            )}

            {detailDoctor.affiliation_status === 'pending' && (
              <div className="flex gap-2 pt-2">
                <button
                  onClick={async () => {
                    await handleDecline(detailDoctor.id);
                    setDetailDoctor(null);
                  }}
                  className="flex-1 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 font-bold text-red-600 hover:bg-red-100 cursor-pointer"
                >
                  Decline
                </button>
                <button
                  onClick={async () => {
                    await handleAccept(detailDoctor.id);
                    setDetailDoctor(null);
                  }}
                  className="flex-1 rounded-xl bg-[#00A86B] px-4 py-2.5 font-bold text-white hover:bg-[#008F5B] cursor-pointer"
                >
                  Approve Doctor
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
