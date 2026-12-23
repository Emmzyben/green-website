import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Building2,
  CheckCircle2,
  XCircle,
  Plus,
  Camera,
  Pencil,
  Trash2,
  Phone,
  Mail,
  Award,
  Search,
  MapPin,
} from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, Modal } from '../../components/ui/UiPrimitives';
import AccountSettingsCard from '../../components/AccountSettingsCard';
import { getImageUrl } from '../../utils/image';

export default function DoctorProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Edit Profile Modal
  const [editOpen, setEditOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState('');

  // Request Affiliation Modal
  const [linkOpen, setLinkOpen] = useState(false);
  const [facilitySearch, setFacilitySearch] = useState('');
  const [selectedFacilityId, setSelectedFacilityId] = useState<number | null>(null);
  const [department, setDepartment] = useState('');
  const [submittingLink, setSubmittingLink] = useState(false);
  const [linkError, setLinkError] = useState('');

  const [banner, setBanner] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [pRes, fRes] = await Promise.allSettled([
        api.get('/doctors/profile'),
        api.get('/doctors/facilities'),
      ]);
      if (pRes.status === 'fulfilled' && pRes.value.data?.success) {
        setProfile(pRes.value.data.data);
      }
      if (fRes.status === 'fulfilled' && fRes.value.data?.success) {
        setFacilities(fRes.value.data.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post('/doctors/profile/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const imageUrl = res.data?.data?.image_url;
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Profile photo upload was not confirmed.');
      }
      if (typeof imageUrl !== 'string' || !imageUrl.trim()) {
        throw new Error('Upload did not return the updated photo URL.');
      }
      setProfile((current: any) => current ? { ...current, image_url: imageUrl } : current);
      setBanner('Profile photo updated.');
    } catch (err: any) {
      setBanner(err?.response?.data?.message || err?.message || 'Could not upload photo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const openEditModal = () => {
    setPhone(profile?.phone || '');
    setBio(profile?.bio || '');
    setEditError('');
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setEditError('Phone number cannot be empty.');
      return;
    }
    setEditError('');
    setSavingProfile(true);
    try {
      const res = await api.patch('/doctors/profile', {
        phone: phone.trim(),
        bio: bio.trim(),
      });
      if (res.data?.success) {
        setEditOpen(false);
        setBanner('Profile details updated.');
        fetchAll();
      }
    } catch (err: any) {
      setEditError(err?.response?.data?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacilityId) {
      setLinkError('Please select a hospital.');
      return;
    }
    setLinkError('');
    setSubmittingLink(true);
    try {
      await api.post('/doctors/affiliations', {
        providerUserId: selectedFacilityId,
        department: department.trim() || undefined,
      });
      setLinkOpen(false);
      setSelectedFacilityId(null);
      setDepartment('');
      setFacilitySearch('');
      setBanner('Hospital affiliation request sent.');
      fetchAll();
    } catch (err: any) {
      setLinkError(err?.response?.data?.message || 'Could not send affiliation request.');
    } finally {
      setSubmittingLink(false);
    }
  };

  const handleAcceptInvite = async (affiliationId: number) => {
    await api.post(`/doctors/affiliations/${affiliationId}/accept`);
    setBanner('Hospital invitation accepted.');
    fetchAll();
  };

  const handleDeclineInvite = async (affiliationId: number) => {
    if (!window.confirm('Decline this hospital invitation?')) return;
    await api.post(`/doctors/affiliations/${affiliationId}/decline`);
    fetchAll();
  };

  const handleUnlink = async (affiliationId: number, facilityName: string) => {
    if (!window.confirm(`Unlink from ${facilityName}?`)) return;
    await api.delete(`/doctors/affiliations/${affiliationId}`);
    setBanner(`Unlinked from ${facilityName}.`);
    fetchAll();
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
      </div>
    );
  }

  const affiliations: any[] = profile?.affiliations || [];
  const pendingInvitations = affiliations.filter(
    (a) => a.affiliation_status === 'pending' && a.initiated_by === 'hospital'
  );
  const linkedProviderIds = new Set(affiliations.map((a) => Number(a.provider_user_id)));
  const availableFacilities = facilities.filter((f) => {
    if (linkedProviderIds.has(Number(f.user_id))) return false;
    const q = facilitySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (f.facility_name || '').toLowerCase().includes(q) ||
      (f.city || '').toLowerCase().includes(q) ||
      (f.state || '').toLowerCase().includes(q)
    );
  });

  const avatarUrl = getImageUrl(profile?.image_url);

  return (
    <div>
      <PageHeader
        title="Doctor Profile & Affiliations"
        subtitle="Manage your practitioner details, profile photo, and linked hospitals."
        action={
          <>
            <button
              onClick={openEditModal}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-[#00A86B]" /> Edit Profile
            </button>
            <button
              onClick={() => {
                setLinkError('');
                setLinkOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Request Hospital Link
            </button>
          </>
        }
      />

      {banner && (
        <div className="mb-5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-[#065F46]">
          {banner}
        </div>
      )}

      {/* Pending Hospital Invitations */}
      {pendingInvitations.length > 0 && (
        <div className="mb-6 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5">
          <h2 className="text-sm font-extrabold text-[#065F46] mb-3">
            Hospital Invitations ({pendingInvitations.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingInvitations.map((inv) => {
              const affId = inv.affiliation_id || inv.id;
              return (
                <div
                  key={affId}
                  className="rounded-xl border border-[#A7F3D0] bg-white p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{inv.facility_name}</p>
                    <p className="text-xs text-slate-500">
                      Invited you to join{inv.department ? ` · ${inv.department}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeclineInvite(affId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Decline
                    </button>
                    <button
                      onClick={() => handleAcceptInvite(affId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#00A86B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Profile Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 h-fit">
          <div className="flex flex-col items-center text-center pb-5 border-b border-slate-100">
            <div className="relative mb-3">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile?.full_name}
                  className="h-24 w-24 rounded-full object-cover border-2 border-[#A7F3D0]"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#ECFDF5] text-2xl font-extrabold text-[#00A86B] border-2 border-[#A7F3D0]">
                  {(profile?.full_name || 'D').charAt(0).toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#00A86B] text-white shadow-md hover:bg-[#008F5B] cursor-pointer"
                title="Upload profile photo"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </div>

            <h2 className="text-lg font-extrabold text-slate-900">
              Dr. {profile?.full_name || 'Doctor'}
            </h2>
            <p className="text-xs font-bold text-[#00A86B] mt-0.5">
              {profile?.specialty || 'Physician'}
            </p>
            {profile?.doctor_code && (
              <span className="mt-2 rounded-full bg-slate-100 px-3 py-0.5 text-[11px] font-bold text-slate-600">
                ID: {profile.doctor_code}
              </span>
            )}
          </div>

          <div className="pt-4 space-y-3 text-xs text-slate-600">
            <div className="flex items-center gap-2.5">
              <Award className="h-4 w-4 text-slate-400 shrink-0" />
              <span>
                <strong className="text-slate-800">License:</strong>{' '}
                {profile?.license_number || '—'}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
              <span>
                <strong className="text-slate-800">Department:</strong>{' '}
                {profile?.department || '—'}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-slate-400 shrink-0" />
              <span>
                <strong className="text-slate-800">Phone:</strong> {profile?.phone || '—'}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-slate-400 shrink-0" />
              <span className="truncate">
                <strong className="text-slate-800">Email:</strong> {profile?.email || '—'}
              </span>
            </div>
            {profile?.bio && (
              <div className="pt-2 border-t border-slate-100">
                <p className="font-bold text-slate-800 mb-1">Bio</p>
                <p className="leading-relaxed text-slate-600">{profile.bio}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Affiliations & Account Settings */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Hospital Affiliations ({affiliations.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Hospitals where you are linked to consult and manage schedules
                </p>
              </div>
            </div>

            {affiliations.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-8 text-center text-xs text-slate-500">
                You are not linked to any hospital yet. Request a hospital link to get started.
              </div>
            ) : (
              <div className="space-y-3">
                {affiliations.map((a: any) => {
                  const affId = a.affiliation_id || a.id;
                  return (
                    <div
                      key={affId}
                      className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#00A86B] shrink-0">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{a.facility_name}</p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            {a.city || a.address || 'Hospital facility'}
                            {a.department ? ` · ${a.department}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <StatusBadge
                          label={a.affiliation_status || 'active'}
                          tone={
                            a.affiliation_status === 'active'
                              ? 'green'
                              : a.affiliation_status === 'pending'
                                ? 'amber'
                                : 'slate'
                          }
                        />
                        <button
                          onClick={() => handleUnlink(affId, a.facility_name)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          title="Unlink hospital"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <AccountSettingsCard />
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Doctor Profile"
        subtitle="Update your contact phone number and professional bio."
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          {editError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {editError}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone Number *</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Bio</label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Brief summary of your clinical background..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </Modal>

      {/* Request Affiliation Modal */}
      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Request Hospital Affiliation"
        subtitle="Search approved hospitals and send a request to practice there."
      >
        <form onSubmit={handleRequestLink} className="space-y-4">
          {linkError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {linkError}
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={facilitySearch}
              onChange={(e) => setFacilitySearch(e.target.value)}
              placeholder="Search hospital by name or city..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <div className="max-h-52 overflow-y-auto space-y-2 border border-slate-100 rounded-xl p-2 bg-slate-50/50">
            {availableFacilities.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No matching hospitals available.
              </p>
            ) : (
              availableFacilities.map((f) => {
                const selected = selectedFacilityId === Number(f.user_id);
                return (
                  <button
                    key={f.user_id}
                    type="button"
                    onClick={() => setSelectedFacilityId(Number(f.user_id))}
                    className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#00A86B] bg-[#ECFDF5]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">{f.facility_name}</p>
                    <p className="text-[11px] text-slate-500">
                      {[f.city, f.state].filter(Boolean).join(', ') || f.address || 'Hospital'}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Department (optional)
            </label>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Outpatient, Cardiology"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submittingLink}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {submittingLink ? 'Sending...' : 'Send Affiliation Request'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
